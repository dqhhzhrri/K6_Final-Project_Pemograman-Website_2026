import { Router } from 'express';
import { getNotifikasi } from '../controllers/notificationController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(authMiddleware);
router.get('/', getNotifikasi);

export default router;
