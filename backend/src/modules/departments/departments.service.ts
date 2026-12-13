import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Department, Task, User } from '../../database/entities';
import { Role } from '../../database/enums';
import { CreateDepartmentDto } from './dto/create-department.dto';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly deptRepo: Repository<Department>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
  ) { }

  async findAll(currentUser?: JwtUserPayload) {
    const qb = this.deptRepo
      .createQueryBuilder('dept')
      .leftJoinAndSelect('dept.heads', 'heads')
      .orderBy('dept.name', 'ASC');

    if (currentUser?.role === Role.DEPARTMENT_HEAD) {
      qb.innerJoin('dept.heads', 'filterHead', 'filterHead.id = :headId', {
        headId: currentUser.id,
      });
    }

    const departments = await qb.getMany();
    const deptIds = departments.map((d) => d.id);

    const userCountMap = new Map<string, number>();
    const taskCountMap = new Map<string, number>();

    if (deptIds.length > 0) {
      const [userCounts, taskCounts] = await Promise.all([
        this.dataSource
          .getRepository(User)
          .createQueryBuilder('u')
          .select('u.departmentId', 'deptId')
          .addSelect('COUNT(u.id)', 'cnt')
          .where('u.departmentId IN (:...deptIds)', { deptIds })
          .groupBy('u.departmentId')
          .getRawMany<{ deptId: string; cnt: string }>(),
        this.dataSource
          .getRepository(Task)
          .createQueryBuilder('t')
          .select('t.assignedDepartmentId', 'deptId')
          .addSelect('COUNT(t.id)', 'cnt')
          .where('t.assignedDepartmentId IN (:...deptIds)', { deptIds })
          .groupBy('t.assignedDepartmentId')
          .getRawMany<{ deptId: string; cnt: string }>(),
      ]);

      for (const row of userCounts) userCountMap.set(row.deptId, Number(row.cnt));
      for (const row of taskCounts) taskCountMap.set(row.deptId, Number(row.cnt));
    }

    return {
      data: departments.map((dept) => ({
        id: dept.id,
        name: dept.name,
        iconUrl: dept.iconUrl,
        heads: (dept.heads || []).map((h) => ({ id: h.id, name: h.name, email: h.email })),
        _count: {
          users: userCountMap.get(dept.id) ?? 0,
          assignedTasks: taskCountMap.get(dept.id) ?? 0,
        },
      })),
    };
  }

  async getUsers(departmentId: string) {
    const users = await this.userRepo
      .createQueryBuilder('user')
      .leftJoin('user.headedDepartments', 'headedDept')
      .select(['user.id', 'user.name', 'user.email', 'user.role'])
      .where('user.departmentId = :departmentId OR headedDept.id = :departmentId', { departmentId })
      .orderBy('user.name', 'ASC')
      .getMany();

    return { data: users };
  }

  async create(dto: CreateDepartmentDto) {
    const name = dto.name.trim();
    const existing = await this.deptRepo.findOne({ where: { name } });
    if (existing) {
      throw new ConflictException('Department already exists');
    }

    const dept = this.deptRepo.create({
      name,
      iconUrl: dto.iconUrl?.trim() || null,
    });
    const saved = await this.deptRepo.save(dept);

    return {
      data: {
        id: saved.id,
        name: saved.name,
        iconUrl: saved.iconUrl,
        heads: [],
        _count: { users: 0, assignedTasks: 0 },
      },
    };
  }

  async remove(id: string) {
    await this.dataSource.transaction(async (manager) => {
      const txUserRepo = manager.getRepository(User);
      const txTaskRepo = manager.getRepository(Task);
      const txDeptRepo = manager.getRepository(Department);

      const dept = await txDeptRepo.findOne({ where: { id } });
      if (!dept) {
        throw new NotFoundException('Department not found');
      }

      await txUserRepo.update({ departmentId: id }, { departmentId: null });
      await txTaskRepo.update({ assignedDepartmentId: id }, { assignedDepartmentId: null });
      await txDeptRepo.delete({ id });
    });

    return { message: 'Department deleted successfully' };
  }
}
