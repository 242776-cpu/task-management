import { randomUUID } from 'crypto';
import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Task } from './task.entity';
import { User } from './user.entity';

@Entity({ name: 'Department' })
export class Department {
  @PrimaryColumn({ type: 'text' })
  id: string;

  @Column({ type: 'text', unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  iconUrl: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;

  @OneToMany(() => User, (user) => user.department)
  users: User[];

  @ManyToMany(() => User, (user) => user.headedDepartments)
  @JoinTable({
    name: '_departmentheads',
    joinColumn: { name: 'A', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'B', referencedColumnName: 'id' },
  })
  heads: User[];

  @OneToMany(() => Task, (task) => task.assignedDepartment)
  assignedTasks: Task[];

  @BeforeInsert()
  ensureId() {
    if (!this.id) this.id = randomUUID();
    if (!this.updatedAt) this.updatedAt = new Date();
  }
}
