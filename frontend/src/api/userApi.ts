import { httpClient } from './httpClient';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'DEPARTMENT_HEAD' | 'EMPLOYEE';
  departmentId: string | null;
  department: { id: string; name: string } | null;
  headedDepartments?: { id: string; name: string }[];
}

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'DEPARTMENT_HEAD' | 'EMPLOYEE';
  departmentId?: string;
  ledDepartmentIds?: string[];
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  password?: string;
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'DEPARTMENT_HEAD' | 'EMPLOYEE';
  departmentId?: string | null;
  ledDepartmentIds?: string[];
}

export interface UpdateProfileData {
  name?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
}

export async function fetchAllUsers(): Promise<User[]> {
  const response = await httpClient.get<{ data: User[] }>('/users');
  return response.data.data;
}

export async function createUserApi(data: CreateUserData): Promise<User> {
  const response = await httpClient.post<{ data: User }>('/users', data);
  return response.data.data;
}

export async function updateUserApi(id: string, data: UpdateUserData): Promise<User> {
  const response = await httpClient.put<{ data: User }>(`/users/${id}`, data);
  return response.data.data;
}

export async function updateProfileApi(data: UpdateProfileData): Promise<User> {
  const response = await httpClient.put<{ data: User }>('/users/me', data);
  return response.data.data;
}

export async function deleteUserApi(id: string): Promise<void> {
  await httpClient.delete(`/users/${id}`);
}
