import { Router } from 'express';
import { resetDemo } from '../controllers/demoResetController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post('/reset-demo', authMiddleware, requireRole('ADMIN'), resetDemo);

export default router;
