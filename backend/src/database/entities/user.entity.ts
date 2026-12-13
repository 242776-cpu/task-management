import { randomUUID } from 'crypto';
import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Role } from '../enums';
import { Department } from './department.entity';
import { Notification } from './notification.entity';
import { Task } from './task.entity';
import { TaskActivity } from './task-activity.entity';
import { TaskComment } from './task-comment.entity';
import { TaskDocument } from './task-document.entity';
import { TaskEmployeeDescription } from './task-employee-description.entity';
import { TaskImage } from './task-image.entity';
import { TaskModification } from './task-modification.entity';
import { TaskRequirement } from './task-requirement.entity';
import { TaskVideo } from './task-video.entity';
import { TaskWorkLog } from './task-work-log.entity';

@Entity({ name: 'User' })
export class User {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', unique: true })
  email: string;

  @Column({ type: 'text', nullable: true, select: false })
  password: string | null;

  @Column({ type: 'enum', enum: Role, enumName: 'Role', default: Role.EMPLOYEE })
  role: Role;

  @Column({ type: 'text', nullable: true })
  departmentId: string | null;

  @ManyToOne(() => Department, (department) => department.users, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'departmentId' })
  department: Department | null;

  @ManyToMany(() => Department, (department) => department.heads)
  headedDepartments: Department[];

  @OneToMany(() => Task, (task) => task.assignedHead)
  assignedHeadTasks: Task[];

  @OneToMany(() => Task, (task) => task.assignedEmployee)
  assignedEmployeeTasks: Task[];

  @ManyToMany(() => Task, (task) => task.assignedEmployees)
  assignedTasks: Task[];

  @OneToMany(() => TaskComment, (comment) => comment.author)
  comments: TaskComment[];

  @OneToMany(() => TaskActivity, (activity) => activity.actor)
  activities: TaskActivity[];

  @OneToMany(() => TaskModification, (mod) => mod.requestedBy)
  requestedModifications: TaskModification[];

  @OneToMany(() => TaskRequirement, (req) => req.createdBy)
  requirements: TaskRequirement[];

  @OneToMany(() => TaskWorkLog, (log) => log.createdBy)
  workLogs: TaskWorkLog[];

  @OneToMany(() => Notification, (notif) => notif.user)
  notifications: Notification[];

  @OneToMany(() => TaskVideo, (video) => video.uploadedBy)
  uploadedVideos: TaskVideo[];

  @OneToMany(() => TaskImage, (image) => image.uploadedBy)
  uploadedImages: TaskImage[];

  @OneToMany(() => TaskDocument, (doc) => doc.uploadedBy)
  uploadedDocuments: TaskDocument[];

  @OneToMany(() => TaskEmployeeDescription, (desc) => desc.user)
  taskDescriptions: TaskEmployeeDescription[];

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
