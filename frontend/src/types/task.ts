export type TaskStatus = 'BACKLOG' | 'PENDING' | 'IN_PROGRESS' | 'IN_REVIEW' | 'BLOCKED' | 'COMPLETED' | 'CANCELLED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface UserSummary { id: string; name: string; email?: string; }
export interface DepartmentSummary { id: string; name: string; }
export interface Subtask { id: string; title: string; isCompleted: boolean; createdAt: string; }
export interface Comment { id: string; content: string; createdAt: string; author: UserSummary; }
export interface Activity { id: string; action: string; details?: string | null; createdAt: string; actor?: UserSummary | null; }

export interface TaskModification {
  id: string;
  modificationNo: number;
  title?: string | null;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  createdAt: string;
  requestedBy?: UserSummary | null;
}

export interface TaskVideo {
  id: string;
  taskId: string;
  fileName: string;
  fileUrl: string;
  fileSize?: number | null;
  mimeType?: string | null;
  title?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  uploadedBy: UserSummary & { role?: string };
}

export interface TaskImage {
  id: string;
  taskId: string;
  fileName: string;
  fileUrl: string;
  fileSize?: number | null;
  mimeType?: string | null;
  title?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  uploadedBy: UserSummary & { role?: string };
}

export interface TaskDocument {
  id: string;
  taskId: string;
  fileName: string;
  fileUrl: string;
  fileSize?: number | null;
  mimeType?: string | null;
  docType?: string | null; // "WORD" | "PPT"
  title?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  uploadedBy: UserSummary & { role?: string };
}

export interface TaskEmployeeDescription {
  id: string;
  taskId: string;
  content: string;
  userId: string;
  user: UserSummary & { role?: string };
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  assignedDepartment?: DepartmentSummary | null;
  assignedHead?: UserSummary | null;
  assignedEmployee?: UserSummary | null;
  assignedEmployees?: UserSummary[];
  subtasks?: Subtask[];
  comments?: Comment[];
  activities?: Activity[];
  modifications?: TaskModification[];
  videos?: TaskVideo[];
  images?: TaskImage[];
  documents?: TaskDocument[];
  employeeDescriptions?: TaskEmployeeDescription[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedTasks { data: Task[]; meta: { page: number; limit: number; total: number; totalPages: number; }; }
