import { Router } from 'express';
import { dashboardSummaryHandler } from '../controllers/analytics.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/summary', dashboardSummaryHandler);

export default router;
