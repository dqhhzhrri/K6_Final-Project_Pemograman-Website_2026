import { Router } from 'express';
import {
  getBillDetail,
  getBills,
  patchVerifyBill,
  postBill,
  postGenerateMonthlyBills,
  putBill,
  removeBill,
} from '../controllers/billController.js';
import { getQris, postProof } from '../controllers/transferController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { requireAdminApprovalKey } from '../middlewares/adminKeyMiddleware.js';
import { uploadProofFiles } from '../middlewares/uploadMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getBills); // admin: semua, penghuni: miliknya (dibatasi di service)
router.post('/', requireRole('ADMIN'), postBill);
router.post('/generate-bulanan', requireRole('ADMIN'), postGenerateMonthlyBills);

router.get('/:id', getBillDetail);
router.put('/:id', requireRole('ADMIN'), putBill);
router.delete('/:id', requireRole('ADMIN'), removeBill);

// Domain Transfer
router.get('/:id/qris', getQris);
router.post('/:id/upload-bukti', requireRole('PENGHUNI'), uploadProofFiles, postProof);

// Verifikasi asinkron: JWT + role ADMIN + Admin Approval Key
router.patch('/:id/verifikasi', requireRole('ADMIN'), requireAdminApprovalKey, patchVerifyBill);

export default router;
