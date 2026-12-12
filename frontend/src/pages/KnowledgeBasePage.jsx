import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { KbArticleDetail } from '../components/kb/KbArticleDetail';
import '../components/kb/KnowledgeBase.css';
import { StatusBadge } from '../components/ui/StatusBadge';
import {
  KB_PLATFORMS,
  KB_SUPPORT_LEVELS,
  getSupportLevelMeta,
  getVerificationMeta,
} from '../constants/kbOptions';
import { fetchKbArticleById, fetchKbArticles } from '../services/apiClient';
import './Pages.css';

function buildInitialFilters(searchParams) {
  const parsedPage = Number(searchParams.get('page') || 1);
  return {
    search: searchParams.get('search') || '',
    platform: searchParams.get('platform') || '',
    supportLevel: searchParams.get('supportLevel') || '',
    page: Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1,
    limit: 10,
  };
}

export function KnowledgeBasePage() {
  const { articleId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
  const [filters, setFilters] = useState(() => buildInitialFilters(searchParams));

  const [articles, setArticles] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [facets, setFacets] = useState({ platforms: [], supportLevels: [] });
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState(null);

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState(null);

  // Sync debounced search text into filters
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if (prev.search === searchInput.trim()) return prev;
        return { ...prev, search: searchInput.trim(), page: 1 };
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Keep list URL query parameters synchronized when viewing the index
  useEffect(() => {
    if (articleId) return;
    const next = new URLSearchParams();
    if (filters.search) next.set('search', filters.search);
    if (filters.platform) next.set('platform', filters.platform);
    if (filters.supportLevel) next.set('supportLevel', filters.supportLevel);
    if (filters.page > 1) next.set('page', String(filters.page));
    setSearchParams(next, { replace: true });
  }, [articleId, filters.search, filters.platform, filters.supportLevel, filters.page, setSearchParams]);

  const loadArticles = useCallback(
    async (signal) => {
      setIsLoadingList(true);
      setListError(null);
      try {
        const res = await fetchKbArticles(filters, signal);
        setArticles(res.data || []);
        setPagination(res.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
        setFacets(res.facets || { platforms: [], supportLevels: [] });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setListError(err.message || 'Unable to load Knowledge Base articles.');
      } finally {
        setIsLoadingList(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    if (articleId) return undefined;
    const controller = new AbortController();
    loadArticles(controller.signal);
    return () => controller.abort();
  }, [articleId, loadArticles]);

  const loadArticleDetail = useCallback(async (identifier, signal) => {
    setIsLoadingDetail(true);
    setDetailError(null);
    setSelectedArticle(null);
    try {
      const res = await fetchKbArticleById(identifier, signal);
      setSelectedArticle(res.data || null);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setDetailError(err.message || 'Unable to load the requested Knowledge Base article.');
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (!articleId) {
      setSelectedArticle(null);
      setDetailError(null);
      return undefined;
    }
    const controller = new AbortController();
    loadArticleDetail(articleId, controller.signal);
    return () => controller.abort();
  }, [articleId, loadArticleDetail]);

  function handleFilterChange(field, value) {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      page: 1,
    }));
  }

  function handleResetFilters() {
    setSearchInput('');
    setFilters((prev) => ({
      ...prev,
      search: '',
      platform: '',
      supportLevel: '',
      page: 1,
    }));
  }

  function handleOpenArticle(article) {
    navigate(`/knowledge-base/${article.articleCode}`);
  }

  function handleBackToList() {
    navigate('/knowledge-base');
  }

  const totalCatalogCount = facets.platforms.reduce((sum, item) => sum + item.count, 0);
  const platformCountMap = new Map(facets.platforms.map((item) => [item.value, item.count]));
  const hasActiveFilters =
    Boolean(searchInput) || Boolean(filters.platform) || Boolean(filters.supportLevel);

  if (articleId) {
    return (
      <div className="page-stack">
        {detailError && (
          <div className="panel">
            <div className="panel-body page-stack">
              <div className="error-callout" role="alert">
                {detailError}
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={handleBackToList}>
                  <ChevronLeft size={14} aria-hidden="true" />
                  Back to Knowledge Base
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => loadArticleDetail(articleId)}
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        )}

        {isLoadingDetail && (
          <div className="panel" aria-busy="true" aria-label="Loading article details">
            <div className="panel-body page-stack">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          </div>
        )}

        {!isLoadingDetail && !detailError && selectedArticle && (
          <KbArticleDetail article={selectedArticle} onBack={handleBackToList} />
        )}
      </div>
    );
  }

  return (
    <div className="page-stack">
      <section className="summary-banner" aria-label="Microsoft 365 Collaboration Support Lab">
        <div>
          <h2 className="summary-banner__title">
            Microsoft 365 Collaboration Support Lab — Knowledge Base
          </h2>
          <p className="summary-banner__desc">
            Documented troubleshooting runbooks for Microsoft Teams, SharePoint, Outlook,
            OneDrive, and Entra ID. Independent portfolio prototype using official Microsoft
            documentation procedures.
          </p>
        </div>
        <div className="incidents-toolbar__meta">
          <StatusBadge variant="info">{totalCatalogCount || pagination.total} Runbooks</StatusBadge>
        </div>
      </section>

      <div className="kb-platform-pills" role="group" aria-label="Filter by Microsoft 365 platform">
        <button
          type="button"
          className={`kb-pill-btn ${filters.platform === '' ? 'kb-pill-btn--active' : ''}`}
          onClick={() => handleFilterChange('platform', '')}
        >
          <span>All Platforms</span>
          <span className="kb-pill-btn__count">{totalCatalogCount}</span>
        </button>
        {KB_PLATFORMS.map((platform) => (
          <button
            key={platform}
            type="button"
            className={`kb-pill-btn ${filters.platform === platform ? 'kb-pill-btn--active' : ''}`}
            onClick={() => handleFilterChange('platform', platform)}
          >
            <span>{platform}</span>
            <span className="kb-pill-btn__count">{platformCountMap.get(platform) ?? 0}</span>
          </button>
        ))}
      </div>

      {listError && (
        <div className="error-callout" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <span>{listError}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadArticles()}>
              Retry
            </button>
          </div>
        </div>
      )}

      <section className="panel" aria-label="Knowledge Base Articles">
        <div className="kb-filters-bar" role="search" aria-label="Search and filter knowledge base">
          <div className="filter-field">
            <label htmlFor="kb-search" className="filter-field__label">
              Search Runbooks
            </label>
            <div className="search-input-wrap">
              <Search size={15} className="search-input-wrap__icon" aria-hidden="true" />
              <input
                id="kb-search"
                type="search"
                className="form-control form-control--with-icon"
                placeholder="Search symptoms, errors, Teams, SharePoint, Outlook..."
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>
          </div>

          <div className="filter-field">
            <label htmlFor="kb-platform-select" className="filter-field__label">
              Platform
            </label>
            <select
              id="kb-platform-select"
              className="form-control"
              value={filters.platform}
              onChange={(event) => handleFilterChange('platform', event.target.value)}
            >
              <option value="">All Platforms</option>
              {KB_PLATFORMS.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="kb-support-level-select" className="filter-field__label">
              Support Level
            </label>
            <select
              id="kb-support-level-select"
              className="form-control"
              value={filters.supportLevel}
              onChange={(event) => handleFilterChange('supportLevel', event.target.value)}
            >
              <option value="">All Support Levels</option>
              {KB_SUPPORT_LEVELS.map((level) => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        {isLoadingList ? (
          <div className="panel-body" aria-busy="true" aria-label="Loading knowledge base articles">
            <div className="page-stack">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="skeleton-row" />
              ))}
            </div>
          </div>
        ) : articles.length === 0 ? (
          <div className="empty-stage">
            <div className="empty-stage__icon" aria-hidden="true">
              <Inbox size={22} />
            </div>
            <h3 className="empty-stage__title">No matching knowledge base articles found</h3>
            <p className="empty-stage__desc">
              No troubleshooting runbooks matched your search or filter criteria. Adjust your
              search terms or reset the filters.
            </p>
            <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="kb-card-grid">
              {articles.map((article) => {
                const supportMeta = getSupportLevelMeta(article.supportLevel);
                const verificationMeta = getVerificationMeta(article.verificationStatus);
                return (
                  <article key={article.articleCode} className="kb-card">
                    <div className="page-stack" style={{ gap: '10px' }}>
                      <div className="kb-card__top">
                        <span className="kb-card__code">{article.articleCode}</span>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <StatusBadge variant="neutral">{article.platform}</StatusBadge>
                          <StatusBadge variant={supportMeta.variant}>
                            {supportMeta.label}
                          </StatusBadge>
                        </div>
                      </div>

                      <h3 style={{ margin: 0 }}>
                        <button
                          type="button"
                          className="kb-card__title-btn"
                          onClick={() => handleOpenArticle(article)}
                        >
                          {article.title}
                        </button>
                      </h3>

                      <p className="kb-card__desc">{article.problemDescription}</p>

                      <div className="kb-card__clients" aria-label="Applicable clients">
                        {(article.applicableClients || []).map((client) => (
                          <span key={client} className="kb-client-tag">
                            {client}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="kb-card__footer">
                      <StatusBadge variant={verificationMeta.variant}>
                        {verificationMeta.label}
                      </StatusBadge>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenArticle(article)}
                      >
                        <BookOpen size={13} aria-hidden="true" />
                        Open Runbook
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="pagination-bar">
              <span>
                Showing {(pagination.page - 1) * pagination.limit + 1}–
                {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                {pagination.total} runbooks
              </span>

              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
                  }
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Prev
                </button>
                <span style={{ fontSize: '12.5px', fontWeight: 500 }}>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      page: Math.min(pagination.totalPages, prev.page + 1),
                    }))
                  }
                >
                  Next
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
