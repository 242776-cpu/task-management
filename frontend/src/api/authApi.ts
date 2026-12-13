import { httpClient } from './httpClient';
import { User } from './userApi';

export interface AuthResponse {
  message: string;
  data: {
    token: string;
    user: User;
  };
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  departmentId?: string;
}

export async function loginApi(email: string, password: string): Promise<AuthResponse['data']> {
  const response = await httpClient.post<AuthResponse>('/auth/login', { email, password });
  return response.data.data;
}

export async function registerApi(payload: RegisterPayload): Promise<AuthResponse['data']> {
  const response = await httpClient.post<AuthResponse>('/auth/register', payload);
  return response.data.data;
}

export async function fetchMeApi(token: string): Promise<User> {
  const response = await httpClient.get<{ data: User }>('/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data.data;
}

export async function logoutApi(token?: string | null): Promise<void> {
  try {
    await httpClient.post('/auth/logout', {}, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
  } catch {
    // Best-effort audit logging on logout
  }
}
