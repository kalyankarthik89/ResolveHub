import {
  addIncidentComment,
  archiveExistingIncident,
  createNewIncident,
  getIncidentAuditLogs,
  getIncidentComments,
  getIncidentDetails,
  getIncidentsList,
  updateExistingIncident,
} from '../services/incident.service.js';

export function listIncidentsHandler(req, res) {
  const result = getIncidentsList(req.db, req.user, req.query);
  res.status(200).json(result);
}

export function getIncidentHandler(req, res) {
  const incident = getIncidentDetails(req.db, req.user, req.params.id, req.query);
  res.status(200).json({ data: incident });
}

export function createIncidentHandler(req, res) {
  const created = createNewIncident(req.db, req.user, req.body);
  res.status(201).json({ data: created });
}

export function updateIncidentHandler(req, res) {
  const updated = updateExistingIncident(req.db, req.user, req.params.id, req.body);
  res.status(200).json({ data: updated });
}

export function deleteIncidentHandler(req, res) {
  const result = archiveExistingIncident(req.db, req.user, req.params.id, req.body);
  res.status(200).json({ data: result });
}

export function listCommentsHandler(req, res) {
  const comments = getIncidentComments(req.db, req.user, req.params.id);
  res.status(200).json({ data: comments });
}

export function createCommentHandler(req, res) {
  const comment = addIncidentComment(req.db, req.user, req.params.id, req.body);
  res.status(201).json({ data: comment });
}

export function listAuditLogsHandler(req, res) {
  const logs = getIncidentAuditLogs(req.db, req.user, req.params.id);
  res.status(200).json({ data: logs });
}
