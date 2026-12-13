import {
  getAdminApprovalKey,
  getAuthToken,
  refreshAdminApprovalKey,
} from './authService.js';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

export async function apiRequest(
  path,
  {
    method = 'GET',
    body = undefined,
    isFormData = false,
    requireAdminKey = false,
    signal = undefined,
  } = {}
) {
  const token = getAuthToken();
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (requireAdminKey) {
    let key = getAdminApprovalKey();
    if (!key) {
      key = await refreshAdminApprovalKey(signal);
    }
    if (key) {
      headers['x-admin-approval-key'] = key;
    }
  }

  const makeInit = (hdrs) => ({
    method,
    headers: hdrs,
    signal,
    ...(body !== undefined
      ? { body: isFormData ? body : JSON.stringify(body) }
      : {}),
  });

  let res = await fetch(`${API_BASE_URL}${path}`, makeInit(headers));

  // Jika approval key 15 menit habis saat admin melakukan mutasi, refresh 1x lalu ulangi
  if (requireAdminKey && res.status === 403 && token) {
    const freshKey = await refreshAdminApprovalKey(signal);
    if (freshKey) {
      headers['x-admin-approval-key'] = freshKey;
      res = await fetch(`${API_BASE_URL}${path}`, makeInit(headers));
    }
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload?.success === false) {
    throw new Error(payload?.message || `Permintaan gagal (HTTP ${res.status}).`);
  }

  return payload;
}
