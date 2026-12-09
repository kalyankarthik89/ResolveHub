import {
  getAnalyticsDistribution,
  getAnalyticsSla,
  getAnalyticsTeamWorkload,
  getAnalyticsTrends,
  getDashboardSummary,
} from '../services/analytics.service.js';

export function dashboardSummaryHandler(req, res) {
  const data = getDashboardSummary(req.db, req.user, req.query);
  res.status(200).json({ data });
}

export function analyticsTrendsHandler(req, res) {
  const data = getAnalyticsTrends(req.db, req.query);
  res.status(200).json({ data });
}

export function analyticsDistributionHandler(req, res) {
  const data = getAnalyticsDistribution(req.db, req.query);
  res.status(200).json({ data });
}

export function analyticsSlaHandler(req, res) {
  const data = getAnalyticsSla(req.db, req.query);
  res.status(200).json({ data });
}

export function analyticsTeamWorkloadHandler(req, res) {
  const data = getAnalyticsTeamWorkload(req.db, req.query);
  res.status(200).json({ data });
}
