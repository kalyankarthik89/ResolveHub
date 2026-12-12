// Deterministic keyword, platform, and category matching rules for M365 Knowledge Base recommendations.
// No external AI APIs or probabilistic ML models are used.

const STOP_WORDS = new Set([
  'with',
  'from',
  'that',
  'this',
  'have',
  'cannot',
  'when',
  'into',
  'only',
  'user',
  'users',
  'they',
  'their',
  'after',
  'been',
  'does',
  'still',
  'issue',
  'error',
]);

const ARTICLE_MATCH_RULES = {
  'KB-M365-001': {
    keywords: ['teams', 'sign-in', 'signin', 'login', 'loop', 'token', 'cache', 'white screen', 'missing out'],
    categories: ['access', 'software'],
  },
  'KB-M365-002': {
    keywords: ['teams', 'microphone', 'mic', 'camera', 'webcam', 'audio', 'muted', 'headset', 'sound'],
    categories: ['hardware', 'software'],
  },
  'KB-M365-003': {
    keywords: ['teams', 'join', 'meeting', 'lobby', 'external participant', 'connect', 'kickoff'],
    categories: ['network', 'vpn', 'access'],
  },
  'KB-M365-004': {
    keywords: ['teams', 'screen', 'share', 'sharing', 'black screen', 'give control', 'presenter'],
    categories: ['software', 'hardware'],
  },
  'KB-M365-005': {
    keywords: ['sharepoint', 'access denied', '403', 'forbidden', 'permission', 'document', 'open'],
    categories: ['access', 'security'],
  },
  'KB-M365-006': {
    keywords: ['sharepoint', 'library', 'inheritance', 'folder', 'group', 'lockdown', 'site permissions'],
    categories: ['access'],
  },
  'KB-M365-007': {
    keywords: ['sharepoint', 'external', 'guest', 'anyone', 'grayed out', 'greyed out', 'invitation'],
    categories: ['access', 'security'],
  },
  'KB-M365-008': {
    keywords: ['outlook', 'outbox', 'send', 'receive', 'work offline', 'operation failed', 'ndr', 'bounce'],
    categories: ['software', 'network'],
  },
  'KB-M365-009': {
    keywords: ['outlook', 'disconnected', 'sync', 'synchronization', 'autodiscover', 'ost', 'profile', 'vpn'],
    categories: ['network', 'vpn', 'software'],
  },
  'KB-M365-010': {
    keywords: ['outlook', 'shared mailbox', 'calendar', 'send as', 'send on behalf', 'free/busy', 'delegation'],
    categories: ['access', 'software'],
  },
  'KB-M365-011': {
    keywords: ['onedrive', 'processing changes', 'stuck', 'sync', 'synchronization', 'unlink', 'pending'],
    categories: ['software', 'cloud'],
  },
  'KB-M365-012': {
    keywords: ['onedrive', 'storage', 'quota', 'full', 'read-only', '0x8007016a', 'space'],
    categories: ['cloud', 'software'],
  },
  'KB-M365-013': {
    keywords: ['onedrive', 'share', 'link', 'manage access', 'might not exist', 'can edit', 'can view'],
    categories: ['access', 'cloud'],
  },
  'KB-M365-014': {
    keywords: ['onedrive', 'deleted', 'recycle bin', 'restore', 'version history', 'overwritten', 'missing'],
    categories: ['software', 'cloud'],
  },
  'KB-M365-015': {
    keywords: ['mfa', 'authenticator', 'entra', 'lockout', 'aadsts', 'verification', 'lost phone', 'push'],
    categories: ['security', 'access'],
  },
  'KB-M365-016': {
    keywords: ['outage', 'service health', 'interruption', '503', 'multiple users', 'multi-user', 'degradation', 'escalation'],
    categories: ['cloud', 'network'],
  },
};

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOP_WORDS.has(w))
  );
}

export function recommendKbArticles(
  db,
  { platform, category, title = '', description = '', requesterOnly = false }
) {
  const combinedText = `${title} ${description}`.trim().toLowerCase();
  const hasText = combinedText.length > 0;
  if (!platform && !hasText) {
    return [];
  }

  const requesterFilter = requesterOnly ? 'WHERE requester_visible = 1' : '';
  const rows = db
    .prepare(
      `SELECT
         id,
         article_code AS articleCode,
         platform,
         title,
         problem_description AS problemDescription,
         symptoms_json AS symptomsJson,
         support_level AS supportLevel,
         verification_status AS verificationStatus
       FROM kb_articles
       ${requesterFilter}
       ORDER BY article_code ASC`
    )
    .all();

  const inputTokens = tokenize(combinedText);
  const scored = [];

  for (const row of rows) {
    const rule = ARTICLE_MATCH_RULES[row.articleCode] || { keywords: [], categories: [] };
    let score = 0;
    let strongSignal = false;
    const matchReasons = [];

    if (platform && row.platform === platform) {
      score += 40;
      strongSignal = true;
      matchReasons.push(`Platform match: ${platform}`);
    }

    const matchedKeywords = rule.keywords.filter((kw) => combinedText.includes(kw));
    if (matchedKeywords.length > 0) {
      score += Math.min(matchedKeywords.length, 4) * 18;
      strongSignal = true;
      matchReasons.push(`Keyword match: ${matchedKeywords.slice(0, 4).join(', ')}`);
    }

    let symptomsText = '';
    try {
      const arr = JSON.parse(row.symptomsJson || '[]');
      if (Array.isArray(arr)) symptomsText = arr.join(' ');
    } catch {
      symptomsText = '';
    }

    const articleTokens = tokenize(`${row.title} ${symptomsText}`);
    const overlappingTerms = [...inputTokens].filter((token) => articleTokens.has(token));
    if (overlappingTerms.length > 0) {
      score += Math.min(overlappingTerms.length, 4) * 6;
      if (overlappingTerms.length >= 2) strongSignal = true;
      matchReasons.push(`Title/symptom overlap: ${overlappingTerms.slice(0, 4).join(', ')}`);
    }

    if (category && rule.categories.includes(category) && (strongSignal || score > 0)) {
      score += 10;
      matchReasons.push(`Category alignment: ${category}`);
    }

    if (strongSignal && score >= 18) {
      scored.push({
        id: row.id,
        articleCode: row.articleCode,
        platform: row.platform,
        title: row.title,
        problemDescription: row.problemDescription,
        supportLevel: row.supportLevel,
        verificationStatus: row.verificationStatus,
        score,
        matchReasons,
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.articleCode.localeCompare(b.articleCode);
  });

  return scored.slice(0, 5);
}
