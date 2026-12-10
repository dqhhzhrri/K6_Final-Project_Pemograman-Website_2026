import { HttpError } from '../utils/httpError.js';

/**
 * Middleware RBAC: mencegah penghuni mengakses route admin hanya lewat manipulasi URL/API.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new HttpError(401, 'Autentikasi diperlukan.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new HttpError(403, 'Akses ditolak. Peran akun Anda tidak diizinkan membuka resource ini.')
      );
    }
    return next();
  };
}
