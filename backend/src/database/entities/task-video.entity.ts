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

@Entity({ name: 'TaskVideo' })
@Index('TaskVideo_taskId_idx', ['taskId'])
@Index('TaskVideo_uploadedById_idx', ['uploadedById'])
export class TaskVideo {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ type: 'text' })
  taskId: string;

  @ManyToOne(() => Task, (task) => task.videos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'taskId' })
  task: Task;

  @Column({ type: 'text' })
  uploadedById: string;

  @ManyToOne(() => User, (user) => user.uploadedVideos, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'uploadedById' })
  uploadedBy: User;

  @Column({ type: 'text', nullable: true })
  title: string | null;

  @Column({ type: 'text' })
  fileName: string;

  @Column({ type: 'text' })
  fileUrl: string;

  @Column({ type: 'int', nullable: true })
  fileSize: number | null;

  @Column({ type: 'text', nullable: true })
  mimeType: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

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
