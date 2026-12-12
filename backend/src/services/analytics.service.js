import {
  queryAttentionQueue,
  queryCategoryDistribution,
  queryIncidentTrends,
  queryPriorityDistribution,
  queryRecentActivity,
  querySlaByPriority,
  queryStatusDistribution,
  querySummaryMetrics,
  queryTeamWorkload,
} from '../repositories/analytics.repository.js';
import { queryM365SupportAnalytics } from '../repositories/m365Analytics.repository.js';
import { validateAnalyticsQuery } from '../validators/analytics.validator.js';

function getUtcTimestamps(referenceDate = new Date()) {
  const nowIso = referenceDate.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const approachingCutoffIso = new Date(referenceDate.getTime() + 24 * 3600 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z');
  return { nowIso, approachingCutoffIso };
}

export function getDashboardSummary(db, actor, rawQuery) {
  const window = validateAnalyticsQuery(rawQuery, { defaultRange: 'all' });
  const { nowIso, approachingCutoffIso } = getUtcTimestamps();

  const isRequester = actor.role === 'requester';
  const requesterId = isRequester ? actor.id : undefined;
  const assigneeFocusId = actor.role === 'agent' ? actor.id : undefined;

  const metrics = querySummaryMetrics(db, {
    requesterId,
    assigneeFocusId,
    startAt: window.startAt,
    endAt: window.endAt,
    nowIso,
    approachingCutoffIso,
  });

  const priorityDistribution = queryPriorityDistribution(db, {
    requesterId,
    startAt: window.startAt,
    endAt: window.endAt,
  });

  const categoryDistribution = queryCategoryDistribution(db, {
    requesterId,
    startAt: window.startAt,
    endAt: window.endAt,
  });

  const trends = queryIncidentTrends(db, {
    requesterId,
    startAt: window.startAt,
    endAt: window.endAt,
    granularity: window.granularity,
  });

  const attentionQueue = queryAttentionQueue(db, {
    requesterId,
    startAt: window.startAt,
    endAt: window.endAt,
    nowIso,
  });

  const recentActivity = queryRecentActivity(db, {
    requesterId,
  });

  const m365Support = isRequester
    ? null
    : queryM365SupportAnalytics(db, {
        startAt: window.startAt,
        endAt: window.endAt,
        nowIso,
      });

  return {
    scope: actor.role === 'admin' ? 'system' : actor.role === 'agent' ? 'operational' : 'personal',
    range: window.range,
    generatedAt: nowIso,
    metrics,
    priorityDistribution,
    categoryDistribution,
    trends,
    attentionQueue,
    recentActivity,
    m365Support,
  };
}

export function getAnalyticsTrends(db, rawQuery) {
  const window = validateAnalyticsQuery(rawQuery, { defaultRange: '30d' });
  const series = queryIncidentTrends(db, {
    startAt: window.startAt,
    endAt: window.endAt,
    granularity: window.granularity,
  });

  return {
    range: window.range,
    granularity: window.granularity,
    series,
  };
}

export function getAnalyticsDistribution(db, rawQuery) {
  const window = validateAnalyticsQuery(rawQuery, { defaultRange: '30d' });

  return {
    range: window.range,
    byPriority: queryPriorityDistribution(db, {
      startAt: window.startAt,
      endAt: window.endAt,
    }),
    byCategory: queryCategoryDistribution(db, {
      startAt: window.startAt,
      endAt: window.endAt,
    }),
    byStatus: queryStatusDistribution(db, {
      startAt: window.startAt,
      endAt: window.endAt,
    }),
  };
}

export function getAnalyticsSla(db, rawQuery) {
  const window = validateAnalyticsQuery(rawQuery, { defaultRange: '30d' });
  const { nowIso, approachingCutoffIso } = getUtcTimestamps();

  const summary = querySummaryMetrics(db, {
    startAt: window.startAt,
    endAt: window.endAt,
    nowIso,
    approachingCutoffIso,
  });

  const byPriority = querySlaByPriority(db, {
    startAt: window.startAt,
    endAt: window.endAt,
    nowIso,
  });

  return {
    range: window.range,
    summary: {
      onTimeCount: summary.resolvedOnTimeCount,
      lateCount: summary.resolvedLateCount,
      overdueUnresolvedCount: summary.overdueUnresolvedCount,
      approachingSlaCount: summary.approachingSlaCount,
      slaComplianceRate: summary.slaComplianceRate,
      avgResolutionHours: summary.avgResolutionHours,
    },
    byPriority,
  };
}

export function getAnalyticsTeamWorkload(db, rawQuery) {
  const window = validateAnalyticsQuery(rawQuery, { defaultRange: '30d' });
  const { nowIso } = getUtcTimestamps();

  const workload = queryTeamWorkload(db, {
    startAt: window.startAt,
    endAt: window.endAt,
    nowIso,
  });

  return {
    range: window.range,
    ...workload,
  };
}
