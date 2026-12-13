import {
  getAdminAuthHeaders,
  getAuthToken,
  logout,
} from './authService.js';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const { params, ...fetchOptions } = options;
  const isAdminRequest = options.admin === true;
  const baseHeaders = isAdminRequest ? getAdminAuthHeaders() : {};
  const token = getAuthToken();
  if (token && !baseHeaders.Authorization) {
    baseHeaders.Authorization = `Bearer ${token}`;
  }
  const headers = {
    ...(fetchOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...baseHeaders,
    ...(options.headers || {}),
  };

  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value);
      }
    });
  }

  let res;
  try {
    res = await fetch(url.toString(), {
      ...fetchOptions,
      headers,
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server backend. Pastikan server API sedang berjalan.', 0);
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    const message = payload.message || `Permintaan gagal (${res.status}).`;
    if (res.status === 401) {
      logout();
      window.dispatchEvent(new Event('kostku:auth-expired'));
    }
    throw new ApiError(message, res.status, payload.details);
  }

  return payload.data;
}

export const apiGet = (path, options = {}) =>
  request(path, { method: 'GET', ...options });

export const apiPost = (path, body, options = {}) =>
  request(path, {
    method: 'POST',
    body: body instanceof FormData ? body : JSON.stringify(body),
    ...options,
  });

export const apiPatch = (path, body, options = {}) =>
  request(path, {
    method: 'PATCH',
    body: body instanceof FormData ? body : JSON.stringify(body),
    ...options,
  });

export const apiDelete = (path, options = {}) =>
  request(path, { method: 'DELETE', ...options });
