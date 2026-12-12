import {
  createIncidentEscalation,
  getIncidentDiagnostics,
  getIncidentEscalations,
  getIncidentKbLinks,
  getIncidentResolution,
  getIncidentTriage,
  getKbRecommendations,
  getM365ScenariosList,
  getM365SupportAnalytics,
  linkKbArticleToIncident,
  saveIncidentResolution,
  saveIncidentTriage,
  startIncidentDiagnosticSession,
  unlinkKbArticleFromIncident,
  updateIncidentDiagnosticSession,
  updateIncidentDiagnosticStep,
} from '../services/m365Lab.service.js';

export function recommendKbHandler(req, res) {
  const recommendations = getKbRecommendations(req.db, req.user, req.query);
  res.status(200).json({ data: recommendations });
}

export function listIncidentKbLinksHandler(req, res) {
  const links = getIncidentKbLinks(req.db, req.user, req.params.id);
  res.status(200).json({ data: links });
}

export function linkKbArticleHandler(req, res) {
  const links = linkKbArticleToIncident(req.db, req.user, req.params.id, req.body);
  res.status(201).json({ data: links });
}

export function unlinkKbArticleHandler(req, res) {
  const links = unlinkKbArticleFromIncident(
    req.db,
    req.user,
    req.params.id,
    req.params.articleId
  );
  res.status(200).json({ data: links });
}

export function getTriageHandler(req, res) {
  const result = getIncidentTriage(req.db, req.user, req.params.id);
  res.status(200).json({ data: result });
}

export function saveTriageHandler(req, res) {
  const result = saveIncidentTriage(req.db, req.user, req.params.id, req.body);
  res.status(200).json({ data: result });
}

export function listDiagnosticsHandler(req, res) {
  const sessions = getIncidentDiagnostics(req.db, req.user, req.params.id);
  res.status(200).json({ data: sessions });
}

export function startDiagnosticHandler(req, res) {
  const session = startIncidentDiagnosticSession(req.db, req.user, req.params.id, req.body);
  res.status(201).json({ data: session });
}

export function updateDiagnosticSessionHandler(req, res) {
  const session = updateIncidentDiagnosticSession(
    req.db,
    req.user,
    req.params.id,
    req.params.sessionId,
    req.body
  );
  res.status(200).json({ data: session });
}

export function updateDiagnosticStepHandler(req, res) {
  const session = updateIncidentDiagnosticStep(
    req.db,
    req.user,
    req.params.id,
    req.params.sessionId,
    req.params.stepId,
    req.body
  );
  res.status(200).json({ data: session });
}

export function listEscalationsHandler(req, res) {
  const escalations = getIncidentEscalations(req.db, req.user, req.params.id);
  res.status(200).json({ data: escalations });
}

export function createEscalationHandler(req, res) {
  const escalation = createIncidentEscalation(req.db, req.user, req.params.id, req.body);
  res.status(201).json({ data: escalation });
}

export function getResolutionHandler(req, res) {
  const resolution = getIncidentResolution(req.db, req.user, req.params.id);
  res.status(200).json({ data: resolution });
}

export function saveResolutionHandler(req, res) {
  const resolution = saveIncidentResolution(req.db, req.user, req.params.id, req.body);
  res.status(200).json({ data: resolution });
}

export function listM365ScenariosHandler(req, res) {
  const scenarios = getM365ScenariosList(req.db);
  res.status(200).json({ data: scenarios });
}

export function m365SupportAnalyticsHandler(req, res) {
  const analytics = getM365SupportAnalytics(req.db, req.query);
  res.status(200).json({ data: analytics });
}
