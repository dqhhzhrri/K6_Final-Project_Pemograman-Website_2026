import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './presentation/routes/authRoutes.js';
import profileRoutes from './presentation/routes/profileRoutes.js';
import roomRoutes from './presentation/routes/roomRoutes.js';
import facilityRoutes from './presentation/routes/facilityRoutes.js';
import tenantRoutes from './presentation/routes/tenantRoutes.js';
import complaintRoutes from './presentation/routes/complaintRoutes.js';
import billRoutes from './presentation/routes/billRoutes.js';
import notificationRoutes from './presentation/routes/notificationRoutes.js';
import demoResetRoutes from './presentation/routes/demoResetRoutes.js';
import {
  dashboardRouter,
  reportRouter,
  transactionRouter,
} from './presentation/routes/reportRoutes.js';
import { errorHandler, notFoundHandler } from './presentation/middlewares/errorHandler.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL
      ? process.env.FRONTEND_URL.split(',').map((u) => u.trim())
      : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'KostKu Backend API berjalan normal.',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/kamar', roomRoutes);
app.use('/api/fasilitas', facilityRoutes);
app.use('/api/penghuni', tenantRoutes);
app.use('/api/komplain', complaintRoutes);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/laporan', reportRouter);
app.use('/api/transaksi', transactionRouter);
app.use('/api/tagihan', billRoutes);
app.use('/api/notifikasi', notificationRoutes);
app.use('/api/master', demoResetRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
