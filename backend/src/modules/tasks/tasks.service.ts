import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import * as XLSX from 'xlsx';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import {
  Department,
  Task,
  TaskActivity,
  TaskDocument,
  TaskEmployeeDescription,
  TaskImage,
  TaskModification,
  TaskVideo,
  User,
} from '../../database/entities';
import { Role, TaskPriority, TaskStatus } from '../../database/enums';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateModificationDto, CreateTaskDto, UpdateTaskDto } from './dto/task.dto';

export interface TaskListParams {
  page?: number;
  limit?: number;
  status?: TaskStatus;
  departmentId?: string;
  departmentIds?: string[];
  assignedEmployeeId?: string;
}

interface MediaUploadInput {
  uploadedById: string;
  fileName: string;
  fileUrl: string;
  fileSize?: number;
  mimeType?: string;
  docType?: string;
  title?: string;
  notes?: string;
}

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,
    @InjectRepository(Department)
    private readonly deptRepo: Repository<Department>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(TaskVideo)
    private readonly videoRepo: Repository<TaskVideo>,
    @InjectRepository(TaskImage)
    private readonly imageRepo: Repository<TaskImage>,
    @InjectRepository(TaskDocument)
    private readonly documentRepo: Repository<TaskDocument>,
    @InjectRepository(TaskEmployeeDescription)
    private readonly descRepo: Repository<TaskEmployeeDescription>,
    private readonly dataSource: DataSource,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  private safeUnlink(fileUrl?: string) {
    if (!fileUrl) return;
    try {
      const cleanPath = fileUrl.startsWith('/') ? fileUrl.substring(1) : fileUrl;
      const fullPath = path.resolve(process.cwd(), cleanPath);
      const uploadsRoot = path.resolve(process.cwd(), 'uploads');
      if (fullPath.startsWith(uploadsRoot) && fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    } catch (err) {
      this.logger.error(`Failed to unlink file: ${fileUrl}`, err);
    }
  }

  private async getLedDepartmentIds(userId: string): Promise<string[]> {
    const me = await this.userRepo.findOne({
      where: { id: userId },
      relations: { headedDepartments: true },
    });
    return me?.headedDepartments.map((d) => d.id) || [];
  }

  async assertCanAccessTask(taskId: string, user: JwtUserPayload): Promise<Task> {
    const task = await this.fetchTaskDetail(taskId);
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (user.role === Role.SUPER_ADMIN || user.role === Role.ADMIN) {
      return task;
    }

    if (user.role === Role.DEPARTMENT_HEAD) {
      const ledIds = await this.getLedDepartmentIds(user.id);
      if (task.assignedDepartmentId && ledIds.includes(task.assignedDepartmentId)) {
        return task;
      }
      throw new ForbiddenException('You can only access tasks in departments you lead');
    }

    const isPrimaryAssignee = task.assignedEmployeeId === user.id;
    const isMultiAssignee = (task.assignedEmployees || []).some((emp) => emp.id === user.id);
    if (!isPrimaryAssignee && !isMultiAssignee) {
      throw new ForbiddenException('You can only access tasks assigned to you');
    }

    return task;
  }

  async assertCanManageTask(taskId: string, user: JwtUserPayload): Promise<Task> {
    if (user.role === Role.EMPLOYEE) {
      throw new ForbiddenException('Employees are not authorized to manage this task');
    }
    return this.assertCanAccessTask(taskId, user);
  }

  private buildBaseTaskQuery(manager?: EntityManager) {
    const repo = manager ? manager.getRepository(Task) : this.taskRepo;
    return repo
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignedDepartment', 'assignedDepartment')
      .leftJoinAndSelect('task.assignedHead', 'assignedHead')
      .leftJoinAndSelect('task.assignedEmployee', 'assignedEmployee')
      .leftJoinAndSelect('task.assignedEmployees', 'assignedEmployees')
      .leftJoinAndSelect('task.modifications', 'modifications')
      .leftJoinAndSelect('modifications.requestedBy', 'modRequestedBy')
      .leftJoinAndSelect('task.requirements', 'requirements')
      .leftJoinAndSelect('requirements.createdBy', 'reqCreatedBy')
      .leftJoinAndSelect('task.workLogs', 'workLogs')
      .leftJoinAndSelect('workLogs.createdBy', 'logCreatedBy')
      .leftJoinAndSelect('task.videos', 'videos')
      .leftJoinAndSelect('videos.uploadedBy', 'videoUploadedBy')
      .leftJoinAndSelect('task.images', 'images')
      .leftJoinAndSelect('images.uploadedBy', 'imageUploadedBy')
      .leftJoinAndSelect('task.documents', 'documents')
      .leftJoinAndSelect('documents.uploadedBy', 'docUploadedBy')
      .leftJoinAndSelect('task.employeeDescriptions', 'employeeDescriptions')
      .leftJoinAndSelect('employeeDescriptions.user', 'descUser');
  }

  private async fetchTaskDetail(id: string, manager?: EntityManager): Promise<Task | null> {
    return this.buildBaseTaskQuery(manager)
      .leftJoinAndSelect('task.subtasks', 'subtasks')
      .leftJoinAndSelect('task.comments', 'comments')
      .leftJoinAndSelect('comments.author', 'commentAuthor')
      .leftJoinAndSelect('task.activities', 'activities')
      .leftJoinAndSelect('activities.actor', 'activityActor')
      .where('task.id = :id', { id })
      .orderBy('modifications.modificationNo', 'ASC')
      .addOrderBy('requirements.createdAt', 'DESC')
      .addOrderBy('workLogs.createdAt', 'DESC')
      .addOrderBy('videos.createdAt', 'DESC')
      .addOrderBy('images.createdAt', 'DESC')
      .addOrderBy('documents.createdAt', 'DESC')
      .addOrderBy('employeeDescriptions.createdAt', 'ASC')
      .addOrderBy('subtasks.createdAt', 'ASC')
      .addOrderBy('comments.createdAt', 'ASC')
      .addOrderBy('activities.createdAt', 'DESC')
      .getOne();
  }

  async getAllTasks({
    page,
    limit,
    status,
    departmentId,
    departmentIds,
    assignedEmployeeId,
  }: TaskListParams) {
    const qb = this.buildBaseTaskQuery()
      .orderBy('task.updatedAt', 'DESC')
      .addOrderBy('modifications.modificationNo', 'ASC')
      .addOrderBy('videos.createdAt', 'DESC')
      .addOrderBy('images.createdAt', 'DESC')
      .addOrderBy('documents.createdAt', 'DESC')
      .addOrderBy('employeeDescriptions.createdAt', 'ASC');

    if (status) {
      qb.andWhere('task.status = :status', { status });
    }
    if (departmentId) {
      qb.andWhere('task.assignedDepartmentId = :departmentId', { departmentId });
    }
    if (departmentIds && departmentIds.length > 0) {
      qb.andWhere('task.assignedDepartmentId IN (:...departmentIds)', { departmentIds });
    }
    if (assignedEmployeeId) {
      qb.andWhere(
        '(task.assignedEmployeeId = :empId OR EXISTS (SELECT 1 FROM "_TaskAssignedEmployees" tae WHERE tae."A" = task.id AND tae."B" = :empId))',
        { empId: assignedEmployeeId },
      );
    }

    const hasPagination = typeof limit === 'number' && limit > 0;
    const pageNum = page && page > 0 ? page : 1;
    if (hasPagination) {
      qb.skip((pageNum - 1) * limit).take(limit);
    }

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      meta: {
        page: pageNum,
        limit: hasPagination ? limit : total,
        total,
        totalPages: hasPagination ? Math.ceil(total / limit) : 1,
      },
    };
  }

  async getTaskById(id: string, user?: JwtUserPayload) {
    if (user) {
      return this.assertCanAccessTask(id, user);
    }
    const task = await this.fetchTaskDetail(id);
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }

  async createTask(input: CreateTaskDto, actor: JwtUserPayload) {
    if (actor.role === Role.DEPARTMENT_HEAD) {
      const ledIds = await this.getLedDepartmentIds(actor.id);
      if (!input.assignedDepartmentId || !ledIds.includes(input.assignedDepartmentId)) {
        throw new ForbiddenException('Team Leads can only create tasks in departments they lead');
      }
    }

    const { assignedEmployeeIds, ...restInput } = input;
    const employeeIds = assignedEmployeeIds || (restInput.assignedEmployeeId ? [restInput.assignedEmployeeId] : []);
    const primaryEmployeeId = restInput.assignedEmployeeId || (employeeIds.length > 0 ? employeeIds[0] : null);

    const createdTask = await this.dataSource.transaction(async (manager) => {
      const txTaskRepo = manager.getRepository(Task);
      const txUserRepo = manager.getRepository(User);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const task = txTaskRepo.create({
        title: restInput.title,
        description: restInput.description ?? null,
        priority: (restInput.priority ?? TaskPriority.MEDIUM) as TaskPriority,
        dueDate: restInput.dueDate ?? null,
        assignedDepartmentId: restInput.assignedDepartmentId ?? null,
        assignedHeadId: restInput.assignedHeadId ?? null,
        assignedEmployeeId: primaryEmployeeId,
      });

      if (employeeIds.length > 0) {
        task.assignedEmployees = await txUserRepo.findBy({ id: In(employeeIds) });
      }

      const saved = await txTaskRepo.save(task);
      await txActivityRepo.save(
        txActivityRepo.create({
          taskId: saved.id,
          action: 'Task created',
          actorId: actor.id,
        }),
      );

      return this.buildBaseTaskQuery(manager).where('task.id = :id', { id: saved.id }).getOne();
    });

    if (createdTask) {
      await this.activityLogs.record({
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'TASK_CREATED',
        resource: 'TASK',
        resourceId: createdTask.id,
        details: `Created task "${createdTask.title}"`,
      });

      if (employeeIds.length > 0) {
        await Promise.all(
          employeeIds.map((empId) =>
            this.notificationsService.createAssignmentNotification(empId, createdTask.id, createdTask.title),
          ),
        );
      }
    }

    return createdTask;
  }

  async updateTaskStatus(id: string, status: TaskStatus, actor: JwtUserPayload) {
    await this.assertCanAccessTask(id, actor);

    const updated = await this.dataSource.transaction(async (manager) => {
      const txTaskRepo = manager.getRepository(Task);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const existing = await txTaskRepo.findOne({ where: { id }, select: { id: true, status: true } });
      if (!existing) return null;

      await txTaskRepo.update({ id }, { status });
      await txActivityRepo.save(
        txActivityRepo.create({
          taskId: id,
          action: 'Status updated',
          details: `${existing.status} -> ${status}`,
          actorId: actor.id,
        }),
      );

      return this.fetchTaskDetail(id, manager);
    });

    if (!updated) throw new NotFoundException('Task not found');

    await this.activityLogs.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'TASK_STATUS_UPDATED',
      resource: 'TASK',
      resourceId: id,
      details: `Status set to ${status}`,
    });

    return updated;
  }

  async assignEmployees(id: string, employeeIds: string[], actor: JwtUserPayload) {
    await this.assertCanManageTask(id, actor);

    const updatedTask = await this.dataSource.transaction(async (manager) => {
      const txTaskRepo = manager.getRepository(Task);
      const txUserRepo = manager.getRepository(User);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const task = await txTaskRepo.findOne({
        where: { id },
        relations: { assignedEmployees: true },
      });
      if (!task) return null;

      task.assignedEmployeeId = employeeIds.length > 0 ? employeeIds[0] : null;
      task.assignedEmployees = employeeIds.length > 0 ? await txUserRepo.findBy({ id: In(employeeIds) }) : [];
      await txTaskRepo.save(task);

      await txActivityRepo.save(
        txActivityRepo.create({
          taskId: id,
          action:
            employeeIds.length > 0
              ? `Assigned ${employeeIds.length} team member(s)`
              : 'Unassigned team members',
          actorId: actor.id,
        }),
      );

      return this.fetchTaskDetail(id, manager);
    });

    if (!updatedTask) throw new NotFoundException('Task not found');

    await this.activityLogs.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'TASK_ASSIGNED',
      resource: 'TASK',
      resourceId: id,
      details: `Assigned ${employeeIds.length} user(s)`,
    });

    if (employeeIds.length > 0) {
      await Promise.all(
        employeeIds.map((empId) =>
          this.notificationsService.createAssignmentNotification(empId, updatedTask.id, updatedTask.title),
        ),
      );
    }

    return updatedTask;
  }

  async assignEmployee(id: string, employeeId: string | null, actor: JwtUserPayload) {
    return this.assignEmployees(id, employeeId ? [employeeId] : [], actor);
  }

  async addModification(taskId: string, input: CreateModificationDto, actor: JwtUserPayload) {
    await this.assertCanAccessTask(taskId, actor);

    const updated = await this.dataSource.transaction(async (manager) => {
      const txTaskRepo = manager.getRepository(Task);
      const txModRepo = manager.getRepository(TaskModification);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const task = await txTaskRepo.findOne({ where: { id: taskId } });
      if (!task) return null;

      const maxResult = await txModRepo
        .createQueryBuilder('mod')
        .select('COALESCE(MAX(mod.modificationNo), 0)', 'maxNo')
        .where('mod.taskId = :taskId', { taskId })
        .getRawOne<{ maxNo: string | number }>();

      const modificationNo = Number(maxResult?.maxNo ?? 0) + 1;

      await txModRepo.save(
        txModRepo.create({
          taskId,
          modificationNo,
          title: input.title || `Modification #${modificationNo}`,
          description: input.description,
          requestedById: actor.id,
          status: 'PENDING',
        }),
      );

      if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.IN_REVIEW) {
        await txTaskRepo.update({ id: taskId }, { status: TaskStatus.IN_PROGRESS });
      }

      await txActivityRepo.save(
        txActivityRepo.create({
          taskId,
          action: `Requested Modification #${modificationNo}`,
          details: input.description,
          actorId: actor.id,
        }),
      );

      return this.fetchTaskDetail(taskId, manager);
    });

    if (!updated) throw new NotFoundException('Task not found');
    return updated;
  }

  async updateModificationStatus(
    taskId: string,
    modId: string,
    status: string,
    actor: JwtUserPayload,
  ) {
    await this.assertCanAccessTask(taskId, actor);

    const updated = await this.dataSource.transaction(async (manager) => {
      const txModRepo = manager.getRepository(TaskModification);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const mod = await txModRepo.findOne({ where: { id: modId } });
      if (!mod || mod.taskId !== taskId) return null;

      await txModRepo.update({ id: modId }, { status });
      await txActivityRepo.save(
        txActivityRepo.create({
          taskId,
          action: `Updated Modification #${mod.modificationNo} Status`,
          details: `Status set to ${status}`,
          actorId: actor.id,
        }),
      );

      return this.fetchTaskDetail(taskId, manager);
    });

    if (!updated) throw new NotFoundException('Task or Modification not found');
    return updated;
  }

  async updateTask(id: string, dto: UpdateTaskDto, actor: JwtUserPayload) {
    await this.assertCanManageTask(id, actor);

    const updateData: Partial<Task> = {};
    if (dto.title !== undefined) updateData.title = dto.title.trim();
    if (dto.description !== undefined) updateData.description = dto.description ? dto.description.trim() : null;
    if (dto.priority !== undefined) updateData.priority = dto.priority;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.dueDate !== undefined) updateData.dueDate = dto.dueDate;
    if (dto.assignedDepartmentId !== undefined) {
      if (actor.role === Role.DEPARTMENT_HEAD) {
        const ledIds = await this.getLedDepartmentIds(actor.id);
        if (!dto.assignedDepartmentId || !ledIds.includes(dto.assignedDepartmentId)) {
          throw new ForbiddenException('Team Leads can only assign tasks to departments they lead');
        }
      }
      updateData.assignedDepartmentId = dto.assignedDepartmentId;
    }

    if (Object.keys(updateData).length > 0) {
      await this.taskRepo.update({ id }, updateData);
      await this.activityLogs.record({
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'TASK_UPDATED',
        resource: 'TASK',
        resourceId: id,
        details: `Updated task fields: ${Object.keys(updateData).join(', ')}`,
      });
    }

    return this.fetchTaskDetail(id);
  }

  async deleteTask(id: string, actor: JwtUserPayload) {
    const task = await this.assertCanManageTask(id, actor);
    await this.taskRepo.delete({ id });

    await this.activityLogs.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'TASK_DELETED',
      resource: 'TASK',
      resourceId: id,
      details: `Deleted task "${task.title}"`,
    });

    return { message: 'Task deleted successfully' };
  }

  async deleteBulkTasks(ids: string[], actor: JwtUserPayload) {
    if (actor.role === Role.DEPARTMENT_HEAD) {
      const ledIds = await this.getLedDepartmentIds(actor.id);
      const tasks = await this.taskRepo.findBy({ id: In(ids) });
      const unauthorized = tasks.some(
        (t) => !t.assignedDepartmentId || !ledIds.includes(t.assignedDepartmentId),
      );
      if (unauthorized) {
        throw new ForbiddenException('Team Leads can only delete tasks in departments they lead');
      }
    }

    const result = await this.taskRepo.delete({ id: In(ids) });
    const count = result.affected ?? 0;

    await this.activityLogs.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'TASK_BULK_DELETED',
      resource: 'TASK',
      details: `Bulk deleted ${count} task(s)`,
    });

    return { message: `${count} tasks deleted successfully`, count };
  }

  async importTasksFromExcel(fileBuffer: Buffer, actor: JwtUserPayload) {
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(fileBuffer, { type: 'buffer', cellDates: true });
    } catch {
      throw new BadRequestException(
        'Invalid Excel file format or corrupted file. Please upload a valid .xlsx or .xls file.',
      );
    }

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new BadRequestException('Excel workbook contains no sheets');
    }

    const sheet = workbook.Sheets[sheetName];
    const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    if (!rows || rows.length === 0) {
      throw new BadRequestException('Excel file is empty or has no readable rows');
    }

    const ledIds = actor.role === Role.DEPARTMENT_HEAD ? await this.getLedDepartmentIds(actor.id) : null;
    const departments = await this.deptRepo.find({ relations: { heads: true } });
    const users = await this.userRepo.find({ select: { id: true, email: true, name: true } });

    const results = {
      createdCount: 0,
      skippedCount: 0,
      errors: [] as { row: number; title?: string; reason: string }[],
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowIndex = i + 2;

      const getCol = (...names: string[]) => {
        for (const key of Object.keys(row)) {
          const cleanKey = key.trim().toLowerCase();
          if (names.some((n) => cleanKey === n.toLowerCase())) {
            return String(row[key]).trim();
          }
        }
        return '';
      };

      const title = getCol('Title', 'Task Title', 'Task');
      const description = getCol('Description', 'Desc');
      const priorityRaw = getCol('Priority');
      const statusRaw = getCol('Status');
      const dueDateRaw = getCol('Due Date', 'DueDate', 'Due');
      const deptRaw = getCol('Department', 'Assigned Department', 'Dept');
      const empRaw = getCol('Assigned Employee Email', 'Employee Email', 'Employee', 'Assigned Employee');

      if (!title) {
        results.skippedCount++;
        results.errors.push({ row: rowIndex, reason: 'Title is mandatory but missing' });
        continue;
      }

      if (!deptRaw) {
        results.skippedCount++;
        results.errors.push({ row: rowIndex, title, reason: 'Department is mandatory but missing' });
        continue;
      }

      const matchedDept = departments.find((d) => d.name.trim().toLowerCase() === deptRaw.trim().toLowerCase());
      if (!matchedDept) {
        results.skippedCount++;
        results.errors.push({
          row: rowIndex,
          title,
          reason: `Department "${deptRaw}" not found. Available: ${departments.map((d) => d.name).join(', ')}`,
        });
        continue;
      }

      if (ledIds && !ledIds.includes(matchedDept.id)) {
        results.skippedCount++;
        results.errors.push({
          row: rowIndex,
          title,
          reason: `Not authorized to import tasks into department "${matchedDept.name}"`,
        });
        continue;
      }

      let assignedEmployeeId: string | null = null;
      if (empRaw) {
        const matchedUser = users.find(
          (u) =>
            u.email.trim().toLowerCase() === empRaw.trim().toLowerCase() ||
            u.name.trim().toLowerCase() === empRaw.trim().toLowerCase(),
        );
        if (matchedUser) {
          assignedEmployeeId = matchedUser.id;
        } else {
          results.skippedCount++;
          results.errors.push({
            row: rowIndex,
            title,
            reason: `Assigned Employee "${empRaw}" not found by email or name`,
          });
          continue;
        }
      }

      let priority: TaskPriority = TaskPriority.MEDIUM;
      if (priorityRaw) {
        const upperP = priorityRaw.toUpperCase();
        if (Object.values(TaskPriority).includes(upperP as TaskPriority)) {
          priority = upperP as TaskPriority;
        }
      }

      let status: TaskStatus = TaskStatus.PENDING;
      if (statusRaw) {
        const upperS = statusRaw.toUpperCase().replace(/\s+/g, '_');
        if (['PENDING', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'CANCELLED'].includes(upperS)) {
          status = upperS as TaskStatus;
        }
      }

      let dueDate: Date | null = null;
      if (dueDateRaw) {
        const parsed = new Date(dueDateRaw);
        if (!isNaN(parsed.getTime())) dueDate = parsed;
      }

      try {
        const createdTask = await this.dataSource.transaction(async (manager) => {
          const txTaskRepo = manager.getRepository(Task);
          const txActivityRepo = manager.getRepository(TaskActivity);

          const task = await txTaskRepo.save(
            txTaskRepo.create({
              title,
              description: description || null,
              priority,
              status,
              dueDate,
              assignedDepartmentId: matchedDept.id,
              assignedHeadId: matchedDept.heads?.[0]?.id || null,
              assignedEmployeeId,
            }),
          );

          await txActivityRepo.save(
            txActivityRepo.create({
              taskId: task.id,
              action: 'Task created via Excel import',
              actorId: actor.id,
            }),
          );

          return task;
        });

        if (assignedEmployeeId) {
          await this.notificationsService.createAssignmentNotification(
            assignedEmployeeId,
            createdTask.id,
            createdTask.title,
          );
        }

        results.createdCount++;
      } catch (err: any) {
        results.skippedCount++;
        results.errors.push({ row: rowIndex, title, reason: err.message || 'Database error during insertion' });
      }
    }

    await this.activityLogs.record({
      actorId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'TASK_IMPORTED',
      resource: 'TASK',
      details: `Imported ${results.createdCount} tasks (${results.skippedCount} skipped)`,
    });

    return results;
  }

  private getMediaRepository(kind: 'video' | 'image' | 'document', manager?: EntityManager): Repository<any> {
    if (manager) {
      if (kind === 'video') return manager.getRepository(TaskVideo);
      if (kind === 'image') return manager.getRepository(TaskImage);
      return manager.getRepository(TaskDocument);
    }
    if (kind === 'video') return this.videoRepo;
    if (kind === 'image') return this.imageRepo;
    return this.documentRepo;
  }

  async addMedia(kind: 'video' | 'image' | 'document', taskId: string, data: MediaUploadInput) {
    const label = kind === 'video' ? 'Video' : kind === 'image' ? 'Image' : 'Document';

    return this.dataSource.transaction(async (manager) => {
      const repo = this.getMediaRepository(kind, manager);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const saved = await repo.save(
        repo.create({
          taskId,
          uploadedById: data.uploadedById,
          fileName: data.fileName,
          fileUrl: data.fileUrl,
          fileSize: data.fileSize ?? null,
          mimeType: data.mimeType ?? null,
          ...(kind === 'document' ? { docType: data.docType ?? null } : {}),
          title: data.title ?? null,
          notes: data.notes ?? null,
        }),
      );

      await txActivityRepo.save(
        txActivityRepo.create({
          taskId,
          action: `${label} uploaded`,
          details: `${data.fileName}${data.title ? ` (${data.title})` : ''}`,
          actorId: data.uploadedById,
        }),
      );

      return repo.findOne({
        where: { id: saved.id },
        relations: { uploadedBy: true },
      });
    });
  }

  async getMedia(kind: 'video' | 'image' | 'document', taskId: string, user: JwtUserPayload) {
    await this.assertCanAccessTask(taskId, user);
    const repo = this.getMediaRepository(kind);
    return repo.find({
      where: { taskId },
      relations: { uploadedBy: true },
      order: { createdAt: 'DESC' },
    });
  }

  async deleteMedia(
    kind: 'video' | 'image' | 'document',
    taskId: string,
    mediaId: string,
    actor: JwtUserPayload,
  ) {
    await this.assertCanAccessTask(taskId, actor);
    const label = kind === 'video' ? 'Video' : kind === 'image' ? 'Image' : 'Document';

    return this.dataSource.transaction(async (manager) => {
      const repo = this.getMediaRepository(kind, manager);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const existing = await repo.findOne({ where: { id: mediaId } });
      if (!existing || existing.taskId !== taskId) {
        throw new NotFoundException(`${label} not found`);
      }

      const isPrivileged =
        actor.role === Role.ADMIN ||
        actor.role === Role.SUPER_ADMIN ||
        actor.role === Role.DEPARTMENT_HEAD;
      if (!isPrivileged && existing.uploadedById !== actor.id) {
        throw new ForbiddenException(`You can only delete ${kind}s you uploaded`);
      }

      this.safeUnlink(existing.fileUrl);
      await repo.delete({ id: mediaId });

      await txActivityRepo.save(
        txActivityRepo.create({
          taskId: existing.taskId,
          action: `${label} removed`,
          details: existing.fileName,
          actorId: actor.id,
        }),
      );

      return existing;
    });
  }

  async bulkDeleteMedia(
    kind: 'video' | 'image' | 'document',
    taskId: string,
    ids?: string[],
    deleteAll?: boolean,
    actor?: JwtUserPayload,
  ) {
    if (actor) {
      await this.assertCanManageTask(taskId, actor);
    }
    const label = kind === 'video' ? 'Videos' : kind === 'image' ? 'Images' : 'Documents';

    return this.dataSource.transaction(async (manager) => {
      const repo = this.getMediaRepository(kind, manager);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const whereClause: any = { taskId };
      if (!deleteAll && Array.isArray(ids) && ids.length > 0) {
        whereClause.id = In(ids);
      }

      const items = await repo.find({
        where: whereClause,
        select: { id: true, fileUrl: true, fileName: true },
      });

      if (items.length === 0) {
        return { count: 0 };
      }

      for (const item of items) {
        this.safeUnlink(item.fileUrl);
      }

      const deleteResult = await repo.delete({ id: In(items.map((item: any) => item.id)) });
      const count = deleteResult.affected ?? items.length;

      if (actor) {
        await txActivityRepo.save(
          txActivityRepo.create({
            taskId,
            action: `${label} bulk removed`,
            details: `Deleted ${items.length} ${kind}(s)`,
            actorId: actor.id,
          }),
        );
      }

      return { count };
    });
  }

  async addEmployeeDescription(taskId: string, user: JwtUserPayload, content: string) {
    await this.assertCanAccessTask(taskId, user);

    return this.dataSource.transaction(async (manager) => {
      const txDescRepo = manager.getRepository(TaskEmployeeDescription);
      const txActivityRepo = manager.getRepository(TaskActivity);

      await txDescRepo.save(
        txDescRepo.create({
          taskId,
          userId: user.id,
          content: content.trim(),
        }),
      );

      await txActivityRepo.save(
        txActivityRepo.create({
          taskId,
          action: 'Added task description',
          details: content.length > 80 ? `${content.substring(0, 80)}...` : content,
          actorId: user.id,
        }),
      );

      return this.fetchTaskDetail(taskId, manager);
    });
  }

  async updateEmployeeDescription(
    taskId: string,
    descId: string,
    user: JwtUserPayload,
    content: string,
  ) {
    await this.assertCanAccessTask(taskId, user);

    return this.dataSource.transaction(async (manager) => {
      const txDescRepo = manager.getRepository(TaskEmployeeDescription);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const existing = await txDescRepo.findOne({ where: { id: descId } });
      if (!existing || existing.taskId !== taskId) {
        throw new NotFoundException('Task or description not found');
      }

      const isAuthor = existing.userId === user.id;
      const isPrivileged =
        user.role === Role.ADMIN ||
        user.role === Role.SUPER_ADMIN ||
        user.role === Role.DEPARTMENT_HEAD;
      if (!isAuthor && !isPrivileged) {
        throw new ForbiddenException('Not authorized to edit this description');
      }

      await txDescRepo.update({ id: descId }, { content: content.trim() });
      await txActivityRepo.save(
        txActivityRepo.create({
          taskId,
          action: 'Updated task description',
          details: content.length > 80 ? `${content.substring(0, 80)}...` : content,
          actorId: user.id,
        }),
      );

      return this.fetchTaskDetail(taskId, manager);
    });
  }

  async deleteEmployeeDescription(taskId: string, descId: string, user: JwtUserPayload) {
    await this.assertCanAccessTask(taskId, user);

    return this.dataSource.transaction(async (manager) => {
      const txDescRepo = manager.getRepository(TaskEmployeeDescription);
      const txActivityRepo = manager.getRepository(TaskActivity);

      const existing = await txDescRepo.findOne({ where: { id: descId } });
      if (!existing || existing.taskId !== taskId) {
        throw new NotFoundException('Task or description not found');
      }

      const isAuthor = existing.userId === user.id;
      const isPrivileged =
        user.role === Role.ADMIN ||
        user.role === Role.SUPER_ADMIN ||
        user.role === Role.DEPARTMENT_HEAD;
      if (!isAuthor && !isPrivileged) {
        throw new ForbiddenException('Not authorized to delete this description');
      }

      await txDescRepo.delete({ id: descId });
      await txActivityRepo.save(
        txActivityRepo.create({
          taskId,
          action: 'Deleted employee description',
          actorId: user.id,
        }),
      );

      return this.fetchTaskDetail(taskId, manager);
    });
  }
}
