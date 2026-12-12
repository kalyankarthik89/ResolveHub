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
import {
  createEscalationHandler,
  getResolutionHandler,
  getTriageHandler,
  linkKbArticleHandler,
  listDiagnosticsHandler,
  listEscalationsHandler,
  listIncidentKbLinksHandler,
  saveResolutionHandler,
  saveTriageHandler,
  startDiagnosticHandler,
  unlinkKbArticleHandler,
  updateDiagnosticSessionHandler,
  updateDiagnosticStepHandler,
} from '../controllers/m365Lab.controller.js';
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

// Phase 2 — Microsoft 365 Collaboration Support Lab incident workflows
router.get('/:id/kb-links', listIncidentKbLinksHandler);
router.post('/:id/kb-links', requireRole('admin', 'agent'), linkKbArticleHandler);
router.delete('/:id/kb-links/:articleId', requireRole('admin', 'agent'), unlinkKbArticleHandler);

router.get('/:id/triage', requireRole('admin', 'agent'), getTriageHandler);
router.put('/:id/triage', requireRole('admin', 'agent'), saveTriageHandler);

router.get('/:id/diagnostics', requireRole('admin', 'agent'), listDiagnosticsHandler);
router.post('/:id/diagnostics', requireRole('admin', 'agent'), startDiagnosticHandler);
router.patch(
  '/:id/diagnostics/:sessionId',
  requireRole('admin', 'agent'),
  updateDiagnosticSessionHandler
);
router.patch(
  '/:id/diagnostics/:sessionId/steps/:stepId',
  requireRole('admin', 'agent'),
  updateDiagnosticStepHandler
);

router.get('/:id/escalations', requireRole('admin', 'agent'), listEscalationsHandler);
router.post('/:id/escalations', requireRole('admin', 'agent'), createEscalationHandler);

router.get('/:id/resolution', getResolutionHandler);
router.put('/:id/resolution', requireRole('admin', 'agent'), saveResolutionHandler);

export default router;
