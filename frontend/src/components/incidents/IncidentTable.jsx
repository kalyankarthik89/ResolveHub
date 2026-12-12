import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Edit3, Eye, Inbox, Trash2 } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  formatDateTime,
  getOptionMeta,
  getSlaStatusInfo,
} from '../../constants/incidentOptions';
import { StatusBadge } from '../ui/StatusBadge';

function SortIcon({ active, order }) {
  if (!active) return null;
  return order === 'asc' ? (
    <ArrowUp size={12} aria-hidden="true" />
  ) : (
    <ArrowDown size={12} aria-hidden="true" />
  );
}

export function IncidentTable({
  incidents,
  pagination,
  isLoading,
  sortBy,
  sortOrder,
  onSortColumn,
  onPageChange,
  onLimitChange,
  onSelectIncident,
  onEditIncident,
  onArchiveIncident,
  onResetFilters,
  canEditIncident = () => true,
  canArchiveIncident = false,
}) {
  if (isLoading) {
    return (
      <div className="panel-body" aria-busy="true" aria-label="Loading incidents">
        <div className="page-stack">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="skeleton-row" />
          ))}
        </div>
      </div>
    );
  }

  if (incidents.length === 0) {
    return (
      <div className="empty-stage">
        <div className="empty-stage__icon" aria-hidden="true">
          <Inbox size={22} />
        </div>
        <h3 className="empty-stage__title">No matching incidents found</h3>
        <p className="empty-stage__desc">
          No incidents matched your current search or filter criteria. Adjust your filters or
          create a new incident ticket.
        </p>
        <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
          Clear Filters
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="table-scroll">
        <table className="incidents-table incidents-table--responsive">
          <thead>
            <tr>
              <th>
                <button
                  type="button"
                  className="sort-header-btn"
                  onClick={() => onSortColumn('ticketNumber')}
                >
                  Reference
                  <SortIcon active={sortBy === 'ticketNumber'} order={sortOrder} />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  className="sort-header-btn"
                  onClick={() => onSortColumn('title')}
                >
                  Subject
                  <SortIcon active={sortBy === 'title'} order={sortOrder} />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  className="sort-header-btn"
                  onClick={() => onSortColumn('priority')}
                >
                  Priority
                  <SortIcon active={sortBy === 'priority'} order={sortOrder} />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  className="sort-header-btn"
                  onClick={() => onSortColumn('status')}
                >
                  Status
                  <SortIcon active={sortBy === 'status'} order={sortOrder} />
                </button>
              </th>
              <th>Category</th>
              <th>Assignee</th>
              <th>
                <button
                  type="button"
                  className="sort-header-btn"
                  onClick={() => onSortColumn('createdAt')}
                >
                  SLA / Created
                  <SortIcon active={sortBy === 'createdAt'} order={sortOrder} />
                </button>
              </th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => {
              const priorityMeta = getOptionMeta(PRIORITY_OPTIONS, incident.priority);
              const statusMeta = getOptionMeta(STATUS_OPTIONS, incident.status);
              const categoryMeta = getOptionMeta(CATEGORY_OPTIONS, incident.category);
              const slaMeta = getSlaStatusInfo(incident);

              return (
                <tr key={incident.id}>
                  <td data-label="Reference" className="col-nowrap">
                    <button
                      type="button"
                      className="ticket-link-btn"
                      onClick={() => onSelectIncident(incident.id)}
                    >
                      {incident.ticketNumber}
                    </button>
                  </td>
                  <td data-label="Subject" className="subject-cell">
                    <button
                      type="button"
                      className="ticket-link-btn subject-cell__title"
                      onClick={() => onSelectIncident(incident.id)}
                    >
                      {incident.title}
                    </button>
                    <span className="subject-cell__meta">
                      <span
                        className={`origin-tag ${
                          incident.isSimulated
                            ? 'origin-tag--simulated'
                            : incident.isDemo
                            ? 'origin-tag--demo'
                            : 'origin-tag--live'
                        }`}
                      >
                        {incident.isSimulated
                          ? 'Simulated Scenario'
                          : incident.isDemo
                          ? 'Demo Seed'
                          : 'Local Record'}
                      </span>
                      {incident.m365Platform && (
                        <StatusBadge variant="info">{incident.m365Platform}</StatusBadge>
                      )}
                      <span>Requester: {incident.requesterName}</span>
                    </span>
                  </td>
                  <td data-label="Priority" className="col-nowrap">
                    <StatusBadge variant={priorityMeta.variant}>{priorityMeta.label}</StatusBadge>
                  </td>
                  <td data-label="Status" className="col-nowrap">
                    <StatusBadge variant={statusMeta.variant} showDot>
                      {statusMeta.label}
                    </StatusBadge>
                  </td>
                  <td data-label="Category" className="col-nowrap">
                    {categoryMeta.label}
                  </td>
                  <td data-label="Assignee" className="col-nowrap">
                    {incident.assigneeName || 'Unassigned'}
                  </td>
                  <td data-label="SLA / Created" className="col-nowrap">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
                      <StatusBadge variant={slaMeta.variant}>{slaMeta.label}</StatusBadge>
                      <span style={{ fontSize: '11.5px', color: 'var(--color-slate-500)' }}>
                        {formatDateTime(incident.createdAt)}
                      </span>
                    </div>
                  </td>
                  <td data-label="Actions" className="col-nowrap">
                    <div className="row-actions">
                      {canEditIncident(incident) ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEditIncident(incident)}
                          aria-label={`Edit ${incident.ticketNumber}`}
                        >
                          <Edit3 size={13} aria-hidden="true" />
                          Edit
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onSelectIncident(incident.id)}
                          aria-label={`View ${incident.ticketNumber}`}
                        >
                          <Eye size={13} aria-hidden="true" />
                          View
                        </button>
                      )}
                      {canArchiveIncident && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onArchiveIncident(incident)}
                          aria-label={`Archive ${incident.ticketNumber}`}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Archive
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="pagination-bar">
        <div>
          Showing page <strong>{pagination.page}</strong> of{' '}
          <strong>{pagination.totalPages}</strong> ({pagination.total} total incidents)
        </div>

        <div className="pagination-bar__controls">
          <label htmlFor="page-size-select" className="filter-field__label">
            Per page
          </label>
          <select
            id="page-size-select"
            className="form-control"
            style={{ width: 'auto' }}
            value={pagination.limit}
            onChange={(event) => onLimitChange(Number(event.target.value))}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onPageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
          >
            <ChevronLeft size={14} aria-hidden="true" />
            Previous
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onPageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages}
          >
            Next
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}
