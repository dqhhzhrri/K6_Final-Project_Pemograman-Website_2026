import { getSession } from './authService.js';
import { syncDataForRole } from './syncService.js';

export async function resetAllDemoData() {
  const session = getSession();
  if (session?.role) {
    await syncDataForRole(session.role);
  }
}

export function ensureDemoSeedInitialized() {
  // Data sekarang dikelola oleh Backend Express + Neon PostgreSQL (tidak memakai seed localStorage).
}
