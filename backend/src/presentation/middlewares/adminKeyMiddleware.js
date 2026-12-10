import { verifyAdminApprovalKeyAsync } from '../../infrastructure/security/jwtService.js';
import { HttpError } from '../utils/httpError.js';

/**
 * Middleware verifikasi Admin Approval Key secara asinkron.
 * Header: `x-admin-approval-key: <key-atau-token-dari-/api/auth/admin-approval-key>`
 */
export async function requireAdminApprovalKey(req, _res, next) {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new HttpError(403, 'Hanya Admin yang dapat melakukan aksi ini.');
    }

    const providedKey =
      req.headers['x-admin-approval-key'] || req.body?.adminApprovalKey;

    if (!providedKey) {
      throw new HttpError(
        403,
        'Admin approval key wajib disertakan pada header x-admin-approval-key.'
      );
    }

    const isValid = await verifyAdminApprovalKeyAsync(String(providedKey), req.user);
    if (!isValid) {
      throw new HttpError(403, 'Admin approval key tidak valid atau sudah kedaluwarsa.');
    }

    return next();
  } catch (err) {
    return next(err);
  }
}
