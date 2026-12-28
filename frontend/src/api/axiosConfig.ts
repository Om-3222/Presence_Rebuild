import axios, { type AxiosRequestConfig } from 'axios';

export type AuthRole = 'teacher' | 'student';

const TOKEN_KEY = 'presence-auth-token';
const ROLE_KEY = 'presence-auth-role';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export interface RequestOptions extends AxiosRequestConfig {
  requiresAuth?: boolean;
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export function getStoredAuth(): { token: string; role: AuthRole } | null {
  if (typeof window === 'undefined') return null;
  const token = window.localStorage.getItem(TOKEN_KEY);
  const role = window.localStorage.getItem(ROLE_KEY);
  if (!token || (role !== 'teacher' && role !== 'student')) return null;
  return { token, role };
}

export function setStoredAuth(token: string, role: AuthRole): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(ROLE_KEY, role);
}

export function clearStoredAuth(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(ROLE_KEY);
}

function extractErrorDetail(error: unknown): { status: number; detail: string } {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data as
      | { detail?: unknown; message?: unknown }
      | undefined;

    if (typeof data?.detail === 'string') return { status, detail: data.detail };
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      const first = data.detail[0] as { msg?: unknown };
      if (typeof first?.msg === 'string') return { status, detail: first.msg };
    }
    if (typeof data?.message === 'string') return { status, detail: data.message };
    return {
      status,
      detail: error.response?.statusText || error.message || 'Request failed.',
    };
  }
  return { status: 0, detail: 'Unable to reach the server.' };
}

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const opts = config as RequestOptions;
  if (opts.requiresAuth) {
    const stored = getStoredAuth();
    if (!stored) {
      return Promise.reject(new ApiError(401, 'Not authenticated.'));
    }
    config.headers.Authorization = `Bearer ${stored.token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const { status, detail } = extractErrorDetail(error);
    const opts = axios.isAxiosError(error)
      ? (error.config as RequestOptions | undefined)
      : undefined;

    if (status === 401 && opts?.requiresAuth) {
      clearStoredAuth();
    }
    return Promise.reject(new ApiError(status, detail));
  },
);

export async function get<T>(url: string, config?: RequestOptions): Promise<T> {
  const { data } = await api.get<T>(url, config);
  return data;
}

export async function post<T>(
  url: string,
  body?: unknown,
  config?: RequestOptions,
): Promise<T> {
  const { data } = await api.post<T>(url, body, config);
  return data;
}

export async function put<T>(
  url: string,
  body?: unknown,
  config?: RequestOptions,
): Promise<T> {
  const { data } = await api.put<T>(url, body, config);
  return data;
}

export async function patch<T>(
  url: string,
  body?: unknown,
  config?: RequestOptions,
): Promise<T> {
  const { data } = await api.patch<T>(url, body, config);
  return data;
}

export async function del<T>(url: string, config?: RequestOptions): Promise<T> {
  const { data } = await api.delete<T>(url, config);
  return data;
}
