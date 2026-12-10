import { Router } from 'express';
import {
  getComplaints,
  patchRespondComplaint,
  postComplaint,
  removeComplaint,
} from '../controllers/complaintController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getComplaints);
router.post('/', postComplaint);
router.patch('/:id/respond', requireRole('ADMIN'), patchRespondComplaint);
router.delete('/:id', removeComplaint);

export default router;
