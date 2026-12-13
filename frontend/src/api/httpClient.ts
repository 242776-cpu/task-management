import axios from 'axios';

export const AUTH_TOKEN_KEY = 'evernest_auth_token';
export const AUTH_UNAUTHORIZED_EVENT = 'evernest:auth-unauthorized';

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
export const httpClient = axios.create({
  baseURL: configuredBaseUrl || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

httpClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = String(error?.config?.url || '');
    const isAuthEntryPoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/logout') ||
      requestUrl.includes('/users/profile');

    if (status === 401 && !isAuthEntryPoint && typeof window !== 'undefined') {
      window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);
