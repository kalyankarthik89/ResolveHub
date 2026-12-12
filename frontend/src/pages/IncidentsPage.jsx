import { useCallback, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmArchiveDialog } from '../components/incidents/ConfirmArchiveDialog';
import { IncidentDetailDrawer } from '../components/incidents/IncidentDetailDrawer';
import { IncidentFilters } from '../components/incidents/IncidentFilters';
import { IncidentFormModal } from '../components/incidents/IncidentFormModal';
import { IncidentTable } from '../components/incidents/IncidentTable';
import '../components/incidents/Incidents.css';
import { useAuth } from '../context/AuthContext';
import {
  addIncidentComment,
  archiveIncident,
  createIncident,
  fetchIncidentById,
  fetchIncidents,
  fetchUsers,
  updateIncident,
} from '../services/apiClient';
import './Pages.css';

function buildInitialFilters(searchParams) {
  return {
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    category: searchParams.get('category') || '',
    sortBy: searchParams.get('sortBy') || 'createdAt',
    sortOrder: searchParams.get('sortOrder') || 'desc',
    page: 1,
    limit: 10,
  };
}

export function IncidentsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = user?.role === 'admin';
  const isAgent = user?.role === 'agent';
  const canViewDirectory = isAdmin || isAgent;

  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [users, setUsers] = useState([]);

  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
  const [filters, setFilters] = useState(() => buildInitialFilters(searchParams));
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [notification, setNotification] = useState(null);

  const [formModal, setFormModal] = useState({ open: false, mode: 'create', incident: null });
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [formServerError, setFormServerError] = useState('');

  const [drawerState, setDrawerState] = useState({ open: false, incident: null, loading: false });
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [isArchiving, setIsArchiving] = useState(false);

  const canEditIncident = useCallback(
    (inc) => {
      if (!inc || !user) return false;
      if (isAdmin) return true;
      if (isAgent) {
        return inc.assigneeId === user.id || inc.assigneeId === null;
      }
      return false;
    },
    [user, isAdmin, isAgent]
  );

  // Sync URL action=create or incidentId=... deep links from Dashboard
  useEffect(() => {
    const action = searchParams.get('action');
    const incidentIdParam = searchParams.get('incidentId');

    if (action === 'create') {
      setFormServerError('');
      setFormModal({ open: true, mode: 'create', incident: null });
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    } else if (incidentIdParam) {
      const parsedId = Number(incidentIdParam);
      if (Number.isInteger(parsedId) && parsedId > 0) {
        openIncidentDrawer(parsedId);
      }
      const next = new URLSearchParams(searchParams);
      next.delete('incidentId');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Debounce search input -> filters.search
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if (prev.search === searchInput.trim()) return prev;
        return { ...prev, search: searchInput.trim(), page: 1 };
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load assignable support directory for admin/agent roles only
  useEffect(() => {
    if (!canViewDirectory) {
      setUsers([]);
      return undefined;
    }

    const controller = new AbortController();
    fetchUsers({ assignable: true }, controller.signal)
      .then((res) => setUsers(res.data || []))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setUsers([]);
        }
      });
    return () => controller.abort();
  }, [canViewDirectory]);

  const loadIncidents = useCallback(
    async (signal) => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const response = await fetchIncidents(filters, signal);
        setIncidents(response.data || []);
        setPagination(response.pagination);
      } catch (error) {
        if (error.name === 'AbortError') return;
        setLoadError(error.message || 'Unable to load incidents from the backend.');
      } finally {
        setIsLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadIncidents(controller.signal);
    return () => controller.abort();
  }, [loadIncidents]);

  function showToast(type, message) {
    setNotification({ type, message });
  }

  function handleFilterChange(field, value) {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      page: 1,
    }));
  }

  function handleSortColumn(column) {
    setFilters((prev) => {
      if (prev.sortBy === column) {
        return { ...prev, sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc', page: 1 };
      }
      return { ...prev, sortBy: column, sortOrder: 'asc', page: 1 };
    });
  }

  function handleToggleSortOrder() {
    setFilters((prev) => ({
      ...prev,
      sortOrder: prev.sortOrder === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  }

  function handleResetFilters() {
    setSearchInput('');
    setFilters({
      search: '',
      status: '',
      priority: '',
      category: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 10,
    });
    setSearchParams({}, { replace: true });
  }

  async function openIncidentDrawer(id) {
    setDrawerState({ open: true, incident: null, loading: true });
    try {
      const res = await fetchIncidentById(id);
      setDrawerState({ open: true, incident: res.data, loading: false });
    } catch (error) {
      setDrawerState({ open: false, incident: null, loading: false });
      showToast('error', error.message || 'Failed to load incident details.');
    }
  }

  function openCreateModal() {
    setFormServerError('');
    setFormModal({ open: true, mode: 'create', incident: null });
  }

  function openEditModal(incident) {
    setFormServerError('');
    setFormModal({ open: true, mode: 'edit', incident });
  }

  async function handleFormSubmit(payload) {
    setIsSubmittingForm(true);
    setFormServerError('');

    try {
      if (formModal.mode === 'create') {
        const res = await createIncident(payload);
        showToast('success', `Incident ${res.data.ticketNumber} created.`);
      } else {
        const res = await updateIncident(formModal.incident.id, payload);
        showToast('success', `Incident ${res.data.ticketNumber} updated.`);
        if (drawerState.open && drawerState.incident?.id === res.data.id) {
          setDrawerState((prev) => ({ ...prev, incident: res.data }));
        }
      }

      setFormModal({ open: false, mode: 'create', incident: null });
      await loadIncidents();
    } catch (error) {
      setFormServerError(error.message || 'Failed to save incident.');
    } finally {
      setIsSubmittingForm(false);
    }
  }

  async function refreshDrawerIncident(incidentId) {
    try {
      const res = await fetchIncidentById(incidentId);
      setDrawerState((prev) =>
        prev.open && prev.incident?.id === incidentId ? { ...prev, incident: res.data } : prev
      );
      await loadIncidents();
    } catch {
      // Non-fatal background refresh
    }
  }

  async function handleAddComment(incidentId, payload) {
    setIsSubmittingComment(true);
    try {
      await addIncidentComment(incidentId, payload);
      const refreshed = await fetchIncidentById(incidentId);
      setDrawerState((prev) => ({ ...prev, incident: refreshed.data }));
      showToast('success', 'Comment added to incident.');
      await loadIncidents();
      return true;
    } catch (error) {
      showToast('error', error.message || 'Failed to post comment.');
      return false;
    } finally {
      setIsSubmittingComment(false);
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) return;
    setIsArchiving(true);
    try {
      const res = await archiveIncident(archiveTarget.id);
      showToast('success', `Incident ${res.data.ticketNumber} archived.`);
      if (drawerState.open && drawerState.incident?.id === archiveTarget.id) {
        setDrawerState({ open: false, incident: null, loading: false });
      }
      setArchiveTarget(null);
      await loadIncidents();
    } catch (error) {
      showToast('error', error.message || 'Failed to archive incident.');
    } finally {
      setIsArchiving(false);
    }
  }

  const roleBannerText = isAdmin
    ? 'Administrator access: full incident CRUD, assignment, internal notes, and archiving.'
    : isAgent
    ? 'Support Agent access: view active queue, claim unassigned tickets, and manage tickets assigned to you.'
    : 'Requester access: create incidents and track updates on your own submitted tickets.';

  return (
    <div className="page-stack">
      <div className="incidents-toolbar">
        <div className="incidents-toolbar__meta">
          <div className="prototype-note">
            {roleBannerText} Microsoft 365 practice tickets carry the <strong>Simulated Scenario</strong> label.
          </div>
        </div>

        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} aria-hidden="true" />
          New Incident
        </button>
      </div>

      {notification && (
        <div
          className={`toast-banner ${
            notification.type === 'error' ? 'toast-banner--error' : 'toast-banner--success'
          }`}
          role={notification.type === 'error' ? 'alert' : 'status'}
        >
          <span>{notification.message}</span>
          <button
            type="button"
            className="toast-banner__close"
            onClick={() => setNotification(null)}
            aria-label="Dismiss notification"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {loadError && (
        <div className="error-callout" role="alert">
          {loadError}
        </div>
      )}

      <section className="panel" aria-labelledby="incident-queue-heading">
        <div className="panel-header">
          <div>
            <h2 id="incident-queue-heading" className="panel-title">
              {user?.role === 'requester' ? 'My Incident Requests' : 'Service Desk Incident Queue'}
            </h2>
            <p className="panel-subtitle">
              Live SQLite records scoped to your authenticated session
            </p>
          </div>
        </div>

        <IncidentFilters
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          filters={filters}
          onFilterChange={handleFilterChange}
          onToggleSortOrder={handleToggleSortOrder}
          onResetFilters={handleResetFilters}
        />

        <IncidentTable
          incidents={incidents}
          pagination={pagination}
          isLoading={isLoading}
          sortBy={filters.sortBy}
          sortOrder={filters.sortOrder}
          onSortColumn={handleSortColumn}
          onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
          onLimitChange={(nextLimit) =>
            setFilters((prev) => ({ ...prev, limit: nextLimit, page: 1 }))
          }
          onSelectIncident={openIncidentDrawer}
          onEditIncident={openEditModal}
          onArchiveIncident={setArchiveTarget}
          onResetFilters={handleResetFilters}
          canEditIncident={canEditIncident}
          canArchiveIncident={isAdmin}
        />
      </section>

      <IncidentFormModal
        mode={formModal.mode}
        incident={formModal.incident}
        users={users}
        canAssign={canViewDirectory}
        isOpen={formModal.open}
        isSubmitting={isSubmittingForm}
        serverError={formServerError}
        onClose={() => setFormModal({ open: false, mode: 'create', incident: null })}
        onSubmit={handleFormSubmit}
      />

      <IncidentDetailDrawer
        incident={drawerState.incident}
        canEdit={canEditIncident(drawerState.incident)}
        canTroubleshoot={isAdmin || (isAgent && drawerState.incident?.assigneeId === user.id)}
        canArchive={isAdmin}
        canPostInternal={canViewDirectory}
        isOpen={drawerState.open}
        isLoading={drawerState.loading}
        isSubmittingComment={isSubmittingComment}
        onClose={() => setDrawerState({ open: false, incident: null, loading: false })}
        onEdit={openEditModal}
        onArchive={setArchiveTarget}
        onAddComment={handleAddComment}
        onIncidentChanged={refreshDrawerIncident}
        onToast={showToast}
      />

      <ConfirmArchiveDialog
        incident={archiveTarget}
        isOpen={Boolean(archiveTarget)}
        isSubmitting={isArchiving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </div>
  );
}
