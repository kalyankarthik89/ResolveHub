import { ArrowUpDown, RotateCcw, Search } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
} from '../../constants/incidentOptions';

export function IncidentFilters({
  searchInput,
  onSearchChange,
  filters,
  onFilterChange,
  onToggleSortOrder,
  onResetFilters,
}) {
  const hasActiveFilters =
    Boolean(searchInput) ||
    Boolean(filters.status) ||
    Boolean(filters.priority) ||
    Boolean(filters.category);

  return (
    <div className="filters-bar" role="search" aria-label="Filter and search incidents">
      <div className="filter-field">
        <label htmlFor="incident-search" className="filter-field__label">
          Search Incidents
        </label>
        <div className="search-input-wrap">
          <Search size={15} className="search-input-wrap__icon" aria-hidden="true" />
          <input
            id="incident-search"
            type="search"
            className="form-control form-control--with-icon"
            placeholder="Ticket #, subject, description, assignee..."
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
      </div>

      <div className="filter-field">
        <label htmlFor="filter-status" className="filter-field__label">
          Status
        </label>
        <select
          id="filter-status"
          className="form-control"
          value={filters.status}
          onChange={(event) => onFilterChange('status', event.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="filter-priority" className="filter-field__label">
          Priority
        </label>
        <select
          id="filter-priority"
          className="form-control"
          value={filters.priority}
          onChange={(event) => onFilterChange('priority', event.target.value)}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="filter-category" className="filter-field__label">
          Category
        </label>
        <select
          id="filter-category"
          className="form-control"
          value={filters.category}
          onChange={(event) => onFilterChange('category', event.target.value)}
        >
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="sort-by" className="filter-field__label">
          Sort By
        </label>
        <div className="sort-controls">
          <select
            id="sort-by"
            className="form-control"
            value={filters.sortBy}
            onChange={(event) => onFilterChange('sortBy', event.target.value)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onToggleSortOrder}
            aria-label={`Sort direction: ${filters.sortOrder === 'asc' ? 'ascending' : 'descending'}`}
            title={filters.sortOrder === 'asc' ? 'Ascending' : 'Descending'}
          >
            <ArrowUpDown size={14} aria-hidden="true" />
            {filters.sortOrder.toUpperCase()}
          </button>
        </div>
      </div>

      <div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onResetFilters}
          disabled={!hasActiveFilters}
        >
          <RotateCcw size={14} aria-hidden="true" />
          Reset
        </button>
      </div>
    </div>
  );
}
