import {
  AlertCircle,
  ArrowRight,
  Ban,
  ClipboardCheck,
  ExternalLink,
  MessageSquareQuote
} from 'lucide-react'
import { useI18n } from '../../i18n/use-i18n'
import type { ComputedSkillDemand, TalapSnapshot } from '../../types/talap'
import {
  CoverageBadge,
  EvidenceKindBadge,
  OriginBadge,
  PublisherRoleBadge,
  VacancyStatusBadge
} from '../shared/origin-badges'
import { QuoteHighlight } from '../shared/quote-highlight'
import { Badge, Button, Card } from '../ui/primitives'

interface SkillDetailPanelProps {
  readonly snapshot: TalapSnapshot
  readonly demand: ComputedSkillDemand
  readonly onOpenRecommendation: (conceptId: string) => void
}

export function SkillDetailPanel({
  snapshot,
  demand,
  onOpenRecommendation
}: SkillDetailPanelProps) {
  const { locale, t, pick } = useI18n()
  const vacMap = new Map(snapshot.vacancies.map((v) => [v.id, v]))
  const revMap = new Map(snapshot.reviews.map((r) => [r.id, r]))
  const excludedForSkill = snapshot.excludedCases.filter(
    (ex) => ex.conceptId === demand.concept.conceptId
  )

  const skillTitle =
    locale === 'kk' ? demand.concept.labelKk : demand.concept.canonicalLabel

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CoverageBadge status={demand.coverageStatus} />
              <span className="text-xs text-[var(--text-muted)]">
                {pick(demand.concept.category)}
              </span>
              <span className="text-xs font-mono-data text-[var(--text-muted)]">
                · {demand.concept.conceptId}
              </span>
            </div>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              {skillTitle}
            </h2>
            <p className="max-w-[68ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              {pick(demand.concept.summary)}
            </p>
          </div>

          {demand.hasRecommendation && (
            <Button
              size="sm"
              onClick={() => onOpenRecommendation(demand.concept.conceptId)}
              className="shrink-0 self-start"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              {t.demand.detailOpenRecommendation}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        {/* Inline Stat Summary + Honest Caveats */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-semibold font-mono-data tabular-nums text-[var(--text-primary)]">
              {demand.uniqueEmployers.length}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {t.demand.detailEmployersCount}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-semibold font-mono-data tabular-nums text-[var(--text-primary)]">
              {demand.uniqueVacancies.length}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {t.demand.detailVacanciesCount}
            </span>
          </div>
        </div>

        {(demand.archivedCount > 0 || demand.agencyCount > 0) && (
          <div className="space-y-1.5 pt-1 text-xs text-[var(--text-secondary)]">
            {demand.archivedCount > 0 && (
              <div className="flex items-start gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--text-muted)]" />
                <span>{t.demand.detailCaveatArchive}</span>
              </div>
            )}
            {demand.agencyCount > 0 && (
              <div className="flex items-start gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--status-agency-text)]" />
                <span>{t.demand.detailCaveatAgency}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Market Evidence List (divided rows, NO nested cards) */}
      <section className="divide-y divide-[var(--border-subtle)]">
        <div className="px-5 py-3 sm:px-6 bg-[var(--surface-subtle)]/40">
          <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
            {t.demand.detailVacancyQuotes} ({demand.acceptedVacancyEvidence.length})
          </h3>
        </div>

        {demand.acceptedVacancyEvidence.length === 0 ? (
          <p className="px-5 py-5 sm:px-6 text-sm text-[var(--text-muted)]">
            {t.demand.detailNoQuotes}
          </p>
        ) : (
          demand.acceptedVacancyEvidence.map((ev) => {
            const vac = vacMap.get(ev.sourceId)
            return (
              <article key={ev.evidenceId} className="px-5 py-4 sm:px-6 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono-data text-xs font-medium text-[var(--accent)]">
                        {ev.sourceId}
                      </span>
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {vac ? vac.employer : (ev.employer_id ?? '—')}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] font-mono-data">
                        {ev.employer_id}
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
                    <EvidenceKindBadge kind={ev.kind} />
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

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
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
                  {ev.sourceUrl && (
                    <a
                      href={ev.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                    >
                      {t.demand.sourceLink}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            )
          })
        )}
      </section>

      {/* Mentor Reviews — Explicitly Separated Band */}
      {demand.reviewEvidence.length > 0 && (
        <section className="border-t border-[var(--border-subtle)] bg-[var(--status-example-bg)]/35">
          <div className="px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <MessageSquareQuote className="h-4 w-4 text-[var(--status-example-text)]" />
              <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                {t.demand.detailReviewQuotes}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-[var(--status-example-text)]">
                {t.demand.detailReviewNotice}
              </span>
              <OriginBadge origin="example" />
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {demand.reviewEvidence.map((ev) => {
              const rev = revMap.get(ev.sourceId)
              return (
                <div key={ev.evidenceId} className="px-5 py-4 sm:px-6 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-data font-medium text-[var(--status-example-text)]">
                      {ev.sourceId}
                    </span>
                    <OriginBadge origin={ev.origin} />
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
        </section>
      )}

      {/* Excluded / Non-Qualifying Mentions & Different Objects */}
      {excludedForSkill.length > 0 && (
        <details className="border-t border-[var(--border-subtle)]" open>
          <summary className="px-5 py-3.5 sm:px-6 bg-[var(--surface-subtle)]/40 flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer select-none hover:text-[var(--text-primary)]">
            <Ban className="h-3.5 w-3.5 text-[var(--status-gap-text)]" />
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
    </Card>
  )
}
