import type { AxiosInstance, AxiosRequestConfig } from 'axios';
import { api } from './client';

/**
 * HTTP client used by the personal-space helpers (`api/spaces.ts`). The public site keeps the
 * default (`api`, public session token); the admin application swaps in its own instance at
 * startup so the admin pages never share the public site's token.
 */
let client: AxiosInstance = api;

export function configureHttpClient(instance: AxiosInstance) {
  client = instance;
}

export const http = {
  get: <T = unknown>(url: string, config?: AxiosRequestConfig) => client.get<T>(url, config),
  post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => client.post<T>(url, data, config),
  put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => client.put<T>(url, data, config),
  patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => client.patch<T>(url, data, config),
  delete: <T = unknown>(url: string, config?: AxiosRequestConfig) => client.delete<T>(url, config),
};
