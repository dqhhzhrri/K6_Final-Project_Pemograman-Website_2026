export const AUTH_LIMITS = {
  MAX_FAILED_ATTEMPTS: 3,
  LOCKOUT_MINUTES: 15,
  MAX_LOCKOUT_BEFORE_BLOCK: 2,
  DEFAULT_IDLE_MINUTES: 30,
};

/**
 * Aturan domain brute-force sesuai flowchart:
 * - Salah 3x -> dikunci 15 menit (lockoutCount + 1)
 * - Jika berulang mencapai 2x lockout -> Blocked permanent
 */
export function evaluateLoginFailure(user, now = new Date()) {
  const nextAttempts = (user.failedLoginAttempts ?? 0) + 1;

  if (nextAttempts < AUTH_LIMITS.MAX_FAILED_ATTEMPTS) {
    const remaining = AUTH_LIMITS.MAX_FAILED_ATTEMPTS - nextAttempts;
    return {
      failedLoginAttempts: nextAttempts,
      lockoutCount: user.lockoutCount ?? 0,
      lockedUntil: null,
      isBlocked: false,
      statusCode: 401,
      message: `Email atau kata sandi salah. Sisa percobaan sebelum dikunci: ${remaining}x.`,
    };
  }

  const nextLockoutCount = (user.lockoutCount ?? 0) + 1;
  if (nextLockoutCount >= AUTH_LIMITS.MAX_LOCKOUT_BEFORE_BLOCK) {
    return {
      failedLoginAttempts: 0,
      lockoutCount: nextLockoutCount,
      lockedUntil: null,
      isBlocked: true,
      statusCode: 423,
      message: 'Akun diblokir permanen karena terlalu banyak percobaan gagal. Silakan hubungi pemilik kos.',
    };
  }

  const lockedUntil = new Date(now.getTime() + AUTH_LIMITS.LOCKOUT_MINUTES * 60 * 1000);
  return {
    failedLoginAttempts: 0,
    lockoutCount: nextLockoutCount,
    lockedUntil,
    isBlocked: false,
    statusCode: 423,
    message: `Terlalu banyak percobaan gagal (3x). Akun dikunci selama ${AUTH_LIMITS.LOCKOUT_MINUTES} menit.`,
  };
}

export function isAccountLocked(user, now = new Date()) {
  if (user.isBlocked) {
    return {
      locked: true,
      statusCode: 423,
      message: 'Akun Anda diblokir permanen. Silakan hubungi pemilik kos.',
    };
  }

  if (user.lockedUntil && new Date(user.lockedUntil).getTime() > now.getTime()) {
    const minutesLeft = Math.ceil(
      (new Date(user.lockedUntil).getTime() - now.getTime()) / 60000
    );
    return {
      locked: true,
      statusCode: 423,
      message: `Akun sedang dikunci sementara. Coba lagi dalam ${minutesLeft} menit.`,
    };
  }

  return { locked: false };
}

export function isSessionIdleExpired(lastActivityAt, idleMinutes, now = new Date()) {
  if (!lastActivityAt) return false;
  const limitMs = (Number(idleMinutes) || AUTH_LIMITS.DEFAULT_IDLE_MINUTES) * 60 * 1000;
  return now.getTime() - new Date(lastActivityAt).getTime() > limitMs;
}

/**
 * Hitung durasi sewa & sisa hari (sinkron dengan getRentInfo di authService.js FE).
 */
export function computeRentInfo(user, today = new Date()) {
  if (!user?.tanggalMasuk) {
    return {
      start: null,
      end: null,
      daysLeft: 0,
      months: user?.durasiSewa ?? 1,
      dueDay: user?.tanggalJatuhTempo ?? 5,
    };
  }
  const start = new Date(user.tanggalMasuk);
  const months = user.durasiSewa ?? 1;
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);
  const daysLeft = Math.max(0, Math.ceil((end.getTime() - today.getTime()) / 86400000));
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
    daysLeft,
    months,
    dueDay: user.tanggalJatuhTempo ?? 5,
  };
}

export function normalizeRoomCode(roomInput) {
  return String(roomInput || '')
    .trim()
    .replace(/^kamar\s+/i, '')
    .toUpperCase();
}
