import { Router } from 'express';
import {
  analyticsDistributionHandler,
  analyticsSlaHandler,
  analyticsTeamWorkloadHandler,
  analyticsTrendsHandler,
} from '../controllers/analytics.controller.js';
import { m365SupportAnalyticsHandler } from '../controllers/m365Lab.controller.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireRole('admin', 'agent'));

router.get('/trends', analyticsTrendsHandler);
router.get('/distribution', analyticsDistributionHandler);
router.get('/sla', analyticsSlaHandler);
router.get('/team-workload', analyticsTeamWorkloadHandler);
router.get('/m365-support', m365SupportAnalyticsHandler);

export default router;
