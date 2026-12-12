import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  HelpCircle,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { getSupportLevelMeta, getVerificationMeta } from '../../constants/kbOptions';
import { StatusBadge } from '../ui/StatusBadge';

export function KbArticleDetail({ article, onBack }) {
  const [checkedQuestions, setCheckedQuestions] = useState({});

  useEffect(() => {
    setCheckedQuestions({});
  }, [article?.articleCode]);

  if (!article) return null;

  const supportMeta = getSupportLevelMeta(article.supportLevel);
  const verificationMeta = getVerificationMeta(article.verificationStatus);
  const hasInternalProcedures =
    Array.isArray(article.internalProcedures) && article.internalProcedures.length > 0;

  function toggleQuestion(index) {
    setCheckedQuestions((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  }

  return (
    <article className="panel" aria-labelledby="kb-detail-heading">
      <div className="kb-detail-header">
        <div className="kb-detail-header__top">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            <ArrowLeft size={14} aria-hidden="true" />
            Back to Knowledge Base
          </button>

          <div className="kb-detail-header__badges">
            <span className="kb-card__code">{article.articleCode}</span>
            <StatusBadge variant="neutral">{article.platform}</StatusBadge>
            <StatusBadge variant={supportMeta.variant}>{supportMeta.label}</StatusBadge>
            <StatusBadge variant={verificationMeta.variant}>{verificationMeta.label}</StatusBadge>
          </div>
        </div>

        <h2 id="kb-detail-heading" className="kb-detail-title">
          {article.title}
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--color-slate-600)' }}>
          {article.problemDescription}
        </p>
      </div>

      <div className="kb-detail-meta">
        <div>
          <div className="detail-meta-item__label">Applicable Clients</div>
          <div className="detail-meta-item__value">
            {(article.applicableClients || []).join(', ')}
          </div>
        </div>
        <div>
          <div className="detail-meta-item__label">Required Permissions</div>
          <div className="detail-meta-item__value">{article.requiredPermissions}</div>
        </div>
        <div>
          <div className="detail-meta-item__label">Last Reviewed</div>
          <div className="detail-meta-item__value">{article.lastReviewedAt}</div>
        </div>
        <div>
          <div className="detail-meta-item__label">Verification Status</div>
          <div className="detail-meta-item__value">{verificationMeta.label}</div>
        </div>
      </div>

      <div className="kb-detail-body">
        <div className="grid-2">
          <section className="kb-box kb-box--facts" aria-labelledby="kb-facts-title">
            <h3 id="kb-facts-title" className="kb-section-title">
              <CheckCircle2 size={16} aria-hidden="true" />
              Confirmed Technical Facts
            </h3>
            <ul className="kb-list">
              {(article.confirmedFacts || []).map((fact, idx) => (
                <li key={idx}>{fact}</li>
              ))}
            </ul>
          </section>

          <section className="kb-box kb-box--causes" aria-labelledby="kb-causes-title">
            <h3 id="kb-causes-title" className="kb-section-title">
              <HelpCircle size={16} aria-hidden="true" />
              Possible Causes
            </h3>
            <ul className="kb-list">
              {(article.possibleCauses || []).map((cause, idx) => (
                <li key={idx}>{cause}</li>
              ))}
            </ul>
          </section>
        </div>

        <div className="grid-2">
          <section className="kb-box" aria-labelledby="kb-symptoms-title">
            <h3 id="kb-symptoms-title" className="kb-section-title">
              <AlertTriangle size={16} aria-hidden="true" />
              Common Symptoms
            </h3>
            <ul className="kb-list">
              {(article.symptoms || []).map((symptom, idx) => (
                <li key={idx}>{symptom}</li>
              ))}
            </ul>
          </section>

          <section className="kb-box" aria-labelledby="kb-prereqs-title">
            <h3 id="kb-prereqs-title" className="kb-section-title">
              <ClipboardCheck size={16} aria-hidden="true" />
              Prerequisites
            </h3>
            <ul className="kb-list">
              {(article.prerequisites || []).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        </div>

        <section className="kb-box" aria-labelledby="kb-diag-title">
          <h3 id="kb-diag-title" className="kb-section-title">
            <ClipboardCheck size={16} aria-hidden="true" />
            Initial Diagnostic Checklist
          </h3>
          <p className="panel-subtitle" style={{ marginBottom: '12px' }}>
            Confirm these triage questions before applying client-side resets. Never ask users for passwords, MFA codes, or recovery keys.
          </p>
          <ul className="kb-checklist">
            {(article.diagnosticQuestions || []).map((question, idx) => {
              const checked = Boolean(checkedQuestions[idx]);
              return (
                <li key={idx}>
                  <label
                    className={`kb-checklist__item ${
                      checked ? 'kb-checklist__item--checked' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleQuestion(idx)}
                    />
                    <span>{question}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="kb-steps-title">
          <h3 id="kb-steps-title" className="kb-section-title">
            <BookOpen size={16} aria-hidden="true" />
            Step-by-Step Troubleshooting Procedures
          </h3>
          <div className="kb-steps-list">
            {(article.troubleshootingSteps || []).map((step) => (
              <div key={step.stepNumber} className="kb-step-card">
                <div className="kb-step-card__header">
                  <div className="kb-step-card__title">
                    <span className="kb-step-card__num">{step.stepNumber}</span>
                    {step.title}
                  </div>
                  <StatusBadge variant="neutral">{step.osScope}</StatusBadge>
                </div>
                <ol className="kb-list">
                  {(step.instructions || []).map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <div className="grid-2">
          <section className="kb-box" aria-labelledby="kb-outcome-title">
            <h3 id="kb-outcome-title" className="kb-section-title">
              <CheckCircle2 size={16} aria-hidden="true" />
              Expected Outcome &amp; Resolution Verification
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--color-slate-700)', marginBottom: '10px' }}>
              <strong>Expected Outcome:</strong> {article.expectedOutcome}
            </p>
            <p style={{ fontSize: '13.5px', color: 'var(--color-slate-700)' }}>
              <strong>Verification:</strong> {article.resolutionVerification}
            </p>
          </section>

          <section className="kb-box" aria-labelledby="kb-escalation-title">
            <h3 id="kb-escalation-title" className="kb-section-title">
              <ShieldAlert size={16} aria-hidden="true" />
              Escalation Conditions
            </h3>
            <ul className="kb-list">
              {(article.escalationConditions || []).map((condition, idx) => (
                <li key={idx}>{condition}</li>
              ))}
            </ul>
          </section>
        </div>

        {(hasInternalProcedures || article.internalEscalationNote) && (
          <section className="kb-box kb-box--internal" aria-labelledby="kb-internal-title">
            <h3 id="kb-internal-title" className="kb-section-title">
              <Lock size={16} aria-hidden="true" />
              Support Staff Runbook Notes (Internal Only)
            </h3>
            {hasInternalProcedures && (
              <div className="kb-steps-list" style={{ marginBottom: '12px' }}>
                {article.internalProcedures.map((proc) => (
                  <div key={proc.stepNumber} className="kb-step-card">
                    <div className="kb-step-card__header">
                      <div className="kb-step-card__title">
                        <span className="kb-step-card__num">{proc.stepNumber}</span>
                        {proc.title}
                      </div>
                      <StatusBadge variant="warning">{proc.requiredRole}</StatusBadge>
                    </div>
                    <ol className="kb-list">
                      {(proc.instructions || []).map((line, idx) => (
                        <li key={idx}>{line}</li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            )}
            {article.internalEscalationNote && (
              <p style={{ fontSize: '13px', color: 'var(--color-warning-text)' }}>
                <strong>Internal Escalation Routing:</strong> {article.internalEscalationNote}
              </p>
            )}
          </section>
        )}

        <section className="kb-box" aria-labelledby="kb-refs-title">
          <h3 id="kb-refs-title" className="kb-section-title">
            <ExternalLink size={16} aria-hidden="true" />
            Official Microsoft Documentation References
          </h3>
          <ul className="kb-ref-list">
            {(article.officialReferences || []).map((ref) => (
              <li key={ref.url}>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kb-ref-link"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  <span>{ref.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
