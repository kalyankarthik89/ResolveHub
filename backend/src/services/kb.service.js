import { forbidden, notFound } from '../errors/AppError.js';
import {
  findKbArticleByCode,
  findKbArticleById,
  getKbFacets,
  listKbArticles,
} from '../repositories/kb.repository.js';
import {
  parseKbArticleIdentifier,
  validateListKbArticlesQuery,
} from '../validators/kb.validator.js';

function sanitizeArticleForRole(article, role) {
  if (!article) return null;
  if (role !== 'requester') {
    return article;
  }

  const {
    internalProcedures: _internalProcedures,
    internalEscalationNote: _internalEscalationNote,
    requesterVisible: _requesterVisible,
    ...publicFields
  } = article;

  return publicFields;
}

export function getKbArticlesList(db, actor, rawQuery) {
  const filters = validateListKbArticlesQuery(rawQuery);
  const isRequester = actor.role === 'requester';

  const { items, total } = listKbArticles(db, {
    ...filters,
    requesterOnly: isRequester,
    includeInternalSearch: !isRequester,
  });

  const facets = getKbFacets(db, { requesterOnly: isRequester });
  const totalPages = Math.max(1, Math.ceil(total / filters.limit));

  return {
    data: items.map((article) => sanitizeArticleForRole(article, actor.role)),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
    },
    facets,
  };
}

export function getKbArticleDetail(db, actor, rawIdentifier) {
  const parsed = parseKbArticleIdentifier(rawIdentifier);
  const article =
    parsed.type === 'id'
      ? findKbArticleById(db, parsed.value)
      : findKbArticleByCode(db, parsed.value);

  if (!article) {
    throw notFound(`Knowledge base article "${rawIdentifier}" was not found.`);
  }

  if (actor.role === 'requester' && !article.requesterVisible) {
    throw forbidden('You do not have permission to view this internal knowledge base runbook.');
  }

  return sanitizeArticleForRole(article, actor.role);
}
