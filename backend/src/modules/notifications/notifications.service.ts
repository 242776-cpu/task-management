import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Notification, Task, User } from '../../database/entities';
import { Role, TaskStatus } from '../../database/enums';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
  ) { }

  async getUserNotifications(userId: string, role: string) {
    if (
      role === Role.ADMIN ||
      role === Role.SUPER_ADMIN ||
      role === Role.DEPARTMENT_HEAD
    ) {
      await this.syncOverdueTaskNotifications(userId, role);
    }

    const notifications = await this.notificationRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return { notifications, unreadCount };
  }

  private async syncOverdueTaskNotifications(userId: string, role: string) {
    let ledIds: string[] = [];
    if (role === Role.DEPARTMENT_HEAD) {
      const userWithLedDepts = await this.userRepo.findOne({
        where: { id: userId },
        relations: { headedDepartments: true },
      });
      ledIds = userWithLedDepts?.headedDepartments.map((d) => d.id) || [];
      if (ledIds.length === 0) return;
    }

    await this.dataSource.transaction(async (manager) => {
      const taskQb = manager
        .getRepository(Task)
        .createQueryBuilder('task')
        .select(['task.id', 'task.title', 'task.dueDate'])
        .where('task.dueDate < :now', { now: new Date() })
        .andWhere('task.status NOT IN (:...doneStatuses)', {
          doneStatuses: [TaskStatus.COMPLETED, TaskStatus.CANCELLED],
        })
        .andWhere((qb) => {
          const subQuery = qb
            .subQuery()
            .select('1')
            .from(Notification, 'n')
            .where('n.userId = :userId')
            .andWhere('n.taskId = task.id')
            .andWhere('n.type = :type')
            .getQuery();
          return `NOT EXISTS ${subQuery}`;
        })
        .setParameters({ userId, type: 'TASK_OVERDUE' });

      if (role === Role.DEPARTMENT_HEAD) {
        taskQb.andWhere('task.assignedDepartmentId IN (:...ledIds)', { ledIds });
      }

      const missingOverdueTasks = await taskQb.getMany();
      if (missingOverdueTasks.length === 0) return;

      const notifRepo = manager.getRepository(Notification);
      const newNotifs = missingOverdueTasks.map((task) =>
        notifRepo.create({
          userId,
          taskId: task.id,
          type: 'TASK_OVERDUE',
          title: 'Task Overdue',
          message: `Task "${task.title}" passed its due date.`,
        }),
      );
      await notifRepo.save(newNotifs);
    });
  }

  async markAsRead(notificationId: string, userId: string) {
    await this.notificationRepo.update({ id: notificationId, userId }, { isRead: true });
    return { message: 'Notification marked as read' };
  }

  async markAllAsRead(userId: string) {
    await this.notificationRepo.update({ userId, isRead: false }, { isRead: true });
    return { message: 'All notifications marked as read' };
  }

  async createAssignmentNotification(
    targetUserId: string,
    taskId: string,
    taskTitle: string,
    assignedByName?: string,
  ) {
    try {
      const notification = this.notificationRepo.create({
        userId: targetUserId,
        taskId,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned',
        message: `${assignedByName || 'A team lead'} assigned you to "${taskTitle}".`,
      });
      await this.notificationRepo.save(notification);
    } catch (err) {
      this.logger.error('Failed to create assignment notification', err);
    }
  }
}
