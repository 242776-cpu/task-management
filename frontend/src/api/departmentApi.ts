import { httpClient } from './httpClient';

export interface Department {
  id: string;
  name: string;
  iconUrl: string | null;
  headId: string | null;
  headedBy: { id: string; name: string } | null;
  _count: { users: number; assignedTasks: number };
}

export async function fetchDepartments(): Promise<Department[]> {
  const response = await httpClient.get<{ data: Department[] }>('/departments');
  return response.data.data;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export async function fetchDepartmentUsers(departmentId: string): Promise<User[]> {
  const response = await httpClient.get<{ data: User[] }>(`/departments/${departmentId}/users`);
  return response.data.data;
}

export async function createDepartmentApi(name: string, iconUrl?: string): Promise<Department> {
  const response = await httpClient.post<{ data: Department }>('/departments', {
    name,
    iconUrl: iconUrl || null,
  });
  return response.data.data;
}

export async function deleteDepartmentApi(id: string): Promise<void> {
  await httpClient.delete(`/departments/${id}`);
}
