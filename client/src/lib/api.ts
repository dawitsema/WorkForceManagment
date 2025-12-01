import { ApiResponse, AuditLogEntry, LoginResponse, PaginatedUsers, Tokens, User } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

interface ApiOptions extends RequestInit {
  auth?: Tokens | null;
  skipAuth?: boolean;
}

const buildHeaders = (options?: RequestInit) => {
  const headers = new Headers(options?.headers ?? {});
  if (!headers.has('Content-Type') && !(options?.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
};

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  const headers = buildHeaders(options);

  if (!options.skipAuth && options.auth?.accessToken) {
    headers.set('Authorization', `Bearer ${options.auth.accessToken}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    body: options.body instanceof FormData ? options.body : options.body,
  });

  const contentType = response.headers.get('Content-Type');
  const isJson = contentType?.includes('application/json');
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message = typeof payload === 'string' ? payload : payload?.message ?? 'Request failed';
    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
}

export const api = {
  register: (payload: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) =>
    apiFetch<ApiResponse<{ message: string }>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  login: (emailOrUsername: string, password: string) =>
    apiFetch<ApiResponse<LoginResponse>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ emailOrUsername, password }),
      skipAuth: true,
    }),
  refresh: (refreshToken: string) =>
    apiFetch<ApiResponse<Tokens>>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
      skipAuth: true,
    }),
  profile: (tokens: Tokens) =>
    apiFetch<ApiResponse<User>>('/users/profile', {
      method: 'GET',
      auth: tokens,
    }),
  users: (tokens: Tokens, params?: URLSearchParams) => {
    const query = params?.toString() ?? '';
    return apiFetch<ApiResponse<PaginatedUsers>>(`/users${query ? `?${query}` : ''}`, {
      method: 'GET',
      auth: tokens,
    });
  },
  auditLogs: (tokens: Tokens) =>
    apiFetch<ApiResponse<AuditLogEntry[]>>('/admin/audit/logs', {
      method: 'GET',
      auth: tokens,
    }),
};

