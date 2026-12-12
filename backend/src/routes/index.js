import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import analyticsRoutes from './analytics.routes.js';
import { createAuthRouter } from './auth.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import healthRoutes from './health.routes.js';
import incidentRoutes from './incident.routes.js';
import kbRoutes from './kb.routes.js';
import m365Routes from './m365.routes.js';
import userRoutes from './user.routes.js';

export function createApiRouter({ loginRateLimiter }) {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', createAuthRouter({ loginRateLimiter }));
  router.use('/incidents', incidentRoutes);
  router.use('/kb', kbRoutes);
  router.use('/m365', m365Routes);
  router.use('/users', requireAuth, userRoutes);
  router.use('/dashboard', dashboardRoutes);
  router.use('/analytics', analyticsRoutes);

  return router;
}
