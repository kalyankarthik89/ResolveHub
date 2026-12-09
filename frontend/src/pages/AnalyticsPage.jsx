import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DateRangeFilter } from '../components/analytics/DateRangeFilter';
import { StatusBadge } from '../components/ui/StatusBadge';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  getOptionMeta,
} from '../constants/incidentOptions';
import { useAbortableQuery } from '../hooks/useAbortableQuery';
import {
  fetchAnalyticsDistribution,
  fetchAnalyticsSla,
  fetchAnalyticsTeamWorkload,
  fetchAnalyticsTrends,
} from '../services/apiClient';
import './Pages.css';

const STATUS_COLORS = ['#1d4ed8', '#d97706', '#15803d', '#64748b'];

export function AnalyticsPage() {
  const [range, setRange] = useState('30d');

  const { data, isLoading, error, refetch } = useAbortableQuery(
    async (signal) => {
      const [trendsRes, distRes, slaRes, workloadRes] = await Promise.all([
        fetchAnalyticsTrends({ range }, signal),
        fetchAnalyticsDistribution({ range }, signal),
        fetchAnalyticsSla({ range }, signal),
        fetchAnalyticsTeamWorkload({ range }, signal),
      ]);
      return {
        trends: trendsRes.data,
        distribution: distRes.data,
        sla: slaRes.data,
        workload: workloadRes.data,
      };
    },
    [range]
  );

  const trendSeries = data?.trends?.series || [];
  const priorityDist = (data?.distribution?.byPriority || []).map((item) => ({
    ...item,
    label: getOptionMeta(PRIORITY_OPTIONS, item.priority).label,
  }));
  const categoryDist = (data?.distribution?.byCategory || []).map((item) => ({
    ...item,
    label: getOptionMeta(CATEGORY_OPTIONS, item.category).label,
  }));
  const statusDist = (data?.distribution?.byStatus || []).map((item) => ({
    ...item,
    label: getOptionMeta(STATUS_OPTIONS, item.status).label,
  }));
  const slaSummary = data?.sla?.summary;
  const slaByPriority = (data?.sla?.byPriority || []).map((item) => ({
    ...item,
    label: getOptionMeta(PRIORITY_OPTIONS, item.priority).label,
  }));
  const workloadAgents = data?.workload?.agents || [];

  return (
    <div className="page-stack">
      <div className="incidents-toolbar">
        <DateRangeFilter value={range} onChange={setRange} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="panel-subtitle">
            Granularity: <strong>{data?.trends?.granularity || 'day'}</strong>
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={refetch}
            disabled={isLoading}
          >
            <RefreshCw size={14} aria-hidden="true" />
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-callout" role="alert">
          Unable to load analytics: {error}
        </div>
      )}

      {isLoading ? (
        <div className="page-stack" aria-busy="true" aria-label="Loading analytics">
          <div className="grid-4">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="kpi-card">
                <div className="skeleton-row" />
                <div className="skeleton-row" style={{ width: '50%', height: '24px' }} />
              </div>
            ))}
          </div>
        </div>
      ) : data ? (
        <>
          {/* Section C Summary Metrics */}
          <section className="grid-4" aria-label="SLA Performance Summary">
            <article className="kpi-card">
              <span className="kpi-card__label">SLA Compliance Rate</span>
              <div className="kpi-card__value">
                {slaSummary?.slaComplianceRate !== null && slaSummary?.slaComplianceRate !== undefined
                  ? `${slaSummary.slaComplianceRate}%`
                  : 'N/A'}
              </div>
              <div className="kpi-card__meta">
                {slaSummary?.onTimeCount ?? 0} on time · {slaSummary?.lateCount ?? 0} resolved late
              </div>
            </article>

            <article className="kpi-card">
              <span className="kpi-card__label">Avg Resolution Time</span>
              <div className="kpi-card__value">
                {slaSummary?.avgResolutionHours !== null &&
                slaSummary?.avgResolutionHours !== undefined
                  ? `${slaSummary.avgResolutionHours}h`
                  : 'N/A'}
              </div>
              <div className="kpi-card__meta">Computed on resolved/closed tickets only</div>
            </article>

            <article className="kpi-card">
              <span className="kpi-card__label">Overdue Unresolved</span>
              <div className="kpi-card__value">{slaSummary?.overdueUnresolvedCount ?? 0}</div>
              <div className="kpi-card__meta">
                {slaSummary?.approachingSlaCount ?? 0} approaching deadline (next 24h)
              </div>
            </article>

            <article className="kpi-card">
              <span className="kpi-card__label">Unassigned Backlog</span>
              <div className="kpi-card__value">{data.workload?.unassignedActiveCount ?? 0}</div>
              <div className="kpi-card__meta">
                {data.workload?.unassignedCriticalCount ?? 0} critical unassigned
              </div>
            </article>
          </section>

          {/* Section A: Incident Trends */}
          <section className="panel" aria-labelledby="trends-heading">
            <div className="panel-header">
              <div>
                <h2 id="trends-heading" className="panel-title">
                  Incident Trends (Created vs. Resolved)
                </h2>
                <p className="panel-subtitle">
                  UTC {data.trends?.granularity === 'week' ? 'weekly' : 'daily'} aggregation
                  excluding archived incidents
                </p>
              </div>
            </div>
            <div className="panel-body">
              {trendSeries.length === 0 ? (
                <p className="panel-subtitle">No incidents recorded in this date range.</p>
              ) : (
                <>
                  <p className="sr-only">
                    Incident trends across {trendSeries.length} periods:{' '}
                    {trendSeries
                      .map((d) => `${d.period}: ${d.created} created, ${d.resolved} resolved`)
                      .join('; ')}
                    .
                  </p>
                  <div
                    className="chart-container chart-container--tall"
                    role="img"
                    aria-label="Incident created versus resolved bar chart"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trendSeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#475569' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="created" name="Created" fill="#1e3a6d" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="resolved" name="Resolved" fill="#15803d" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Section B: Incident Distribution */}
          <section className="grid-3" aria-label="Incident Distribution">
            <article className="panel">
              <div className="panel-header">
                <h3 className="panel-title">By Priority</h3>
              </div>
              <div className="panel-body">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={priorityDist} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Incidents" fill="#264b8c" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </article>

            <article className="panel">
              <div className="panel-header">
                <h3 className="panel-title">By Category</h3>
              </div>
              <div className="panel-body">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryDist} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Incidents" fill="#0f203c" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </article>

            <article className="panel">
              <div className="panel-header">
                <h3 className="panel-title">By Status</h3>
              </div>
              <div className="panel-body">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusDist}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="46%"
                        innerRadius={48}
                        outerRadius={76}
                        paddingAngle={2}
                      >
                        {statusDist.map((entry, idx) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[idx % STATUS_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </article>
          </section>

          {/* Section C & D: SLA by Priority & Team Workload */}
          <section className="grid-2" aria-label="SLA and Team Workload">
            <article className="panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">SLA Performance by Priority</h3>
                  <p className="panel-subtitle">On-time vs. late resolution counts</p>
                </div>
              </div>
              <div className="panel-body page-stack">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={slaByPriority} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="onTimeCount" name="On Time" fill="#15803d" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="lateCount" name="Late" fill="#b45309" radius={[4, 4, 0, 0]} />
                      <Bar
                        dataKey="overdueUnresolvedCount"
                        name="Overdue Open"
                        fill="#b91c1c"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="table-scroll">
                  <table className="incidents-table">
                    <thead>
                      <tr>
                        <th>Priority</th>
                        <th>Total</th>
                        <th>Compliance</th>
                        <th>Avg MTTR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slaByPriority.map((row) => (
                        <tr key={row.priority}>
                          <td>
                            <strong>{row.label}</strong>
                          </td>
                          <td>{row.total}</td>
                          <td>
                            {row.complianceRate !== null ? `${row.complianceRate}%` : 'N/A'}
                          </td>
                          <td>
                            {row.avgResolutionHours !== null
                              ? `${row.avgResolutionHours}h`
                              : 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </article>

            <article className="panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Support Team Workload</h3>
                  <p className="panel-subtitle">
                    Active vs. resolved incidents per support engineer
                  </p>
                </div>
                <StatusBadge variant={data.workload?.unassignedActiveCount > 0 ? 'warning' : 'success'}>
                  {data.workload?.unassignedActiveCount ?? 0} Unassigned
                </StatusBadge>
              </div>
              <div className="panel-body page-stack">
                {workloadAgents.length === 0 ? (
                  <p className="panel-subtitle">No active support personnel found.</p>
                ) : (
                  <>
                    <div className="chart-container">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={workloadAgents}
                          margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="fullName" tick={{ fontSize: 11, fill: '#475569' }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                          <Tooltip />
                          <Legend />
                          <Bar
                            dataKey="activeAssignedCount"
                            name="Active"
                            stackId="a"
                            fill="#1e3a6d"
                          />
                          <Bar
                            dataKey="resolvedAssignedCount"
                            name="Resolved/Closed"
                            stackId="a"
                            fill="#64748b"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="table-scroll">
                      <table className="incidents-table">
                        <thead>
                          <tr>
                            <th>Engineer</th>
                            <th>Active</th>
                            <th>Overdue</th>
                            <th>Resolved</th>
                          </tr>
                        </thead>
                        <tbody>
                          {workloadAgents.map((agent) => (
                            <tr key={agent.userId}>
                              <td>
                                <strong>{agent.fullName}</strong>
                                <div style={{ fontSize: '11.5px', color: 'var(--color-slate-500)' }}>
                                  {agent.department || agent.role}
                                </div>
                              </td>
                              <td>{agent.activeAssignedCount}</td>
                              <td>{agent.overdueAssignedCount}</td>
                              <td>{agent.resolvedAssignedCount}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </article>
          </section>
        </>
      ) : null}
    </div>
  );
}
