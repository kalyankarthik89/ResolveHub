import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderOpen,
  Plus,
  RefreshCw,
  ShieldAlert,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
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
  formatDateTime,
  getOptionMeta,
  getSlaStatusInfo,
} from '../constants/incidentOptions';
import { useAuth } from '../context/AuthContext';
import { useAbortableQuery } from '../hooks/useAbortableQuery';
import { fetchDashboardSummary } from '../services/apiClient';
import './Pages.css';

const ROLE_DISPLAY = {
  admin: 'Administrator',
  agent: 'Support Agent',
  requester: 'Requester',
};

function KpiCard({ label, value, meta, icon: Icon, iconTone = '', to }) {
  const content = (
    <>
      <div className="kpi-card__top">
        <span className="kpi-card__label">{label}</span>
        <span className={`kpi-card__icon ${iconTone}`} aria-hidden="true">
          <Icon size={16} />
        </span>
      </div>
      <div className="kpi-card__value">{value}</div>
      {meta && <div className="kpi-card__meta">{meta}</div>}
    </>
  );

  if (to) {
    return (
      <Link to={to} className="kpi-card kpi-card--interactive">
        {content}
      </Link>
    );
  }

  return <article className="kpi-card">{content}</article>;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [range, setRange] = useState('all');

  const { data, isLoading, error, refetch } = useAbortableQuery(
    (signal) => fetchDashboardSummary({ range }, signal),
    [range, user?.id]
  );

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const metrics = data?.metrics;
  const priorityData = (data?.priorityDistribution || []).map((item) => ({
    ...item,
    label: getOptionMeta(PRIORITY_OPTIONS, item.priority).label,
  }));
  const categoryData = data?.categoryDistribution || [];
  const maxCategoryCount = Math.max(1, ...categoryData.map((c) => c.count));
  const trendsData = data?.trends || [];

  const isRequester = user?.role === 'requester';
  const isAgent = user?.role === 'agent';

  return (
    <div className="page-stack">
      <section className="summary-banner" aria-label="Operational Welcome Banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
            <StatusBadge variant="info">{ROLE_DISPLAY[user?.role] || user?.role}</StatusBadge>
            <span style={{ fontSize: '12px', color: 'var(--color-slate-300)' }}>
              {todayFormatted}
            </span>
          </div>
          <h2 className="summary-banner__title">Welcome back, {user?.fullName}</h2>
          <p className="summary-banner__desc">
            {isRequester
              ? 'Personal service desk overview showing only incidents submitted by your account.'
              : 'Live operational metrics computed directly from SQLite incident and SLA records.'}
            {metrics
              ? ` Dataset: ${metrics.demoRecordCount} demo seed + ${metrics.liveRecordCount} live user records (demonstration environment).`
              : ''}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/incidents?action=create" className="btn btn-secondary">
            <Plus size={15} aria-hidden="true" />
            New Incident
          </Link>
        </div>
      </section>

      <div className="incidents-toolbar">
        <DateRangeFilter value={range} onChange={setRange} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {!isRequester && (
            <Link to="/analytics" className="btn btn-secondary">
              Open Full Analytics
            </Link>
          )}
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
          Unable to load dashboard metrics: {error}
        </div>
      )}

      {isLoading ? (
        <div className="grid-4" aria-busy="true" aria-label="Loading dashboard metrics">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="kpi-card">
              <div className="skeleton-row" />
              <div className="skeleton-row" style={{ width: '50%', height: '26px' }} />
            </div>
          ))}
        </div>
      ) : metrics ? (
        <>
          {data.m365Support && (
            <section className="panel" aria-label="Microsoft 365 support lab">
              <div className="panel-body">
                <h3 className="panel-title">Microsoft 365 support lab</h3>
                <p>{data.m365Support.scope.simulatedM365Incidents} simulated scenarios · {data.m365Support.scope.localLiveM365Incidents} other local M365 incidents</p>
                <p>{data.m365Support.linkedRunbooks.totalLinks} linked runbooks · {data.m365Support.diagnostics.completedSteps} completed diagnostic steps · {data.m365Support.scope.escalatedIncidentsCount} escalated incidents</p>
              </div>
            </section>
          )}
          <section className="grid-4" aria-label="Key Performance Indicators">
            <KpiCard
              label={isRequester ? 'My Active Incidents' : 'Total Active Incidents'}
              value={metrics.totalActive}
              meta={`${metrics.unresolvedCount} unresolved · ${metrics.resolvedAndClosedCount} resolved/closed`}
              icon={Ticket}
              to="/incidents"
            />

            <KpiCard
              label="Open Queue"
              value={metrics.openCount}
              meta={`${metrics.inProgressCount} currently in progress`}
              icon={FolderOpen}
              iconTone="kpi-card__icon--warning"
              to="/incidents?status=open"
            />

            <KpiCard
              label="Critical Unresolved"
              value={metrics.criticalUnresolvedCount}
              meta={`${metrics.overdueUnresolvedCount} overdue · ${metrics.approachingSlaCount} due within 24h`}
              icon={ShieldAlert}
              iconTone={metrics.criticalUnresolvedCount > 0 ? 'kpi-card__icon--danger' : ''}
              to="/incidents?priority=critical"
            />

            {isAgent ? (
              <KpiCard
                label="My Active Assigned"
                value={metrics.myAssignedActiveCount ?? 0}
                meta={`${metrics.unassignedCount ?? 0} unassigned in queue`}
                icon={UserCheck}
                iconTone="kpi-card__icon--success"
                to="/incidents"
              />
            ) : (
              <KpiCard
                label="SLA Compliance Rate"
                value={
                  metrics.slaComplianceRate !== null ? `${metrics.slaComplianceRate}%` : 'N/A'
                }
                meta={
                  metrics.avgResolutionHours !== null
                    ? `Avg resolution: ${metrics.avgResolutionHours}h (${metrics.resolvedOnTimeCount} on time / ${metrics.resolvedLateCount} late)`
                    : 'No resolved incidents in range'
                }
                icon={CheckCircle2}
                iconTone="kpi-card__icon--success"
              />
            )}
          </section>

          <section className="grid-2" aria-label="Operational Charts">
            <article className="panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Incident Volume Trend</h3>
                  <p className="panel-subtitle">Created vs. resolved incidents over time (UTC)</p>
                </div>
              </div>
              <div className="panel-body">
                {trendsData.length === 0 ? (
                  <p className="panel-subtitle">No incident trend data in the selected range.</p>
                ) : (
                  <>
                    <p className="sr-only">
                      Incident volume trend across {trendsData.length} periods:{' '}
                      {trendsData
                        .map((d) => `${d.period}: ${d.created} created, ${d.resolved} resolved`)
                        .join('; ')}
                      .
                    </p>
                    <div className="chart-container" role="img" aria-label="Incident volume trend chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendsData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#475569' }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="created"
                            name="Created"
                            stroke="#1e3a6d"
                            fill="#dbeafe"
                            strokeWidth={2}
                          />
                          <Area
                            type="monotone"
                            dataKey="resolved"
                            name="Resolved"
                            stroke="#15803d"
                            fill="#dcfce7"
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            </article>

            <article className="panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Priority Distribution</h3>
                  <p className="panel-subtitle">
                    Active non-archived incidents by severity level
                  </p>
                </div>
                {!isRequester && (
                  <span className="panel-subtitle">
                    SLA Compliance:{' '}
                    <strong>
                      {metrics.slaComplianceRate !== null ? `${metrics.slaComplianceRate}%` : 'N/A'}
                    </strong>
                  </span>
                )}
              </div>
              <div className="panel-body">
                {metrics.totalActive === 0 ? (
                  <p className="panel-subtitle">No incidents in the selected range.</p>
                ) : (
                  <>
                    <p className="sr-only">
                      Priority distribution:{' '}
                      {priorityData.map((p) => `${p.label}: ${p.count}`).join(', ')}.
                    </p>
                    <div className="chart-container" role="img" aria-label="Priority distribution chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={priorityData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                          <Tooltip />
                          <Bar dataKey="count" name="Incidents" fill="#1e3a6d" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            </article>
          </section>

          <section className="grid-2" aria-label="Attention Queue and Category Breakdown">
            <article className="panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Critical &amp; Overdue Queue</h3>
                  <p className="panel-subtitle">
                    Unresolved critical or SLA-breached tickets requiring attention
                  </p>
                </div>
                <AlertTriangle size={17} color="#b45309" aria-hidden="true" />
              </div>
              <div className="panel-body">
                {data.attentionQueue?.length === 0 ? (
                  <p className="panel-subtitle">
                    No unresolved critical or overdue incidents in this scope.
                  </p>
                ) : (
                  <div className="queue-list">
                    {data.attentionQueue.map((item) => {
                      const sla = getSlaStatusInfo(item);
                      const statusMeta = getOptionMeta(STATUS_OPTIONS, item.status);
                      return (
                        <div key={item.id} className="queue-item">
                          <div className="queue-item__main">
                            <Link
                              to={`/incidents?incidentId=${item.id}`}
                              className="queue-item__title"
                            >
                              {item.ticketNumber} · {item.title}
                            </Link>
                            <div className="queue-item__sub">
                              Assignee: {item.assigneeName || 'Unassigned'}
                            </div>
                          </div>
                          <div className="queue-item__badges">
                            <StatusBadge variant={statusMeta.variant}>{statusMeta.label}</StatusBadge>
                            <StatusBadge variant={sla.variant}>{sla.label}</StatusBadge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>

            <article className="panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Category Breakdown</h3>
                  <p className="panel-subtitle">Click any category to view filtered incidents</p>
                </div>
              </div>
              <div className="panel-body">
                {categoryData.length === 0 ? (
                  <p className="panel-subtitle">No categorized incidents found.</p>
                ) : (
                  <div className="category-bars">
                    {categoryData.map((cat) => {
                      const meta = getOptionMeta(CATEGORY_OPTIONS, cat.category);
                      const pct = Math.round((cat.count / maxCategoryCount) * 100);
                      return (
                        <Link
                          key={cat.category}
                          to={`/incidents?category=${cat.category}`}
                          className="category-bar-row"
                        >
                          <div className="category-bar-row__head">
                            <span>{meta.label}</span>
                            <span>{cat.count}</span>
                          </div>
                          <div className="category-bar-track">
                            <div className="category-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>
          </section>

          <section className="panel" aria-labelledby="recent-activity-heading">
            <div className="panel-header">
              <div>
                <h3 id="recent-activity-heading" className="panel-title">
                  Recent Incident Activity
                </h3>
                <p className="panel-subtitle">Latest audit trail events in SQLite</p>
              </div>
              <Clock size={16} color="#475569" aria-hidden="true" />
            </div>
            <div className="panel-body">
              {data.recentActivity?.length === 0 ? (
                <p className="panel-subtitle">No recent incident activity recorded.</p>
              ) : (
                <div className="queue-list">
                  {data.recentActivity.map((event) => (
                    <div key={event.id} className="queue-item">
                      <div className="queue-item__main">
                        <Link
                          to={`/incidents?incidentId=${event.incidentId}`}
                          className="queue-item__title"
                        >
                          {event.ticketNumber} · {event.incidentTitle}
                        </Link>
                        <div className="queue-item__sub">
                          {event.actorName} · {event.action.replace('_', ' ')}
                          {event.newValue ? ` (${event.newValue})` : ''}
                        </div>
                      </div>
                      <span className="panel-subtitle">{formatDateTime(event.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
