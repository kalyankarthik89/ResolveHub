import { Router } from 'express';
import {
  createCommentHandler,
  createIncidentHandler,
  deleteIncidentHandler,
  getIncidentHandler,
  listAuditLogsHandler,
  listCommentsHandler,
  listIncidentsHandler,
  updateIncidentHandler,
} from '../controllers/incident.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listIncidentsHandler);
router.post('/', createIncidentHandler);
router.get('/:id', getIncidentHandler);
router.patch('/:id', requireRole('admin', 'agent'), updateIncidentHandler);
router.delete('/:id', requireRole('admin'), deleteIncidentHandler);
router.get('/:id/comments', listCommentsHandler);
router.post('/:id/comments', createCommentHandler);
router.get('/:id/audit-logs', listAuditLogsHandler);

export default router;
