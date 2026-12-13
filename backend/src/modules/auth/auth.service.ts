import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Department, User } from '../../database/entities';
import { Role } from '../../database/enums';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Department)
    private readonly deptRepo: Repository<Department>,
    private readonly jwtService: JwtService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async register(dto: RegisterDto, ipAddress?: string) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    let departmentId: string | null = null;
    if (dto.departmentId) {
      const dept = await this.deptRepo.findOne({ where: { id: dto.departmentId } });
      if (!dept) {
        throw new BadRequestException('Selected department does not exist');
      }
      departmentId = dept.id;
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12);
    const created = await this.userRepo.save(
      this.userRepo.create({
        name: dto.name.trim(),
        email,
        password: hashedPassword,
        role: Role.EMPLOYEE,
        departmentId,
      }),
    );

    const fullUser = await this.userRepo.findOne({
      where: { id: created.id },
      relations: { department: true, headedDepartments: true },
    });

    const token = await this.jwtService.signAsync({
      id: created.id,
      email: created.email,
      name: created.name,
      role: created.role,
      departmentId: created.departmentId,
    });

    await this.activityLogs.record({
      actorId: created.id,
      actorEmail: created.email,
      actorRole: created.role,
      action: 'AUTH_REGISTER',
      resource: 'AUTH',
      resourceId: created.id,
      details: `Registered as ${created.role}`,
      ipAddress,
    });

    const { password: _, ...userWithoutPassword } = fullUser!;
    return {
      message: 'Registration successful',
      data: {
        token,
        user: {
          ...userWithoutPassword,
          headedDepartments: (fullUser?.headedDepartments || []).map((d) => ({
            id: d.id,
            name: d.name,
          })),
        },
      },
    };
  }

  async login(dto: LoginDto, ipAddress?: string) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .leftJoinAndSelect('user.department', 'department')
      .leftJoinAndSelect('user.headedDepartments', 'headedDepartments')
      .where('user.email = :email', { email })
      .getOne();

    if (!user || !user.password) {
      await this.activityLogs.record({
        actorEmail: email,
        action: 'AUTH_LOGIN_FAILED',
        resource: 'AUTH',
        details: 'Unknown email or password not configured',
        ipAddress,
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    const isValid = await bcrypt.compare(dto.password, user.password);
    if (!isValid) {
      await this.activityLogs.record({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'AUTH_LOGIN_FAILED',
        resource: 'AUTH',
        resourceId: user.id,
        details: 'Incorrect password',
        ipAddress,
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = await this.jwtService.signAsync({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      departmentId: user.departmentId,
    });

    await this.activityLogs.record({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'AUTH_LOGIN_SUCCESS',
      resource: 'AUTH',
      resourceId: user.id,
      ipAddress,
    });

    const { password: _, ...userWithoutPassword } = user;

    return {
      message: 'Login successful',
      data: {
        token,
        user: {
          ...userWithoutPassword,
          headedDepartments: (user.headedDepartments || []).map((d) => ({ id: d.id, name: d.name })),
        },
      },
    };
  }

  async getMe(userId: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: {
        department: true,
        headedDepartments: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      data: {
        ...user,
        headedDepartments: (user.headedDepartments || []).map((d) => ({ id: d.id, name: d.name })),
      },
    };
  }

  async logout(userId: string, email: string, role: string, ipAddress?: string) {
    await this.activityLogs.record({
      actorId: userId,
      actorEmail: email,
      actorRole: role,
      action: 'AUTH_LOGOUT',
      resource: 'AUTH',
      resourceId: userId,
      ipAddress,
    });
    return { message: 'Logged out successfully' };
  }
}
