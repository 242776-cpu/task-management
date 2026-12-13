import { randomUUID } from 'crypto';
import {
  BeforeInsert,
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Task } from './task.entity';
import { User } from './user.entity';

@Entity({ name: 'TaskModification' })
@Index('TaskModification_taskId_idx', ['taskId'])
@Unique('UQ_TaskModification_task_no', ['taskId', 'modificationNo'])
@Check('CHK_TaskModification_no_positive', '"modificationNo" > 0')
export class TaskModification {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ type: 'int' })
  modificationNo: number;

  @Column({ type: 'text', nullable: true })
  title: string | null;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text', default: 'PENDING' })
  status: string;

  @Column({ type: 'text' })
  taskId: string;

  @ManyToOne(() => Task, (task) => task.modifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'taskId' })
  task: Task;

  @Column({ type: 'text', nullable: true })
  requestedById: string | null;

  @ManyToOne(() => User, (user) => user.requestedModifications, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'requestedById' })
  requestedBy: User | null;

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
