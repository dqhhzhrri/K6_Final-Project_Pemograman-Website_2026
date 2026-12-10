import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { HttpError } from '../../presentation/utils/httpError.js';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new HttpError(500, 'JWT_SECRET belum dikonfigurasi di environment.');
  }
  return secret;
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new HttpError(401, 'Sesi login telah berakhir. Silakan login ulang.');
    }
    throw new HttpError(401, 'Token autentikasi tidak valid.');
  }
}

/**
 * Terbitkan Admin Approval Key Token secara asinkron (berlaku 15 menit, terikat ke adminId).
 */
export async function issueAdminApprovalTokenAsync(adminUser) {
  const secret = getJwtSecret();
  const payload = {
    type: 'ADMIN_APPROVAL_KEY',
    sub: adminUser.id,
    role: adminUser.role,
    nonce: crypto.randomBytes(12).toString('hex'),
  };

  return new Promise((resolve, reject) => {
    jwt.sign(payload, secret, { expiresIn: '15m' }, (err, token) => {
      if (err) reject(err);
      else resolve(token);
    });
  });
}

/**
 * Validasi Admin Approval Key secara asinkron.
 * Mendukung 2 mekanisme aman:
 * 1) Static key terkonfigurasi (`ADMIN_APPROVAL_KEY`) dibandingkan secara timing-safe.
 * 2) Signed short-lived approval token dari `POST /api/auth/admin-approval-key` yang terikat pada adminId.
 */
export async function verifyAdminApprovalKeyAsync(providedKey, adminUser) {
  if (!providedKey || typeof providedKey !== 'string') {
    return false;
  }

  const configuredKey = process.env.ADMIN_APPROVAL_KEY;
  if (configuredKey) {
    const a = Buffer.from(providedKey);
    const b = Buffer.from(configuredKey);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  return new Promise((resolve) => {
    jwt.verify(providedKey, getJwtSecret(), (err, decoded) => {
      if (err || !decoded) return resolve(false);
      const valid =
        decoded.type === 'ADMIN_APPROVAL_KEY' &&
        decoded.role === 'ADMIN' &&
        Number(decoded.sub) === Number(adminUser.id);
      return resolve(valid);
    });
  });
}
