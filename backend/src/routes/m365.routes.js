import { Router } from 'express';
import { listM365ScenariosHandler } from '../controllers/m365Lab.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/scenarios', requireRole('admin', 'agent'), listM365ScenariosHandler);

export default router;
