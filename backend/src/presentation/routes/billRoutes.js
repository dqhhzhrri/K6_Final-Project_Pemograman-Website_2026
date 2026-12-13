import { Router } from 'express';
import {
  getBill,
  getBills,
  getQrisBillStatus,
  patchVerifyBill,
  postBillPayment,
  postQrisBill,
  postQrisBillPaid,
} from '../controllers/billController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getBills);
router.get('/:id', getBill);
router.post('/:id/payment', postBillPayment);
router.post('/:id/qris', postQrisBill);
router.get('/:id/qris/status', getQrisBillStatus);
router.post('/:id/qris/paid', postQrisBillPaid);
router.patch('/:id/verify', requireRole('ADMIN'), patchVerifyBill);

export default router;
