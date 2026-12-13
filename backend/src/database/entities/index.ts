import { AuditLog } from './audit-log.entity';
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
import { TaskSubtask } from './task-subtask.entity';
import { TaskVideo } from './task-video.entity';
import { TaskWorkLog } from './task-work-log.entity';
import { User } from './user.entity';

export {
  AuditLog,
  Department,
  Notification,
  Task,
  TaskActivity,
  TaskComment,
  TaskDocument,
  TaskEmployeeDescription,
  TaskImage,
  TaskModification,
  TaskRequirement,
  TaskSubtask,
  TaskVideo,
  TaskWorkLog,
  User,
};

export const ALL_ENTITIES = [
  AuditLog,
  User,
  Department,
  Task,
  TaskSubtask,
  TaskComment,
  TaskActivity,
  TaskModification,
  TaskRequirement,
  TaskWorkLog,
  Notification,
  TaskVideo,
  TaskImage,
  TaskDocument,
  TaskEmployeeDescription,
];
