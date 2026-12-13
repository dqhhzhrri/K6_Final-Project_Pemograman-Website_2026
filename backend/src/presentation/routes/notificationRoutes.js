import { Router } from 'express';
import {
  getOwnerNotifications,
  getTenantNotifications,
  markTenantNotificationAsRead,
} from '../controllers/notificationController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.use(authMiddleware);
router.get('/', requireRole('ADMIN'), getOwnerNotifications);
router.get('/penghuni', getTenantNotifications);
router.post('/penghuni/read', requireRole('PENGHUNI'), markTenantNotificationAsRead);

export default router;
