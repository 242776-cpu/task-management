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

@Entity({ name: 'Notification' })
@Index('Notification_userId_idx', ['userId'])
@Index('Notification_isRead_idx', ['isRead'])
@Index('IDX_Notification_user_read', ['userId', 'isRead'])
export class Notification {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ type: 'text' })
  userId: string;

  @ManyToOne(() => User, (user) => user.notifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'text', nullable: true })
  taskId: string | null;

  @ManyToOne(() => Task, (task) => task.notifications, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'taskId' })
  task: Task | null;

  @Column({ type: 'text' })
  type: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'boolean', default: false })
  isRead: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @BeforeInsert()
  ensureId() {
    if (!this.id) this.id = randomUUID();
  }
}
