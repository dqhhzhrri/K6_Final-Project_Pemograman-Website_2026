import { Router } from 'express';
import multer from 'multer';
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
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

// Hanya ADMIN yang boleh melihat & mengelola daftar seluruh penghuni
router.use(authMiddleware, requireRole('ADMIN'));

router.get('/', getTenants);
router.get('/:id', getTenant);
router.post('/', upload.single('photo'), postTenant);
router.put('/:id', upload.single('photo'), putTenant);
router.delete('/:id', removeTenant);

export default router;
