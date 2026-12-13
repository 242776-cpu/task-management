import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchDepartments, fetchDepartmentUsers, createDepartmentApi, deleteDepartmentApi } from '../api/departmentApi';

export function useDepartments() {
  return useQuery({
    queryKey: ['departments'],
    queryFn: fetchDepartments,
    staleTime: 5 * 60 * 1000, // 5 mins — departments don't change often
  });
}

export function useDepartmentUsers(departmentId: string | null | undefined) {
  return useQuery({
    queryKey: ['departments', departmentId, 'users'],
    queryFn: () => fetchDepartmentUsers(departmentId!),
    enabled: Boolean(departmentId),
    staleTime: 60 * 1000,
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => createDepartmentApi(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });
}

export function useDeleteDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDepartmentApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });
}
