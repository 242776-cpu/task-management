import { TaskPriority, TaskStatus } from '../../../database/enums';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority = TaskPriority.MEDIUM;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  dueDate?: Date;

  @IsOptional()
  @IsString()
  assignedDepartmentId?: string;

  @IsOptional()
  @IsString()
  assignedHeadId?: string;

  @IsOptional()
  @IsString()
  assignedEmployeeId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  assignedEmployeeIds?: string[];
}

export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Title cannot be empty' })
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @ValidateIf((_obj, val) => val !== null)
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @ValidateIf((_obj, val) => val !== null)
  @Type(() => Date)
  @IsDate()
  dueDate?: Date | null;

  @IsOptional()
  @ValidateIf((_obj, val) => val !== null)
  @IsString()
  assignedDepartmentId?: string | null;
}

export class UpdateTaskStatusDto {
  @IsEnum(TaskStatus, { message: 'Invalid task status' })
  status: TaskStatus;
}

export class AssignEmployeeDto {
  @IsOptional()
  @ValidateIf((_obj, val) => val !== null)
  @IsString()
  employeeId?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  employeeIds?: string[];
}

export class CreateModificationDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsString()
  @IsNotEmpty({ message: 'Description is required' })
  @MaxLength(5000)
  description: string;
}

export enum ModificationStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export class UpdateModificationStatusDto {
  @IsEnum(ModificationStatus, { message: 'Invalid modification status' })
  status: ModificationStatus;
}

export class BulkDeleteTasksDto {
  @IsArray()
  @ArrayNotEmpty({ message: 'Task ids array is required' })
  @IsString({ each: true })
  ids: string[];
}

export class BulkDeleteVideosDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  videoIds?: string[];

  @IsOptional()
  @IsBoolean()
  all?: boolean;
}

export class BulkDeleteImagesDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageIds?: string[];

  @IsOptional()
  @IsBoolean()
  all?: boolean;
}

export class BulkDeleteDocumentsDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  documentIds?: string[];

  @IsOptional()
  @IsBoolean()
  all?: boolean;
}

export class EmployeeDescriptionDto {
  @IsString()
  @IsNotEmpty({ message: 'Description content is required' })
  content: string;
}

export class UploadMediaDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string;
}
