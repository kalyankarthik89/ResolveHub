import {
  ESCALATION_DESTINATIONS,
  KB_PLATFORMS,
  RUNBOOK_HELPFULNESS_OPTIONS,
} from '../constants/kb.constants.js';

function roundToOneDecimal(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  return Math.round(Number(value) * 10) / 10;
}

export function queryM365SupportAnalytics(db, { startAt, endAt, nowIso } = {}) {
  const conditions = ['i.archived_at IS NULL'];
  const params = [];

  if (startAt) {
    conditions.push('i.created_at >= ?');
    params.push(startAt);
  }
  if (endAt) {
    conditions.push('i.created_at <= ?');
    params.push(endAt);
  }

  const incidentWhere = `WHERE ${conditions.join(' AND ')}`;

  // 1. M365 Incidents by Platform (distinguishing simulated scenarios vs local/live records)
  const platformRows = db
    .prepare(
      `SELECT
         COALESCE(i.m365_platform, t.affected_platform) AS platform,
         COUNT(*) AS totalCount,
         COALESCE(SUM(CASE WHEN i.is_simulated = 1 THEN 1 ELSE 0 END), 0) AS simulatedCount,
         COALESCE(SUM(CASE WHEN i.is_simulated = 0 THEN 1 ELSE 0 END), 0) AS localLiveCount
       FROM incidents i
       LEFT JOIN incident_triage t ON t.incident_id = i.id
       ${incidentWhere}
         AND COALESCE(i.m365_platform, t.affected_platform) IN (${KB_PLATFORMS.map(() => '?').join(', ')})
       GROUP BY COALESCE(i.m365_platform, t.affected_platform)`
    )
    .all(...params, ...KB_PLATFORMS);

  const platformMap = new Map(platformRows.map((row) => [row.platform, row]));
  const byPlatform = KB_PLATFORMS.map((platform) => {
    const row = platformMap.get(platform);
    return {
      platform,
      totalCount: row?.totalCount ?? 0,
      simulatedCount: row?.simulatedCount ?? 0,
      localLiveCount: row?.localLiveCount ?? 0,
    };
  });

  // 2. Linked Runbook Usage
  const linkSummaryRow = db
    .prepare(
      `SELECT
         COUNT(*) AS totalLinks,
         COUNT(DISTINCT l.incident_id) AS linkedIncidentsCount
       FROM incident_kb_links l
       INNER JOIN incidents i ON i.id = l.incident_id
       ${incidentWhere}`
    )
    .get(...params);

  const topLinkedRunbooks = db
    .prepare(
      `SELECT
         kb.article_code AS articleCode,
         kb.title,
         kb.platform,
         COUNT(l.id) AS linkCount
       FROM incident_kb_links l
       INNER JOIN kb_articles kb ON kb.id = l.kb_article_id
       INNER JOIN incidents i ON i.id = l.incident_id
       ${incidentWhere}
       GROUP BY kb.id, kb.article_code, kb.title, kb.platform
       ORDER BY linkCount DESC, kb.article_code ASC
       LIMIT 8`
    )
    .all(...params);

  // 3. Diagnostic Sessions & Steps Completion
  const diagSessionRow = db
    .prepare(
      `SELECT
         COUNT(*) AS totalSessions,
         COALESCE(SUM(CASE WHEN s.status = 'in_progress' THEN 1 ELSE 0 END), 0) AS inProgressSessions,
         COALESCE(SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END), 0) AS completedSessions,
         COALESCE(SUM(CASE WHEN s.status = 'escalated' THEN 1 ELSE 0 END), 0) AS escalatedSessions
       FROM incident_diagnostic_sessions s
       INNER JOIN incidents i ON i.id = s.incident_id
       ${incidentWhere}`
    )
    .get(...params);

  const diagStepRow = db
    .prepare(
      `SELECT
         COUNT(*) AS totalSteps,
         COALESCE(SUM(CASE WHEN st.status = 'completed' THEN 1 ELSE 0 END), 0) AS completedSteps,
         COALESCE(SUM(CASE WHEN st.status = 'not_applicable' THEN 1 ELSE 0 END), 0) AS notApplicableSteps,
         COALESCE(SUM(CASE WHEN st.status = 'pending' THEN 1 ELSE 0 END), 0) AS pendingSteps
       FROM incident_diagnostic_steps st
       INNER JOIN incidents i ON i.id = st.incident_id
       ${incidentWhere}`
    )
    .get(...params);

  const stepDenominator = diagStepRow?.totalSteps ?? 0;
  const stepCompletionRate =
    stepDenominator > 0
      ? roundToOneDecimal(((diagStepRow.completedSteps + diagStepRow.notApplicableSteps) / stepDenominator) * 100)
      : null;

  // 4. Escalated vs Resolved Cases + Common Escalation Destinations
  const m365ScopeRow = db
    .prepare(
      `SELECT
         COUNT(DISTINCT i.id) AS totalM365Incidents,
         COUNT(DISTINCT CASE WHEN i.is_simulated = 1 THEN i.id END) AS simulatedM365Incidents,
         COUNT(DISTINCT CASE WHEN i.is_simulated = 0 THEN i.id END) AS localLiveM365Incidents,
         COUNT(DISTINCT e.incident_id) AS escalatedIncidentsCount,
         COUNT(DISTINCT CASE WHEN i.status IN ('resolved', 'closed') THEN i.id END) AS resolvedM365IncidentsCount
       FROM incidents i
       LEFT JOIN incident_triage t ON t.incident_id = i.id
       LEFT JOIN incident_escalations e ON e.incident_id = i.id
       ${incidentWhere}
         AND (
           i.m365_platform IS NOT NULL
           OR t.affected_platform IN (${KB_PLATFORMS.map(() => '?').join(', ')})
           OR EXISTS (SELECT 1 FROM incident_kb_links l WHERE l.incident_id = i.id)
         )`
    )
    .get(...params, ...KB_PLATFORMS);

  const destRows = db
    .prepare(
      `SELECT
         e.escalation_destination AS destination,
         COUNT(*) AS count
       FROM incident_escalations e
       INNER JOIN incidents i ON i.id = e.incident_id
       ${incidentWhere}
       GROUP BY e.escalation_destination
       ORDER BY count DESC, destination ASC`
    )
    .all(...params);

  const destMap = new Map(destRows.map((row) => [row.destination, row.count]));
  const escalationDestinations = ESCALATION_DESTINATIONS.map((destination) => ({
    destination,
    count: destMap.get(destination) ?? 0,
  }));

  // 5. Runbook Helpfulness
  const helpfulnessRows = db
    .prepare(
      `SELECT
         r.runbook_helpfulness AS rating,
         COUNT(*) AS count
       FROM incident_resolutions r
       INNER JOIN incidents i ON i.id = r.incident_id
       ${incidentWhere} AND r.runbook_helpfulness IS NOT NULL
       GROUP BY r.runbook_helpfulness`
    )
    .all(...params);

  const helpfulnessMap = new Map(helpfulnessRows.map((row) => [row.rating, row.count]));
  const helpfulnessBreakdown = RUNBOOK_HELPFULNESS_OPTIONS.map((rating) => ({
    rating,
    count: helpfulnessMap.get(rating) ?? 0,
  }));
  const helpfulCount = helpfulnessMap.get('helpful') ?? 0;
  const partiallyHelpfulCount = helpfulnessMap.get('partially_helpful') ?? 0;
  const notHelpfulCount = helpfulnessMap.get('not_helpful') ?? 0;
  const ratedRunbookDenominator = helpfulCount + partiallyHelpfulCount + notHelpfulCount;
  const helpfulnessRate =
    ratedRunbookDenominator > 0
      ? roundToOneDecimal(((helpfulCount + partiallyHelpfulCount) / ratedRunbookDenominator) * 100)
      : null;

  // 6. SLA Performance for applicable M365 support incidents
  const slaRow = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN i.status IN ('open', 'in_progress') AND i.sla_due_at IS NOT NULL AND i.sla_due_at < ? THEN 1 ELSE 0 END), 0) AS overdueUnresolvedCount,
         COALESCE(SUM(CASE WHEN i.status IN ('resolved', 'closed') AND i.sla_due_at IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) <= i.sla_due_at THEN 1 ELSE 0 END), 0) AS resolvedOnTimeCount,
         COALESCE(SUM(CASE WHEN i.status IN ('resolved', 'closed') AND i.sla_due_at IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) > i.sla_due_at THEN 1 ELSE 0 END), 0) AS resolvedLateCount,
         AVG(
           CASE
             WHEN i.status IN ('resolved', 'closed') AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL
             THEN (julianday(COALESCE(i.resolved_at, i.closed_at)) - julianday(i.created_at)) * 24.0
             ELSE NULL
           END
         ) AS avgResolutionHours
       FROM incidents i
       LEFT JOIN incident_triage t ON t.incident_id = i.id
       ${incidentWhere}
         AND (
           i.m365_platform IS NOT NULL
           OR t.affected_platform IN (${KB_PLATFORMS.map(() => '?').join(', ')})
           OR EXISTS (SELECT 1 FROM incident_kb_links l WHERE l.incident_id = i.id)
         )`
    )
    .get(nowIso, ...params, ...KB_PLATFORMS);

  const slaDenominator = (slaRow?.resolvedOnTimeCount ?? 0) + (slaRow?.resolvedLateCount ?? 0);
  const slaComplianceRate =
    slaDenominator > 0
      ? roundToOneDecimal((slaRow.resolvedOnTimeCount / slaDenominator) * 100)
      : null;

  return {
    scope: {
      totalM365Incidents: m365ScopeRow?.totalM365Incidents ?? 0,
      simulatedM365Incidents: m365ScopeRow?.simulatedM365Incidents ?? 0,
      localLiveM365Incidents: m365ScopeRow?.localLiveM365Incidents ?? 0,
      escalatedIncidentsCount: m365ScopeRow?.escalatedIncidentsCount ?? 0,
      resolvedM365IncidentsCount: m365ScopeRow?.resolvedM365IncidentsCount ?? 0,
    },
    byPlatform,
    linkedRunbooks: {
      totalLinks: linkSummaryRow?.totalLinks ?? 0,
      linkedIncidentsCount: linkSummaryRow?.linkedIncidentsCount ?? 0,
      topLinkedRunbooks,
    },
    diagnostics: {
      totalSessions: diagSessionRow?.totalSessions ?? 0,
      inProgressSessions: diagSessionRow?.inProgressSessions ?? 0,
      completedSessions: diagSessionRow?.completedSessions ?? 0,
      escalatedSessions: diagSessionRow?.escalatedSessions ?? 0,
      totalSteps: diagStepRow?.totalSteps ?? 0,
      completedSteps: diagStepRow?.completedSteps ?? 0,
      notApplicableSteps: diagStepRow?.notApplicableSteps ?? 0,
      pendingSteps: diagStepRow?.pendingSteps ?? 0,
      stepCompletionRate,
    },
    escalationDestinations,
    helpfulness: {
      totalRecorded: helpfulnessRows.reduce((sum, r) => sum + r.count, 0),
      ratedCount: ratedRunbookDenominator,
      helpfulRate: helpfulnessRate,
      breakdown: helpfulnessBreakdown,
    },
    sla: {
      overdueUnresolvedCount: slaRow?.overdueUnresolvedCount ?? 0,
      resolvedOnTimeCount: slaRow?.resolvedOnTimeCount ?? 0,
      resolvedLateCount: slaRow?.resolvedLateCount ?? 0,
      slaDenominator,
      slaComplianceRate,
      avgResolutionHours: roundToOneDecimal(slaRow?.avgResolutionHours),
    },
    definitions: {
      stepCompletionRate:
        '(completedSteps + notApplicableSteps) / totalSteps * 100; null (N/A) when totalSteps = 0',
      helpfulRate:
        '(helpful + partially_helpful) / (helpful + partially_helpful + not_helpful) * 100; null (N/A) when ratedCount = 0',
      slaComplianceRate:
        'resolvedOnTimeCount / (resolvedOnTimeCount + resolvedLateCount) * 100; null (N/A) when denominator = 0',
      avgResolutionHours:
        'AVG resolution hours strictly across resolved/closed M365 incidents; null (N/A) when 0 completed',
    },
  };
}
