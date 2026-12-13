import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createTask, fetchTask, fetchTasks, updateTaskApi, updateTaskStatus, assignTaskToEmployee, addModificationApi, updateModificationStatusApi, deleteTaskApi, bulkDeleteTasksApi, importTasksApi, uploadTaskVideoApi, deleteTaskVideoApi, bulkDeleteVideosApi, uploadTaskImageApi, deleteTaskImageApi, bulkDeleteImagesApi, uploadTaskDocumentApi, deleteTaskDocumentApi, bulkDeleteDocumentsApi, addEmployeeDescriptionApi, updateEmployeeDescriptionApi, deleteEmployeeDescriptionApi, CreateTaskPayload, UpdateTaskPayload } from '../api/taskApi';
import { TaskStatus } from '../types/task';

export function useTasks(page?: number, limit?: number) {
  return useQuery({ queryKey: ['tasks', page ?? 'all', limit ?? 'all'], queryFn: () => fetchTasks(page, limit) });
}

export function useTask(id: string | null) {
  return useQuery({ queryKey: ['tasks', id], queryFn: () => fetchTask(id as string), enabled: Boolean(id) });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTaskPayload }) => updateTaskApi(id, payload),
    onSuccess: (task) => {
      queryClient.setQueryData(['tasks', task.id], task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });
}

export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => updateTaskStatus(id, status),
    onSuccess: (task) => {
      queryClient.setQueryData(['tasks', task.id], task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTaskPayload) => createTask(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useAssignTaskEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, employeeId, employeeIds }: { id: string; employeeId?: string | null; employeeIds?: string[] }) =>
      assignTaskToEmployee(id, employeeId ?? null, employeeIds),
    onSuccess: (task) => {
      queryClient.setQueryData(['tasks', task.id], task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useAddModification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, payload }: { taskId: string; payload: { title?: string; description: string } }) => addModificationApi(taskId, payload),
    onSuccess: (task) => {
      queryClient.setQueryData(['tasks', task.id], task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useUpdateModificationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, modId, status }: { taskId: string; modId: string; status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' }) => updateModificationStatusApi(taskId, modId, status),
    onSuccess: (task) => {
      queryClient.setQueryData(['tasks', task.id], task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTaskApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });
}

export function useBulkDeleteTasks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => bulkDeleteTasksApi(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });
}

export function useImportTasks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => importTasksApi(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });
}

export function useUploadTaskVideo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, formData }: { taskId: string; formData: FormData }) => uploadTaskVideoApi(taskId, formData),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useDeleteTaskVideo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, videoId }: { taskId: string; videoId: string }) => deleteTaskVideoApi(taskId, videoId),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useUploadTaskImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, formData }: { taskId: string; formData: FormData }) => uploadTaskImageApi(taskId, formData),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useDeleteTaskImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, imageId }: { taskId: string; imageId: string }) => deleteTaskImageApi(taskId, imageId),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useUploadTaskDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, formData }: { taskId: string; formData: FormData }) => uploadTaskDocumentApi(taskId, formData),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useDeleteTaskDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, documentId }: { taskId: string; documentId: string }) => deleteTaskDocumentApi(taskId, documentId),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useAddEmployeeDescription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, content }: { taskId: string; content: string }) => addEmployeeDescriptionApi(taskId, content),
    onSuccess: (task) => {
      queryClient.setQueryData(['tasks', task.id], task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useUpdateEmployeeDescription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, descId, content }: { taskId: string; descId: string; content: string }) =>
      updateEmployeeDescriptionApi(taskId, descId, content),
    onSuccess: (task) => {
      queryClient.setQueryData(['tasks', task.id], task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useDeleteEmployeeDescription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, descId }: { taskId: string; descId: string }) =>
      deleteEmployeeDescriptionApi(taskId, descId),
    onSuccess: (task) => {
      queryClient.setQueryData(['tasks', task.id], task);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useBulkDeleteTaskVideos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, payload }: { taskId: string; payload: { videoIds?: string[]; all?: boolean } }) =>
      bulkDeleteVideosApi(taskId, payload),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useBulkDeleteTaskImages() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, payload }: { taskId: string; payload: { imageIds?: string[]; all?: boolean } }) =>
      bulkDeleteImagesApi(taskId, payload),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}

export function useBulkDeleteTaskDocuments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, payload }: { taskId: string; payload: { documentIds?: string[]; all?: boolean } }) =>
      bulkDeleteDocumentsApi(taskId, payload),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', taskId] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}




