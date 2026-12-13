import { Router } from 'express';
import {
  getCategories,
  getReport,
  getSummary,
  getTransactions,
  postTransaction,
  removeTransaction,
} from '../controllers/reportController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';

export const dashboardRouter = Router();
dashboardRouter.get('/summary', authMiddleware, getSummary);

export const reportRouter = Router();
reportRouter.get('/', authMiddleware, getReport);

export const transactionRouter = Router();
transactionRouter.use(authMiddleware, requireRole('ADMIN'));
transactionRouter.get('/kategori', getCategories);
transactionRouter.get('/', getTransactions);
transactionRouter.post('/', postTransaction);
transactionRouter.delete('/:id', removeTransaction);
