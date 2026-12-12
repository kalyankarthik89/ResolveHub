function parseJsonArray(raw, fallback = []) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function listIncidentKbLinks(db, incidentId, { requesterOnly = false } = {}) {
  const requesterFilter = requesterOnly ? 'AND kb.requester_visible = 1' : '';
  return db
    .prepare(
      `SELECT
         l.id,
         l.incident_id AS incidentId,
         l.kb_article_id AS kbArticleId,
         l.linked_by_user_id AS linkedByUserId,
         u.full_name AS linkedByName,
         l.link_source AS linkSource,
         l.match_reason AS matchReason,
         l.created_at AS createdAt,
         kb.article_code AS articleCode,
         kb.platform,
         kb.title,
         kb.problem_description AS problemDescription,
         kb.support_level AS supportLevel,
         kb.verification_status AS verificationStatus
       FROM incident_kb_links l
       INNER JOIN kb_articles kb ON kb.id = l.kb_article_id
       INNER JOIN users u ON u.id = l.linked_by_user_id
       WHERE l.incident_id = ? ${requesterFilter}
       ORDER BY l.created_at DESC, l.id DESC`
    )
    .all(incidentId);
}

export function findIncidentKbLink(db, incidentId, kbArticleId) {
  return db
    .prepare(
      `SELECT
         l.id,
         l.incident_id AS incidentId,
         l.kb_article_id AS kbArticleId,
         kb.article_code AS articleCode,
         kb.title
       FROM incident_kb_links l
       INNER JOIN kb_articles kb ON kb.id = l.kb_article_id
       WHERE l.incident_id = ? AND l.kb_article_id = ?`
    )
    .get(incidentId, kbArticleId);
}

export function insertIncidentKbLink(
  db,
  { incidentId, kbArticleId, linkedByUserId, linkSource, matchReason, createdAt }
) {
  const result = db
    .prepare(
      `INSERT INTO incident_kb_links (
         incident_id, kb_article_id, linked_by_user_id, link_source, match_reason, created_at
       ) VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(incidentId, kbArticleId, linkedByUserId, linkSource, matchReason || null, createdAt);
  return Number(result.lastInsertRowid);
}

export function deleteIncidentKbLink(db, incidentId, kbArticleId) {
  const result = db
    .prepare('DELETE FROM incident_kb_links WHERE incident_id = ? AND kb_article_id = ?')
    .run(incidentId, kbArticleId);
  return result.changes;
}

export function findTriageByIncidentId(db, incidentId) {
  const row = db
    .prepare(
      `SELECT
         t.incident_id AS incidentId,
         t.affected_platform AS affectedPlatform,
         t.affected_user_scope AS affectedUserScope,
         t.affected_user_count AS affectedUserCount,
         t.business_impact AS businessImpact,
         t.urgency,
         t.suggested_priority AS suggestedPriority,
         t.priority_confirmed AS priorityConfirmed,
         t.client_type AS clientType,
         t.operating_system AS operatingSystem,
         t.error_message AS errorMessage,
         t.web_app_works AS webAppWorks,
         t.connectivity_available AS connectivityAvailable,
         t.reproducible,
         t.recent_changes AS recentChanges,
         t.evidence_source AS evidenceSource,
         t.diagnostic_notes AS diagnosticNotes,
         t.updated_by_user_id AS updatedByUserId,
         u.full_name AS updatedByName,
         t.created_at AS createdAt,
         t.updated_at AS updatedAt
       FROM incident_triage t
       INNER JOIN users u ON u.id = t.updated_by_user_id
       WHERE t.incident_id = ?`
    )
    .get(incidentId);

  if (!row) return null;
  return {
    ...row,
    priorityConfirmed: Boolean(row.priorityConfirmed),
  };
}

export function upsertIncidentTriage(db, data) {
  db.prepare(
    `INSERT INTO incident_triage (
       incident_id, affected_platform, affected_user_scope, affected_user_count,
       business_impact, urgency, suggested_priority, priority_confirmed,
       client_type, operating_system, error_message, web_app_works,
       connectivity_available, reproducible, recent_changes, evidence_source,
       diagnostic_notes, updated_by_user_id, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(incident_id) DO UPDATE SET
       affected_platform = excluded.affected_platform,
       affected_user_scope = excluded.affected_user_scope,
       affected_user_count = excluded.affected_user_count,
       business_impact = excluded.business_impact,
       urgency = excluded.urgency,
       suggested_priority = excluded.suggested_priority,
       priority_confirmed = excluded.priority_confirmed,
       client_type = excluded.client_type,
       operating_system = excluded.operating_system,
       error_message = excluded.error_message,
       web_app_works = excluded.web_app_works,
       connectivity_available = excluded.connectivity_available,
       reproducible = excluded.reproducible,
       recent_changes = excluded.recent_changes,
       evidence_source = excluded.evidence_source,
       diagnostic_notes = excluded.diagnostic_notes,
       updated_by_user_id = excluded.updated_by_user_id,
       updated_at = excluded.updated_at`
  ).run(
    data.incidentId,
    data.affectedPlatform,
    data.affectedUserScope,
    data.affectedUserCount,
    data.businessImpact,
    data.urgency,
    data.suggestedPriority,
    data.priorityConfirmed ? 1 : 0,
    data.clientType,
    data.operatingSystem,
    data.errorMessage,
    data.webAppWorks,
    data.connectivityAvailable,
    data.reproducible,
    data.recentChanges,
    data.evidenceSource,
    data.diagnosticNotes,
    data.updatedByUserId,
    data.timestamp,
    data.timestamp
  );
  return findTriageByIncidentId(db, data.incidentId);
}

export function listDiagnosticSessionsByIncidentId(db, incidentId) {
  const sessions = db
    .prepare(
      `SELECT
         s.id,
         s.incident_id AS incidentId,
         s.kb_article_id AS kbArticleId,
         s.article_code AS articleCode,
         s.article_title_snapshot AS articleTitleSnapshot,
         s.started_by_user_id AS startedByUserId,
         u.full_name AS startedByName,
         s.status,
         s.outcome_summary AS outcomeSummary,
         s.started_at AS startedAt,
         s.updated_at AS updatedAt
       FROM incident_diagnostic_sessions s
       INNER JOIN users u ON u.id = s.started_by_user_id
       WHERE s.incident_id = ?
       ORDER BY s.started_at DESC, s.id DESC`
    )
    .all(incidentId);

  if (sessions.length === 0) return [];

  const stepsBySession = new Map();
  const steps = db
    .prepare(
      `SELECT
         st.id,
         st.session_id AS sessionId,
         st.incident_id AS incidentId,
         st.step_key AS stepKey,
         st.step_type AS stepType,
         st.step_title_snapshot AS stepTitleSnapshot,
         st.step_order AS stepOrder,
         st.status,
         st.finding_note AS findingNote,
         st.na_reason AS naReason,
         st.updated_by_user_id AS updatedByUserId,
         u.full_name AS updatedByName,
         st.updated_at AS updatedAt
       FROM incident_diagnostic_steps st
       LEFT JOIN users u ON u.id = st.updated_by_user_id
       WHERE st.incident_id = ?
       ORDER BY st.step_order ASC, st.id ASC`
    )
    .all(incidentId);

  for (const step of steps) {
    if (!stepsBySession.has(step.sessionId)) {
      stepsBySession.set(step.sessionId, []);
    }
    stepsBySession.get(step.sessionId).push(step);
  }

  return sessions.map((session) => {
    const sessionSteps = stepsBySession.get(session.id) || [];
    const completedCount = sessionSteps.filter((s) => s.status === 'completed').length;
    const notApplicableCount = sessionSteps.filter((s) => s.status === 'not_applicable').length;
    const pendingCount = sessionSteps.filter((s) => s.status === 'pending').length;
    return {
      ...session,
      steps: sessionSteps,
      counts: {
        total: sessionSteps.length,
        completed: completedCount,
        notApplicable: notApplicableCount,
        pending: pendingCount,
      },
    };
  });
}

export function findDiagnosticSession(db, incidentId, sessionId) {
  return db
    .prepare(
      `SELECT
         id,
         incident_id AS incidentId,
         kb_article_id AS kbArticleId,
         article_code AS articleCode,
         article_title_snapshot AS articleTitleSnapshot,
         status,
         outcome_summary AS outcomeSummary
       FROM incident_diagnostic_sessions
       WHERE id = ? AND incident_id = ?`
    )
    .get(sessionId, incidentId);
}

export function findDiagnosticSessionByArticleCode(db, incidentId, articleCode) {
  return db
    .prepare(
      `SELECT id, article_code AS articleCode
       FROM incident_diagnostic_sessions
       WHERE incident_id = ? AND article_code = ?`
    )
    .get(incidentId, articleCode);
}

export function insertDiagnosticSessionWithSteps(
  db,
  { incidentId, kbArticleId, articleCode, articleTitleSnapshot, startedByUserId, steps, timestamp }
) {
  const result = db
    .prepare(
      `INSERT INTO incident_diagnostic_sessions (
         incident_id, kb_article_id, article_code, article_title_snapshot,
         started_by_user_id, status, started_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, 'in_progress', ?, ?)`
    )
    .run(
      incidentId,
      kbArticleId,
      articleCode,
      articleTitleSnapshot,
      startedByUserId,
      timestamp,
      timestamp
    );
  const sessionId = Number(result.lastInsertRowid);

  const insertStep = db.prepare(
    `INSERT INTO incident_diagnostic_steps (
       session_id, incident_id, step_key, step_type, step_title_snapshot,
       step_order, status, updated_by_user_id, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
  );

  for (const step of steps) {
    insertStep.run(
      sessionId,
      incidentId,
      step.stepKey,
      step.stepType,
      step.stepTitleSnapshot,
      step.stepOrder,
      startedByUserId,
      timestamp
    );
  }

  return sessionId;
}

export function updateDiagnosticSessionRecord(db, sessionId, { status, outcomeSummary, timestamp }) {
  const assignments = ['updated_at = ?'];
  const params = [timestamp];
  if (status !== undefined) {
    assignments.push('status = ?');
    params.push(status);
  }
  if (outcomeSummary !== undefined) {
    assignments.push('outcome_summary = ?');
    params.push(outcomeSummary);
  }
  params.push(sessionId);
  db.prepare(`UPDATE incident_diagnostic_sessions SET ${assignments.join(', ')} WHERE id = ?`).run(
    ...params
  );
}

export function findDiagnosticStep(db, incidentId, sessionId, stepId) {
  return db
    .prepare(
      `SELECT
         id,
         session_id AS sessionId,
         incident_id AS incidentId,
         step_key AS stepKey,
         step_title_snapshot AS stepTitleSnapshot,
         status,
         finding_note AS findingNote,
         na_reason AS naReason
       FROM incident_diagnostic_steps
       WHERE id = ? AND session_id = ? AND incident_id = ?`
    )
    .get(stepId, sessionId, incidentId);
}

export function updateDiagnosticStepRecord(
  db,
  stepId,
  sessionId,
  { status, findingNote, naReason, updatedByUserId, timestamp }
) {
  db.prepare(
    `UPDATE incident_diagnostic_steps
     SET status = ?, finding_note = ?, na_reason = ?, updated_by_user_id = ?, updated_at = ?
     WHERE id = ?`
  ).run(status, findingNote ?? null, naReason ?? null, updatedByUserId, timestamp, stepId);

  db.prepare('UPDATE incident_diagnostic_sessions SET updated_at = ? WHERE id = ?').run(
    timestamp,
    sessionId
  );
}

export function listEscalationsByIncidentId(db, incidentId) {
  return db
    .prepare(
      `SELECT
         e.id,
         e.incident_id AS incidentId,
         e.escalated_by_user_id AS escalatedByUserId,
         u.full_name AS escalatedByName,
         e.assigned_agent_snapshot AS assignedAgentSnapshot,
         e.affected_service AS affectedService,
         e.impact,
         e.urgency,
         e.issue_summary AS issueSummary,
         e.diagnostic_steps_completed AS diagnosticStepsCompleted,
         e.findings,
         e.actions_attempted AS actionsAttempted,
         e.remaining_blockers AS remainingBlockers,
         e.required_permissions AS requiredPermissions,
         e.escalation_destination AS escalationDestination,
         e.is_simulated_handoff AS isSimulatedHandoff,
         e.created_at AS createdAt
       FROM incident_escalations e
       INNER JOIN users u ON u.id = e.escalated_by_user_id
       WHERE e.incident_id = ?
       ORDER BY e.created_at DESC, e.id DESC`
    )
    .all(incidentId)
    .map((row) => ({ ...row, isSimulatedHandoff: Boolean(row.isSimulatedHandoff) }));
}

export function insertEscalationRecord(db, data) {
  const result = db
    .prepare(
      `INSERT INTO incident_escalations (
         incident_id, escalated_by_user_id, assigned_agent_snapshot, affected_service,
         impact, urgency, issue_summary, diagnostic_steps_completed, findings,
         actions_attempted, remaining_blockers, required_permissions,
         escalation_destination, is_simulated_handoff, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    )
    .run(
      data.incidentId,
      data.escalatedByUserId,
      data.assignedAgentSnapshot,
      data.affectedService,
      data.impact,
      data.urgency,
      data.issueSummary,
      data.diagnosticStepsCompleted,
      data.findings,
      data.actionsAttempted,
      data.remainingBlockers,
      data.requiredPermissions,
      data.escalationDestination,
      data.timestamp
    );
  return Number(result.lastInsertRowid);
}

export function findResolutionByIncidentId(db, incidentId) {
  return db
    .prepare(
      `SELECT
         r.incident_id AS incidentId,
         r.cause_type AS causeType,
         r.cause_summary AS causeSummary,
         r.steps_performed AS stepsPerformed,
         r.resolution_action AS resolutionAction,
         r.verification_method AS verificationMethod,
         r.user_confirmation_status AS userConfirmationStatus,
         r.final_outcome AS finalOutcome,
         r.runbook_helpfulness AS runbookHelpfulness,
         r.recorded_by_user_id AS recordedByUserId,
         u.full_name AS recordedByName,
         r.recorded_at AS recordedAt,
         r.updated_at AS updatedAt
       FROM incident_resolutions r
       INNER JOIN users u ON u.id = r.recorded_by_user_id
       WHERE r.incident_id = ?`
    )
    .get(incidentId);
}

export function upsertResolutionRecord(db, data) {
  db.prepare(
    `INSERT INTO incident_resolutions (
       incident_id, cause_type, cause_summary, steps_performed, resolution_action,
       verification_method, user_confirmation_status, final_outcome, runbook_helpfulness,
       recorded_by_user_id, recorded_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(incident_id) DO UPDATE SET
       cause_type = excluded.cause_type,
       cause_summary = excluded.cause_summary,
       steps_performed = excluded.steps_performed,
       resolution_action = excluded.resolution_action,
       verification_method = excluded.verification_method,
       user_confirmation_status = excluded.user_confirmation_status,
       final_outcome = excluded.final_outcome,
       runbook_helpfulness = excluded.runbook_helpfulness,
       recorded_by_user_id = excluded.recorded_by_user_id,
       updated_at = excluded.updated_at`
  ).run(
    data.incidentId,
    data.causeType,
    data.causeSummary,
    data.stepsPerformed,
    data.resolutionAction,
    data.verificationMethod,
    data.userConfirmationStatus,
    data.finalOutcome,
    data.runbookHelpfulness,
    data.recordedByUserId,
    data.timestamp,
    data.timestamp
  );
  return findResolutionByIncidentId(db, data.incidentId);
}

export function listM365Scenarios(db) {
  const rows = db
    .prepare(
      `SELECT
         s.id,
         s.scenario_code AS scenarioCode,
         s.platform,
         s.title,
         s.user_reported_problem AS userReportedProblem,
         s.symptoms_json AS symptomsJson,
         s.business_impact AS businessImpact,
         s.urgency,
         s.suggested_priority AS suggestedPriority,
         s.applicable_article_code AS applicableArticleCode,
         s.initial_evidence_json AS initialEvidenceJson,
         s.expected_investigation_path_json AS expectedInvestigationPathJson,
         s.expected_outcome AS expectedOutcome,
         s.required_permission_level AS requiredPermissionLevel,
         s.verification_criteria AS verificationCriteria,
         s.is_simulated AS isSimulated,
         i.id AS incidentId,
         i.ticket_number AS ticketNumber,
         i.status AS incidentStatus
       FROM m365_scenarios s
       LEFT JOIN incidents i ON i.scenario_ref = s.scenario_code AND i.archived_at IS NULL
       ORDER BY s.scenario_code ASC`
    )
    .all();

  return rows.map((row) => ({
    id: row.id,
    scenarioCode: row.scenarioCode,
    platform: row.platform,
    title: row.title,
    userReportedProblem: row.userReportedProblem,
    symptoms: parseJsonArray(row.symptomsJson, []),
    businessImpact: row.businessImpact,
    urgency: row.urgency,
    suggestedPriority: row.suggestedPriority,
    applicableArticleCode: row.applicableArticleCode,
    initialEvidence: parseJsonArray(row.initialEvidenceJson, {}),
    expectedInvestigationPath: parseJsonArray(row.expectedInvestigationPathJson, []),
    expectedOutcome: row.expectedOutcome,
    requiredPermissionLevel: row.requiredPermissionLevel,
    verificationCriteria: row.verificationCriteria,
    isSimulated: Boolean(row.isSimulated),
    incidentId: row.incidentId || null,
    ticketNumber: row.ticketNumber || null,
    incidentStatus: row.incidentStatus || null,
  }));
}
