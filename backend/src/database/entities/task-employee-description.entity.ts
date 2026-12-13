import { randomUUID } from 'crypto';
import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Task } from './task.entity';
import { User } from './user.entity';

@Entity({ name: 'TaskEmployeeDescription' })
@Index('TaskEmployeeDescription_taskId_idx', ['taskId'])
@Index('TaskEmployeeDescription_userId_idx', ['userId'])
export class TaskEmployeeDescription {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ type: 'text' })
  taskId: string;

  @ManyToOne(() => Task, (task) => task.employeeDescriptions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'taskId' })
  task: Task;

  @Column({ type: 'text' })
  userId: string;

  @ManyToOne(() => User, (user) => user.taskDescriptions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'text' })
  content: string;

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
