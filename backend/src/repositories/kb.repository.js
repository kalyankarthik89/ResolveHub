function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function parseJsonColumn(rawValue, fallback = []) {
  if (!rawValue) return fallback;
  try {
    return JSON.parse(rawValue);
  } catch {
    return fallback;
  }
}

function mapKbArticleRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    articleCode: row.articleCode,
    platform: row.platform,
    title: row.title,
    problemDescription: row.problemDescription,
    confirmedFacts: parseJsonColumn(row.confirmedFactsJson, []),
    symptoms: parseJsonColumn(row.symptomsJson, []),
    possibleCauses: parseJsonColumn(row.possibleCausesJson, []),
    diagnosticQuestions: parseJsonColumn(row.diagnosticQuestionsJson, []),
    prerequisites: parseJsonColumn(row.prerequisitesJson, []),
    troubleshootingSteps: parseJsonColumn(row.troubleshootingStepsJson, []),
    expectedOutcome: row.expectedOutcome,
    resolutionVerification: row.resolutionVerification,
    escalationConditions: parseJsonColumn(row.escalationConditionsJson, []),
    supportLevel: row.supportLevel,
    requiredPermissions: row.requiredPermissions,
    applicableClients: parseJsonColumn(row.applicableClientsJson, []),
    officialReferences: parseJsonColumn(row.officialReferencesJson, []),
    lastReviewedAt: row.lastReviewedAt,
    verificationStatus: row.verificationStatus,
    internalProcedures: parseJsonColumn(row.internalProceduresJson, []),
    internalEscalationNote: row.internalEscalationNote || null,
    requesterVisible: Boolean(row.requesterVisible),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const KB_SELECT_COLUMNS = `
  id,
  article_code AS articleCode,
  platform,
  title,
  problem_description AS problemDescription,
  confirmed_facts_json AS confirmedFactsJson,
  symptoms_json AS symptomsJson,
  possible_causes_json AS possibleCausesJson,
  diagnostic_questions_json AS diagnosticQuestionsJson,
  prerequisites_json AS prerequisitesJson,
  troubleshooting_steps_json AS troubleshootingStepsJson,
  expected_outcome AS expectedOutcome,
  resolution_verification AS resolutionVerification,
  escalation_conditions_json AS escalationConditionsJson,
  support_level AS supportLevel,
  required_permissions AS requiredPermissions,
  applicable_clients_json AS applicableClientsJson,
  official_references_json AS officialReferencesJson,
  last_reviewed_at AS lastReviewedAt,
  verification_status AS verificationStatus,
  internal_procedures_json AS internalProceduresJson,
  internal_escalation_note AS internalEscalationNote,
  requester_visible AS requesterVisible,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

export function listKbArticles(
  db,
  { page, limit, platform, supportLevel, search, requesterOnly = false, includeInternalSearch = false }
) {
  const conditions = [];
  const params = [];

  if (requesterOnly) {
    conditions.push('requester_visible = 1');
  }

  if (platform) {
    conditions.push('platform = ?');
    params.push(platform);
  }

  if (supportLevel) {
    conditions.push('support_level = ?');
    params.push(supportLevel);
  }

  if (search) {
    const pattern = `%${escapeLikePattern(search)}%`;
    if (includeInternalSearch) {
      conditions.push(
        `(article_code LIKE ? ESCAPE '\\'
          OR platform LIKE ? ESCAPE '\\'
          OR title LIKE ? ESCAPE '\\'
          OR problem_description LIKE ? ESCAPE '\\'
          OR symptoms_json LIKE ? ESCAPE '\\'
          OR possible_causes_json LIKE ? ESCAPE '\\'
          OR troubleshooting_steps_json LIKE ? ESCAPE '\\'
          OR applicable_clients_json LIKE ? ESCAPE '\\'
          OR internal_procedures_json LIKE ? ESCAPE '\\'
          OR COALESCE(internal_escalation_note, '') LIKE ? ESCAPE '\\')`
      );
      params.push(
        pattern,
        pattern,
        pattern,
        pattern,
        pattern,
        pattern,
        pattern,
        pattern,
        pattern,
        pattern
      );
    } else {
      conditions.push(
        `(article_code LIKE ? ESCAPE '\\'
          OR platform LIKE ? ESCAPE '\\'
          OR title LIKE ? ESCAPE '\\'
          OR problem_description LIKE ? ESCAPE '\\'
          OR symptoms_json LIKE ? ESCAPE '\\'
          OR possible_causes_json LIKE ? ESCAPE '\\'
          OR troubleshooting_steps_json LIKE ? ESCAPE '\\'
          OR applicable_clients_json LIKE ? ESCAPE '\\')`
      );
      params.push(pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS total FROM kb_articles ${whereClause}`)
    .get(...params);

  const rows = db
    .prepare(
      `SELECT ${KB_SELECT_COLUMNS}
       FROM kb_articles
       ${whereClause}
       ORDER BY article_code ASC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  return {
    items: rows.map(mapKbArticleRow),
    total: totalRow?.total ?? 0,
  };
}

export function getKbFacets(db, { requesterOnly = false } = {}) {
  const whereClause = requesterOnly ? 'WHERE requester_visible = 1' : '';

  const platforms = db
    .prepare(
      `SELECT platform AS value, COUNT(*) AS count
       FROM kb_articles
       ${whereClause}
       GROUP BY platform
       ORDER BY platform ASC`
    )
    .all();

  const supportLevels = db
    .prepare(
      `SELECT support_level AS value, COUNT(*) AS count
       FROM kb_articles
       ${whereClause}
       GROUP BY support_level`
    )
    .all();

  return { platforms, supportLevels };
}

export function findKbArticleById(db, id) {
  const row = db
    .prepare(`SELECT ${KB_SELECT_COLUMNS} FROM kb_articles WHERE id = ?`)
    .get(id);
  return mapKbArticleRow(row);
}

export function findKbArticleByCode(db, articleCode) {
  const row = db
    .prepare(`SELECT ${KB_SELECT_COLUMNS} FROM kb_articles WHERE article_code = ?`)
    .get(articleCode);
  return mapKbArticleRow(row);
}
