import { Router } from 'express';
import { getMethods } from '../controllers/transferController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(authMiddleware);
router.get('/', getMethods);

export default router;
