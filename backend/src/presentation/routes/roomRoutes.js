import { Router } from 'express';
import {
  getRoom,
  getRooms,
  postRoom,
  putRoom,
  removeRoom,
} from '../controllers/roomController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getRooms);
router.get('/:id', getRoom);
router.post('/', requireRole('ADMIN'), postRoom);
router.put('/:id', requireRole('ADMIN'), putRoom);
router.delete('/:id', requireRole('ADMIN'), removeRoom);

export default router;
