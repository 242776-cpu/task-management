import { httpClient as api } from './httpClient';
import { PaginatedTasks, Task, TaskStatus, TaskVideo, TaskImage, TaskDocument } from '../types/task';

export interface CreateTaskPayload {
  title: string;
  description?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate?: string;
  assignedDepartmentId?: string;
  assignedEmployeeId?: string;
  assignedEmployeeIds?: string[];
}

export async function fetchTasks(page?: number, limit?: number): Promise<PaginatedTasks> {
  const params: Record<string, any> = {};
  if (page !== undefined) params.page = page;
  if (limit !== undefined) params.limit = limit;
  const response = await api.get<PaginatedTasks>('/tasks', { params });
  return response.data;
}

export async function fetchTask(id: string): Promise<Task> {
  const response = await api.get<{ data: Task }>(`/tasks/${id}`);
  return response.data.data;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status?: TaskStatus;
  dueDate?: string | null;
  assignedDepartmentId?: string | null;
}

export async function updateTaskApi(id: string, payload: UpdateTaskPayload): Promise<Task> {
  const response = await api.patch<{ data: Task }>(`/tasks/${id}`, payload);
  return response.data.data;
}

export async function updateTaskStatus(id: string, status: TaskStatus): Promise<Task> {
  const response = await api.patch<{ data: Task }>(`/tasks/${id}/status`, { status });
  return response.data.data;
}

export async function createTask(payload: CreateTaskPayload): Promise<Task> {
  const response = await api.post<{ data: Task }>('/tasks', payload);
  return response.data.data;
}

export async function assignTaskToEmployee(
  id: string,
  employeeId: string | null,
  employeeIds?: string[]
): Promise<Task> {
  const response = await api.patch<{ data: Task }>(`/tasks/${id}/assign`, { employeeId, employeeIds });
  return response.data.data;
}

export async function addModificationApi(taskId: string, payload: { title?: string; description: string }): Promise<Task> {
  const response = await api.post<{ data: Task }>(`/tasks/${taskId}/modifications`, payload);
  return response.data.data;
}

export async function updateModificationStatusApi(taskId: string, modId: string, status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'): Promise<Task> {
  const response = await api.patch<{ data: Task }>(`/tasks/${taskId}/modifications/${modId}/status`, { status });
  return response.data.data;
}

export async function deleteTaskApi(id: string): Promise<void> {
  await api.delete(`/tasks/${id}`);
}

export async function bulkDeleteTasksApi(ids: string[]): Promise<void> {
  await api.post('/tasks/bulk-delete', { ids });
}

export interface ImportTasksResponse {
  createdCount: number;
  skippedCount: number;
  errors: { row: number; title?: string; reason: string }[];
}

export async function importTasksApi(file: File): Promise<ImportTasksResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post<{ data: ImportTasksResponse }>('/tasks/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}

export async function uploadTaskVideoApi(taskId: string, formData: FormData): Promise<TaskVideo> {
  const response = await api.post<{ data: TaskVideo }>(`/tasks/${taskId}/videos`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}

export async function fetchTaskVideosApi(taskId: string): Promise<TaskVideo[]> {
  const response = await api.get<{ data: TaskVideo[] }>(`/tasks/${taskId}/videos`);
  return response.data.data;
}

export async function deleteTaskVideoApi(taskId: string, videoId: string): Promise<void> {
  await api.delete(`/tasks/${taskId}/videos/${videoId}`);
}

export function getVideoStreamUrl(fileUrl: string): string {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) return fileUrl;
  return fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`;
}

export async function uploadTaskImageApi(taskId: string, formData: FormData): Promise<TaskImage> {
  const response = await api.post<{ data: TaskImage }>(`/tasks/${taskId}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}

export async function fetchTaskImagesApi(taskId: string): Promise<TaskImage[]> {
  const response = await api.get<{ data: TaskImage[] }>(`/tasks/${taskId}/images`);
  return response.data.data;
}

export async function deleteTaskImageApi(taskId: string, imageId: string): Promise<void> {
  await api.delete(`/tasks/${taskId}/images/${imageId}`);
}

export function getImageStreamUrl(fileUrl: string): string {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) return fileUrl;
  return fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`;
}

export async function uploadTaskDocumentApi(taskId: string, formData: FormData): Promise<TaskDocument> {
  const response = await api.post<{ data: TaskDocument }>(`/tasks/${taskId}/documents`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}

export async function fetchTaskDocumentsApi(taskId: string): Promise<TaskDocument[]> {
  const response = await api.get<{ data: TaskDocument[] }>(`/tasks/${taskId}/documents`);
  return response.data.data;
}

export async function deleteTaskDocumentApi(taskId: string, documentId: string): Promise<void> {
  await api.delete(`/tasks/${taskId}/documents/${documentId}`);
}

export function getDocumentDownloadUrl(fileUrl: string): string {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) return fileUrl;
  return fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`;
}

export async function addEmployeeDescriptionApi(taskId: string, content: string): Promise<Task> {
  const response = await api.post<{ data: Task }>(`/tasks/${taskId}/employee-descriptions`, { content });
  return response.data.data;
}

export async function updateEmployeeDescriptionApi(taskId: string, descId: string, content: string): Promise<Task> {
  const response = await api.patch<{ data: Task }>(`/tasks/${taskId}/employee-descriptions/${descId}`, { content });
  return response.data.data;
}

export async function deleteEmployeeDescriptionApi(taskId: string, descId: string): Promise<Task> {
  const response = await api.delete<{ data: Task }>(`/tasks/${taskId}/employee-descriptions/${descId}`);
  return response.data.data;
}

export async function bulkDeleteVideosApi(taskId: string, payload: { videoIds?: string[]; all?: boolean }): Promise<void> {
  await api.post(`/tasks/${taskId}/videos/bulk-delete`, payload);
}

export async function bulkDeleteImagesApi(taskId: string, payload: { imageIds?: string[]; all?: boolean }): Promise<void> {
  await api.post(`/tasks/${taskId}/images/bulk-delete`, payload);
}

export async function bulkDeleteDocumentsApi(taskId: string, payload: { documentIds?: string[]; all?: boolean }): Promise<void> {
  await api.post(`/tasks/${taskId}/documents/bulk-delete`, payload);
}



