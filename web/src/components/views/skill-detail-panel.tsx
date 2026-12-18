import {
  AlertCircle,
  ArrowRight,
  Ban,
  ExternalLink,
  MessageSquareQuote
} from 'lucide-react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { safeUrl } from '../../lib/validate-snapshot'
import type { ComputedSkillDemand, TalapSnapshot } from '../../types/talap'
import {
  CoverageBadge,
  EvidenceKindBadge,
  OriginBadge,
  PublisherRoleBadge,
  VacancyStatusBadge
} from '../shared/origin-badges'
import { QuoteHighlight } from '../shared/quote-highlight'
import { SourceButton } from '../shared/source-dialog'
import { DialogDescription, DialogTitle } from '../ui/dialog'
import { Badge, Button } from '../ui/primitives'

interface SkillDetailPanelProps {
  readonly snapshot: TalapSnapshot
  readonly demand: ComputedSkillDemand
  readonly onOpenRecommendation?: (conceptId: string) => void
  readonly inDialog?: boolean
}

export function SkillDetailPanel({
  snapshot,
  demand,
  onOpenRecommendation,
  inDialog = false
}: SkillDetailPanelProps) {
  const { locale, t, pick } = useI18n()
  const vacMap = new Map(snapshot.vacancies.map((v) => [v.id, v]))
  const revMap = new Map(snapshot.reviews.map((r) => [r.id, r]))
  const excludedForSkill = snapshot.excludedCases.filter(
    (ex) => ex.conceptId === demand.concept.conceptId
  )

  const skillTitle =
    locale === 'kk' ? demand.concept.labelKk : demand.concept.canonicalLabel
  const categoryText = pick(demand.concept.category)
  const showCategory =
    categoryText && categoryText !== demand.concept.conceptId && !categoryText.includes('/')
  const summaryText = pick(demand.concept.summary)
  const showSummary = summaryText && summaryText !== skillTitle

  const headingClass =
    'text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]'

  return (
    <section
      aria-labelledby={inDialog ? undefined : 'skill-detail-heading'}
      className={cn(
        inDialog ? 'overflow-hidden' : 'talap-focal-sheet rounded-lg overflow-hidden'
      )}
    >
      {/* Header — Heading first, zero eyebrows above h2 */}
      <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] space-y-5">
        <div
          className={cn(
            'flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between',
            inDialog && 'pr-10'
          )}
        >
          <div className="min-w-0 space-y-1.5 max-w-[66ch]">
            <div className="flex flex-wrap items-center gap-2.5">
              {inDialog ? (
                <DialogTitle className={headingClass}>{skillTitle}</DialogTitle>
              ) : (
                <h2 id="skill-detail-heading" className={headingClass}>
                  {skillTitle}
                </h2>
              )}
              <CoverageBadge status={demand.coverageStatus} />
            </div>
            {showCategory && <p className="text-xs text-[var(--text-muted)]">{categoryText}</p>}
            {showSummary ? (
              inDialog ? (
                <DialogDescription className="mt-0 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {summaryText}
                </DialogDescription>
              ) : (
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {summaryText}
                </p>
              )
            ) : (
              inDialog && (
                <DialogDescription className="sr-only">
                  {t.demand.detailVacancyQuotes}
                </DialogDescription>
              )
            )}
          </div>

          {onOpenRecommendation && (demand.rank !== null || demand.coverageStatus !== 'unassessed') ? (
            <Button
              size="sm"
              variant="primary"
              onClick={() => onOpenRecommendation(demand.concept.conceptId)}
              className="shrink-0 self-start"
            >
              <span>{t.demand.detailOpenRecommendation}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>

        {/* Hairline 3-column fact strip */}
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] py-3.5">
          <div className="sm:pr-5">
            <dt className="text-xs text-[var(--text-muted)]">{t.integration.verified}</dt>
            <dd className="mt-1 text-sm font-medium text-[var(--text-primary)]">
              <span className="font-mono-data font-semibold">{demand.directCount}</span>{' '}
              <span className="font-normal text-[var(--text-secondary)]">
                ({t.integration.active} {demand.activeEmployers})
              </span>
            </dd>
          </div>

          <div className="sm:px-5">
            <dt className="text-xs text-[var(--text-muted)]">{t.integration.groups}</dt>
            <dd className="mt-1 text-sm font-mono-data font-semibold text-[var(--text-primary)]">
              {demand.uniqueVacancies.length}
            </dd>
          </div>

          <div className="sm:pl-5">
            <dt className="text-xs text-[var(--text-muted)]">{t.integration.filtered}</dt>
            <dd className="mt-1 text-xs text-[var(--text-secondary)]">
              {t.overview.kpiEmployers} {demand.uniqueEmployers.length} ·{' '}
              {t.overview.kpiPublications} {demand.publicationCount}
            </dd>
          </div>
        </dl>

        {(demand.archivedCount > 0 || demand.agencyCount > 0) && (
          <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            {demand.archivedCount > 0 && (
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <span>{t.demand.detailCaveatArchive}</span>
              </div>
            )}
            {demand.agencyCount > 0 && (
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--status-agency-text)]"
                  aria-hidden="true"
                />
                <span>{t.demand.detailCaveatAgency}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Market Evidence List */}
      <div className="divide-y divide-[var(--border-subtle)]">
        <div id="skill-quotes" tabIndex={-1}
          className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 sm:px-6 bg-[var(--surface-canvas)]/75">
          <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
            {skillTitle} · {t.demand.detailVacancyQuotes} ({demand.acceptedVacancyEvidence.length})
          </h3>
          {!inDialog && (
            <button type="button" className="text-xs font-medium text-[var(--accent-text)] hover:underline"
              onClick={() => {
                const row = document.getElementById(`demand-${demand.concept.conceptId}`)
                row?.focus({ preventScroll: true })
                row?.scrollIntoView?.({ block: 'center', behavior: 'instant' })
              }}>
              {t.integration.toRow}
            </button>
          )}
        </div>

        {demand.acceptedVacancyEvidence.length === 0 ? (
          <p className="px-5 py-5 sm:px-6 text-sm text-[var(--text-muted)]">
            {t.demand.detailNoQuotes}
          </p>
        ) : (
          demand.acceptedVacancyEvidence.map((ev) => {
            const vac = vacMap.get(ev.sourceId)
            return (
              <article key={ev.evidenceId} className="px-5 py-4 sm:px-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-mono-data text-xs font-medium text-[var(--text-muted)]">
                        {ev.sourceId}
                      </span>
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {vac ? vac.employer : (ev.employer_id ?? '—')}
                      </span>
                    </div>
                    {vac && (
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {vac.title} · {vac.location}
                        {vac.publishedOn ? ` · ${vac.publishedOn}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {ev.kind !== 'action' && <EvidenceKindBadge kind={ev.kind} />}
                    {ev.status && <VacancyStatusBadge status={ev.status} />}
                    {ev.publisherRole && <PublisherRoleBadge role={ev.publisherRole} />}
                  </div>
                </div>

                <QuoteHighlight
                  fullText={vac ? vac.text : ev.quote}
                  quote={ev.quote}
                  start={ev.start}
                  end={ev.end}
                  language={ev.language}
                />

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {ev.action && (
                      <span>
                        <strong className="font-medium text-[var(--text-secondary)]">
                          {t.curriculum.actionLabel}:
                        </strong>{' '}
                        {ev.action}
                      </span>
                    )}
                    {ev.object && (
                      <span>
                        <strong className="font-medium text-[var(--text-secondary)]">
                          {t.curriculum.objectLabel}:
                        </strong>{' '}
                        {ev.object}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <SourceButton fact={ev} />
                    {ev.sourceUrl && safeUrl(ev.sourceUrl) && (
                      <a
                        href={ev.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[var(--accent-text)] hover:underline"
                      >
                        {t.demand.sourceLink}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            )
          })
        )}
      </div>

      {/* Mentor Reviews — Explicitly Separated Band */}
      {demand.reviewEvidence.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]/65">
          <div className="px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <MessageSquareQuote
                className="h-4 w-4 text-[var(--status-example-text)]"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                {t.demand.detailReviewQuotes}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--text-muted)]">
                {t.demand.detailReviewNotice}
              </span>
              <OriginBadge origin="example" />
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {demand.reviewEvidence.map((ev) => {
              const rev = revMap.get(ev.sourceId)
              return (
                <div key={ev.evidenceId} className="px-5 py-4 sm:px-6 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-data font-medium text-[var(--text-secondary)]">
                        {ev.sourceId}
                      </span>
                      <OriginBadge origin={ev.origin} />
                      {ev.conceptId !== demand.concept.conceptId && (
                        <span className="text-[var(--text-muted)]">{t.integration.topic}</span>
                      )}
                    </div>
                    <SourceButton fact={ev} />
                  </div>
                  <QuoteHighlight
                    fullText={rev ? rev.text : ev.quote}
                    quote={ev.quote}
                    start={ev.start}
                    end={ev.end}
                    language={ev.language}
                    compact
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Excluded / Non-Qualifying Mentions — Progressive Disclosure */}
      {excludedForSkill.length > 0 && (
        <details className="border-t border-[var(--border-subtle)]">
          <summary className="px-5 py-3.5 sm:px-6 bg-[var(--surface-canvas)]/75 flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer select-none hover:text-[var(--text-primary)]">
            <Ban className="h-3.5 w-3.5 text-[var(--status-gap-text)]" aria-hidden="true" />
            {t.demand.detailExcludedTitle} ({excludedForSkill.length})
          </summary>
          <div className="divide-y divide-[var(--border-subtle)]">
            {excludedForSkill.map((ex) => {
              const vac = vacMap.get(ex.sourceId)
              return (
                <div
                  key={`${ex.conceptId}-${ex.sourceId}`}
                  className="px-5 py-4 sm:px-6 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono-data font-medium text-[var(--text-primary)]">
                      {ex.sourceId} {vac ? `· ${vac.employer}` : ''}
                    </span>
                    <Badge tone="archive">
                      {ex.kind === 'mention_only' ? t.statuses.mention : t.statuses.rejected}
                    </Badge>
                  </div>
                  <QuoteHighlight
                    fullText={vac ? vac.text : ex.quote}
                    quote={ex.quote}
                    start={ex.start}
                    end={ex.end}
                    compact
                  />
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {pick(ex.explanation)}
                  </p>
                </div>
              )
            })}
          </div>
        </details>
      )}
    </section>
  )
}
