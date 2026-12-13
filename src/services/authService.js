const SESSION_KEY = 'kostku_session';
const TOKEN_KEY = 'kostku_token';
const ADMIN_APPROVAL_KEY = 'kostku_admin_approval_key';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const ROLES = { TENANT: 'tenant', OWNER: 'owner' };

export const DEMO_ACCOUNTS = [
  { role: ROLES.OWNER, email: 'pemilik@kostku.id', password: 'pemilik123' },
  { role: ROLES.TENANT, email: 'einstein@kostku.id', password: 'penghuni123' },
];

function mapBackendUserToSession(apiUser) {
  if (!apiUser) return null;
  const role = apiUser.feRole || (apiUser.role === 'ADMIN' ? ROLES.OWNER : ROLES.TENANT);
  return {
    id: apiUser.id,
    role,
    name: apiUser.nama || apiUser.name || '',
    email: apiUser.email || '',
    phone: apiUser.noHp || '',
    room: apiUser.kamar?.nomorKamar || '',
    roomId: apiUser.kamar?.id ?? null,
    avatarUrl: apiUser.avatarUrl || null,
    rentStart: apiUser.rentInfo?.start || new Date().toISOString().slice(0, 10),
    rentMonths: apiUser.rentInfo?.months ?? 1,
    dueDay: apiUser.rentInfo?.dueDay ?? 5,
  };
}

function clearAuthStorage() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(ADMIN_APPROVAL_KEY);
}

export function getRentInfo(user, today = new Date()) {
  if (!user?.rentStart) {
    return { start: today, end: today, daysLeft: 0, months: user?.rentMonths ?? 1 };
  }
  const [y, m, d] = String(user.rentStart).slice(0, 10).split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const end = new Date(start);
  end.setMonth(end.getMonth() + (user.rentMonths ?? 1));
  const daysLeft = Math.max(0, Math.ceil((end - today) / 86400000));
  return { start, end, daysLeft, months: user.rentMonths ?? 1 };
}

export function homePathFor(role) {
  return role === ROLES.OWNER ? '/owner/dashboard' : '/tenant/dashboard';
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function getAdminApprovalKey() {
  try {
    return sessionStorage.getItem(ADMIN_APPROVAL_KEY) || null;
  } catch {
    return null;
  }
}

export function getAdminAuthHeaders() {
  const token = getAuthToken();
  const approvalKey = getAdminApprovalKey();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(approvalKey ? { 'x-admin-approval-key': approvalKey } : {}),
  };
}

export async function refreshAdminApprovalKey(signal) {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/admin-approval-key`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    if (!res.ok) return null;
    const payload = await res.json().catch(() => ({}));
    const key = payload?.data?.adminApprovalKey || null;
    if (key) sessionStorage.setItem(ADMIN_APPROVAL_KEY, key);
    return key;
  } catch {
    return null;
  }
}

export async function login({ email, password, role }) {
  const cleanEmail = String(email || '').trim().toLowerCase();

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password, role }),
    });

    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload.success || !payload.data?.token) {
      return {
        ok: false,
        error: payload.message || 'Email atau kata sandi salah.',
      };
    }

    const session = mapBackendUserToSession(payload.data.user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    localStorage.setItem(TOKEN_KEY, payload.data.token);

    if (payload.data.adminApprovalKey) {
      sessionStorage.setItem(ADMIN_APPROVAL_KEY, payload.data.adminApprovalKey);
    } else {
      sessionStorage.removeItem(ADMIN_APPROVAL_KEY);
    }

    return { ok: true, user: session };
  } catch {
    return {
      ok: false,
      error: 'Tidak dapat terhubung ke server backend. Pastikan server API sedang berjalan.',
    };
  }
}

/**
 * Verifikasi akses halaman /owner/* secara ASINKRON ke backend menggunakan JWT + Admin Approval Key.
 * Tidak mempercayai localStorage mentah agar manipulasi URL/DevTools tetap ditolak server.
 */
export async function verifyAdminSession(signal) {
  const token = getAuthToken();
  let approvalKey = getAdminApprovalKey();

  if (!token) {
    return { ok: false, status: 401 };
  }

  try {
    // Jika approval key belum ada di sessionStorage (misal baru buka tab baru), minta key secara asinkron
    if (!approvalKey) {
      const refreshRes = await fetch(`${API_BASE_URL}/api/auth/admin-approval-key`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });
      if (!refreshRes.ok) {
        if (refreshRes.status === 401 || refreshRes.status === 423) clearAuthStorage();
        return { ok: false, status: refreshRes.status };
      }
      const refreshPayload = await refreshRes.json().catch(() => ({}));
      approvalKey = refreshPayload?.data?.adminApprovalKey || null;
      if (!approvalKey) return { ok: false, status: 403 };
      sessionStorage.setItem(ADMIN_APPROVAL_KEY, approvalKey);
    }

    let verifyRes = await fetch(`${API_BASE_URL}/api/auth/verify-admin`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-admin-approval-key': approvalKey,
      },
      signal,
    });

    // Jika key 15 menit kedaluwarsa tapi JWT masih aktif, refresh key 1x secara asinkron lalu cek ulang
    if (verifyRes.status === 403) {
      const refreshRes = await fetch(`${API_BASE_URL}/api/auth/admin-approval-key`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });
      if (refreshRes.ok) {
        const refreshPayload = await refreshRes.json().catch(() => ({}));
        const nextKey = refreshPayload?.data?.adminApprovalKey;
        if (nextKey) {
          sessionStorage.setItem(ADMIN_APPROVAL_KEY, nextKey);
          verifyRes = await fetch(`${API_BASE_URL}/api/auth/verify-admin`, {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
              'x-admin-approval-key': nextKey,
            },
            signal,
          });
        }
      }
    }

    if (!verifyRes.ok) {
      if (verifyRes.status === 401 || verifyRes.status === 423) clearAuthStorage();
      else sessionStorage.removeItem(ADMIN_APPROVAL_KEY);
      return { ok: false, status: verifyRes.status };
    }

    const payload = await verifyRes.json().catch(() => ({}));
    return { ok: Boolean(payload?.data?.verified), status: 200, data: payload?.data };
  } catch (err) {
    if (err?.name === 'AbortError') return { ok: false, aborted: true };
    return { ok: false, status: 0 };
  }
}

/**
 * Verifikasi sesi user aktif secara asinkron ke GET /api/auth/me (untuk route penghuni).
 */
export async function verifyUserSession(signal) {
  const token = getAuthToken();
  if (!token) return { ok: false, status: 401, user: null };

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 423) clearAuthStorage();
      return { ok: false, status: res.status, user: null };
    }

    const payload = await res.json().catch(() => ({}));
    const session = mapBackendUserToSession(payload?.data);
    if (!session) return { ok: false, status: 401, user: null };

    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, status: 200, user: session };
  } catch (err) {
    if (err?.name === 'AbortError') return { ok: false, aborted: true, user: null };
    return { ok: false, status: 0, user: null };
  }
}

export function getSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function logout() {
  const token = getAuthToken();
  clearAuthStorage();

  if (token) {
    fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  }
}
