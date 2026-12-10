import { Router } from 'express';
import {
  getFacilities,
  postFacility,
  putFacility,
  removeFacility,
} from '../controllers/facilityController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.use(authMiddleware);

// Dropdown fasilitas bisa diakses user terautentikasi; mutasi khusus ADMIN
router.get('/', getFacilities);
router.post('/', requireRole('ADMIN'), postFacility);
router.put('/:id', requireRole('ADMIN'), putFacility);
router.delete('/:id', requireRole('ADMIN'), removeFacility);

export default router;
