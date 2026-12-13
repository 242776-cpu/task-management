import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, In, Repository } from 'typeorm';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import {
  Department,
  Task,
  TaskActivity,
  TaskComment,
  User,
} from '../../database/entities';
import { Role } from '../../database/enums';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
  ) { }

  private formatUser(user: User) {
    const { password: _, ...rest } = user as User & { password?: string | null };
    return {
      ...rest,
      headedDepartments: (user.headedDepartments || []).map((d) => ({ id: d.id, name: d.name })),
    };
  }

  async findAll(currentUser?: JwtUserPayload) {
    const qb = this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.department', 'department')
      .leftJoinAndSelect('user.headedDepartments', 'headedDepartments')
      .orderBy('user.name', 'ASC');

    if (currentUser?.role === Role.DEPARTMENT_HEAD) {
      const me = await this.userRepo.findOne({
        where: { id: currentUser.id },
        relations: { headedDepartments: true },
      });
      const ledIds = me?.headedDepartments.map((d) => d.id) || [];
      if (ledIds.length > 0) {
        qb.where(
          '(user.id = :myId OR user.departmentId IN (:...ledIds) OR headedDepartments.id IN (:...ledIds))',
          { myId: currentUser.id, ledIds },
        );
      } else {
        qb.where('user.id = :myId', { myId: currentUser.id });
      }
    }

    const users = await qb.getMany();
    return { data: users.map((u) => this.formatUser(u)) };
  }

  async createUser(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const created = await this.dataSource.transaction(async (manager) => {
      const txUserRepo = manager.getRepository(User);
      const txDeptRepo = manager.getRepository(Department);

      const user = txUserRepo.create({
        name: dto.name.trim(),
        email,
        password: hashedPassword,
        role: dto.role as Role,
        departmentId: dto.departmentId ?? null,
      });

      if (
        dto.role === Role.DEPARTMENT_HEAD &&
        Array.isArray(dto.ledDepartmentIds) &&
        dto.ledDepartmentIds.length > 0
      ) {
        user.headedDepartments = await txDeptRepo.findBy({ id: In(dto.ledDepartmentIds) });
      }

      const saved = await txUserRepo.save(user);
      return txUserRepo.findOne({
        where: { id: saved.id },
        relations: { department: true, headedDepartments: true },
      });
    });

    if (!created) {
      throw new NotFoundException('Failed to retrieve created user');
    }

    return { data: this.formatUser(created) };
  }

  async updateUser(id: string, dto: UpdateUserDto) {
    const existing = await this.userRepo.findOne({
      where: { id },
      relations: { headedDepartments: true },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    if (dto.email && dto.email.trim().toLowerCase() !== existing.email) {
      const emailExists = await this.userRepo.findOne({
        where: { email: dto.email.trim().toLowerCase() },
      });
      if (emailExists) {
        throw new ConflictException('A user with this email already exists');
      }
    }

    const updated = await this.dataSource.transaction(async (manager) => {
      const txUserRepo = manager.getRepository(User);
      const txDeptRepo = manager.getRepository(Department);

      if (dto.name) existing.name = dto.name.trim();
      if (dto.email) existing.email = dto.email.trim().toLowerCase();
      if (dto.password && dto.password.trim()) {
        existing.password = await bcrypt.hash(dto.password.trim(), 10);
      }
      if (dto.role) existing.role = dto.role as Role;
      if (dto.departmentId !== undefined) {
        existing.departmentId = dto.departmentId || null;
      }

      const effectiveRole = (dto.role || existing.role) as Role;
      if (effectiveRole === Role.DEPARTMENT_HEAD && Array.isArray(dto.ledDepartmentIds)) {
        existing.headedDepartments =
          dto.ledDepartmentIds.length > 0
            ? await txDeptRepo.findBy({ id: In(dto.ledDepartmentIds) })
            : [];
      } else if (dto.role && dto.role !== Role.DEPARTMENT_HEAD) {
        existing.headedDepartments = [];
      }

      await txUserRepo.save(existing);

      return txUserRepo.findOne({
        where: { id },
        relations: { department: true, headedDepartments: true },
      });
    });

    if (!updated) {
      throw new NotFoundException('User not found after update');
    }

    return { data: this.formatUser(updated) };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id: userId })
      .getOne();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.email && dto.email.trim().toLowerCase() !== user.email) {
      const existing = await this.userRepo.findOne({
        where: { email: dto.email.trim().toLowerCase() },
      });
      if (existing) {
        throw new ConflictException('This email is already in use by another user');
      }
      user.email = dto.email.trim().toLowerCase();
    }

    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException('currentPassword is required to set a new password');
      }
      const valid = user.password ? await bcrypt.compare(dto.currentPassword, user.password) : false;
      if (!valid) {
        throw new BadRequestException('Current password is incorrect. Please enter the correct password.');
      }
      user.password = await bcrypt.hash(dto.newPassword, 10);
    }

    if (dto.name) {
      user.name = dto.name.trim();
    }

    await this.userRepo.save(user);

    const refreshed = await this.userRepo.findOne({
      where: { id: userId },
      relations: { department: true, headedDepartments: true },
    });

    return { data: this.formatUser(refreshed!) };
  }

  async deleteUser(id: string, currentUserId?: string) {
    if (currentUserId === id) {
      throw new BadRequestException('You cannot delete your own account');
    }

    await this.dataSource.transaction(async (manager) => {
      const txTaskRepo = manager.getRepository(Task);
      const txUserRepo = manager.getRepository(User);
      const txCommentRepo = manager.getRepository(TaskComment);
      const txActivityRepo = manager.getRepository(TaskActivity);

      await txTaskRepo.update({ assignedEmployeeId: id }, { assignedEmployeeId: null });
      await txTaskRepo.update({ assignedHeadId: id }, { assignedHeadId: null });

      const userToDelete = await txUserRepo.findOne({
        where: { id },
        relations: { headedDepartments: true },
      });
      if (!userToDelete) {
        throw new NotFoundException('User not found');
      }

      userToDelete.headedDepartments = [];
      await txUserRepo.save(userToDelete);

      await txCommentRepo.delete({ authorId: id });
      await txActivityRepo.delete({ actorId: id });
      await txUserRepo.delete({ id });
    });

    return { message: 'User deleted successfully' };
  }
}
