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
} from 'typeorm';
import { Task } from './task.entity';
import { User } from './user.entity';

@Entity({ name: 'TaskActivity' })
@Index('TaskActivity_taskId_idx', ['taskId'])
export class TaskActivity {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ type: 'text' })
  action: string;

  @Column({ type: 'text', nullable: true })
  details: string | null;

  @Column({ type: 'text' })
  taskId: string;

  @ManyToOne(() => Task, (task) => task.activities, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'taskId' })
  task: Task;

  @Column({ type: 'text', nullable: true })
  actorId: string | null;

  @ManyToOne(() => User, (user) => user.activities, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'actorId' })
  actor: User | null;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @BeforeInsert()
  ensureId() {
    if (!this.id) this.id = randomUUID();
  }
}
