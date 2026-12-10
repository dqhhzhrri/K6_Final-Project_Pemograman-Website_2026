import { Router } from 'express';
import {
  getTenant,
  getTenants,
  postTenant,
  putTenant,
  removeTenant,
} from '../controllers/tenantController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

// Hanya ADMIN yang boleh melihat & mengelola daftar seluruh penghuni
router.use(authMiddleware, requireRole('ADMIN'));

router.get('/', getTenants);
router.get('/:id', getTenant);
router.post('/', postTenant);
router.put('/:id', putTenant);
router.delete('/:id', removeTenant);

export default router;
