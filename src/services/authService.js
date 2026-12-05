const SESSION_KEY = 'kostku_session';

export const ROLES = { TENANT: 'tenant', OWNER: 'owner' };

const USERS = [
  {
    id: 'owner-1',
    role: ROLES.OWNER,
    name: 'Bu Kos',
    email: 'pemilik@kostku.id',
    password: 'pemilik123',
  },
  {
    id: 'tenant-1',
    role: ROLES.TENANT,
    name: 'Einstein',
    email: 'einstein@kostku.id',
    password: 'penghuni123',
    phone: '02134232121',
    room: 'A',
    rentStart: '2026-12-05', 
    rentMonths: 1, 
    dueDay: 5,
  },
];

export const DEMO_ACCOUNTS = USERS.map(({ role, email, password }) => ({ role, email, password }));

export function getRentInfo(user, today = new Date()) {
  const [y, m, d] = user.rentStart.split('-').map(Number);
const start = new Date(y, m - 1, d);
  const end = new Date(start);
  end.setMonth(end.getMonth() + user.rentMonths);
  const daysLeft = Math.max(0, Math.ceil((end - today) / 86400000));
  return { start, end, daysLeft, months: user.rentMonths };
}

export function homePathFor(role) {
  return role === ROLES.OWNER ? '/owner/dashboard' : '/tenant/dashboard';
}

export function login({ email, password, role }) {
  const cleanEmail = email.trim().toLowerCase();
  const user = USERS.find((u) => u.email === cleanEmail && u.password === password);

  if (!user) return { ok: false, error: 'Email atau kata sandi salah.' };
  if (user.role !== role) {
    return {
      ok: false,
      error:
        role === ROLES.OWNER
          ? 'Akun ini bukan akun pemilik. Pilih tab Penghuni.'
          : 'Akun ini bukan akun penghuni. Pilih tab Pemilik.',
    };
  }

  const session = { ...user };
  delete session.password; 
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
}
