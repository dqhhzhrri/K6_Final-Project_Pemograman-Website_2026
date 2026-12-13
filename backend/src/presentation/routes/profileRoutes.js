import { Router } from 'express';
import multer from 'multer';
import {
  deleteMyProfilePhoto,
  getMyProfile,
  patchMyProfile,
  uploadMyProfilePhoto,
} from '../controllers/profileController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB sesuai uploadService.js FE
});

router.use(authMiddleware);

router.get('/', getMyProfile);
// Penghuni (PENGHUNI) hanya boleh mengganti/menghapus foto profil; ubah data diri hanya oleh Pemilik (ADMIN)
router.patch('/', requireRole('ADMIN'), patchMyProfile);
router.post('/photo', upload.single('photo'), uploadMyProfilePhoto);
router.delete('/photo', deleteMyProfilePhoto);

export default router;
