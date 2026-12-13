import { randomUUID } from 'crypto';
import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TaskPriority, TaskStatus } from '../enums';
import { Department } from './department.entity';
import { Notification } from './notification.entity';
import { TaskActivity } from './task-activity.entity';
import { TaskComment } from './task-comment.entity';
import { TaskDocument } from './task-document.entity';
import { TaskEmployeeDescription } from './task-employee-description.entity';
import { TaskImage } from './task-image.entity';
import { TaskModification } from './task-modification.entity';
import { TaskRequirement } from './task-requirement.entity';
import { TaskSubtask } from './task-subtask.entity';
import { TaskVideo } from './task-video.entity';
import { TaskWorkLog } from './task-work-log.entity';
import { User } from './user.entity';

@Entity({ name: 'Task' })
@Index('Task_status_idx', ['status'])
@Index('Task_priority_idx', ['priority'])
@Index('Task_assignedDepartmentId_idx', ['assignedDepartmentId'])
@Index('IDX_Task_dueDate', ['dueDate'])
@Index('IDX_Task_updatedAt', ['updatedAt'])
export class Task {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: TaskStatus, enumName: 'TaskStatus', default: TaskStatus.PENDING })
  status: TaskStatus;

  @Column({ type: 'enum', enum: TaskPriority, enumName: 'TaskPriority', default: TaskPriority.MEDIUM })
  priority: TaskPriority;

  @Column({ type: 'timestamp', nullable: true })
  dueDate: Date | null;

  @Column({ type: 'text', nullable: true })
  assignedDepartmentId: string | null;

  @ManyToOne(() => Department, (department) => department.assignedTasks, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'assignedDepartmentId' })
  assignedDepartment: Department | null;

  @Column({ type: 'text', nullable: true })
  assignedHeadId: string | null;

  @ManyToOne(() => User, (user) => user.assignedHeadTasks, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'assignedHeadId' })
  assignedHead: User | null;

  @Column({ type: 'text', nullable: true })
  assignedEmployeeId: string | null;

  @ManyToOne(() => User, (user) => user.assignedEmployeeTasks, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'assignedEmployeeId' })
  assignedEmployee: User | null;

  @ManyToMany(() => User, (user) => user.assignedTasks)
  @JoinTable({
    name: '_TaskAssignedEmployees',
    joinColumn: { name: 'A', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'B', referencedColumnName: 'id' },
  })
  assignedEmployees: User[];

  @OneToMany(() => TaskSubtask, (subtask) => subtask.task)
  subtasks: TaskSubtask[];

  @OneToMany(() => TaskComment, (comment) => comment.task)
  comments: TaskComment[];

  @OneToMany(() => TaskActivity, (activity) => activity.task)
  activities: TaskActivity[];

  @OneToMany(() => TaskModification, (mod) => mod.task)
  modifications: TaskModification[];

  @OneToMany(() => TaskRequirement, (req) => req.task)
  requirements: TaskRequirement[];

  @OneToMany(() => TaskWorkLog, (log) => log.task)
  workLogs: TaskWorkLog[];

  @OneToMany(() => TaskVideo, (video) => video.task)
  videos: TaskVideo[];

  @OneToMany(() => TaskImage, (image) => image.task)
  images: TaskImage[];

  @OneToMany(() => TaskDocument, (doc) => doc.task)
  documents: TaskDocument[];

  @OneToMany(() => TaskEmployeeDescription, (desc) => desc.task)
  employeeDescriptions: TaskEmployeeDescription[];

  @OneToMany(() => Notification, (notif) => notif.task)
  notifications: Notification[];

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;

  @BeforeInsert()
  ensureId() {
    if (!this.id) this.id = randomUUID();
    if (!this.updatedAt) this.updatedAt = new Date();
  }
}
