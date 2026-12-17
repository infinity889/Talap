import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Database,
  ExternalLink,
  FilterX,
  MessageSquareQuote,
  Search
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import type { DemandFilters, TalapSnapshot } from '../../types/talap'
import { CoverageBadge, VacancyStatusBadge } from '../shared/origin-badges'
import { QuoteHighlight } from '../shared/quote-highlight'
import { Button, Card, EmptyState, Input } from '../ui/primitives'

interface DemandViewProps {
  readonly snapshot: TalapSnapshot
  readonly selectedConceptId: string | null
  readonly onSelectConcept: (conceptId: string) => void
  readonly onOpenRecommendation: (conceptId: string) => void
  readonly onOpenSources?: () => void
}

export function DemandView({
  snapshot,
  selectedConceptId,
  onSelectConcept,
  onOpenRecommendation,
  onOpenSources
}: DemandViewProps) {
  const { locale, t, pick } = useI18n()
  const [filters, setFilters] = useState<DemandFilters>(DEFAULT_DEMAND_FILTERS)
  const [showExcluded, setShowExcluded] = useState(false)

  const rows = useMemo(
    () => computeSkillDemandList(snapshot, filters, locale),
    [snapshot, filters, locale]
  )

  const maxEmployers = useMemo(
    () => Math.max(1, ...rows.map((r) => r.uniqueEmployers.length)),
    [rows]
  )

  const activeRow =
    rows.find((r) => r.concept.conceptId === selectedConceptId) ?? rows[0] ?? null

  const vacMap = new Map(snapshot.vacancies.map((v) => [v.id, v]))
  const revMap = new Map(snapshot.reviews.map((r) => [r.id, r]))

  const excludedForSkill = activeRow
    ? snapshot.excludedCases.filter((ex) => ex.conceptId === activeRow.concept.conceptId)
    : []

  const totalSources = snapshot.vacancies.length + snapshot.reviews.length

  return (
    <div className="space-y-6">
      {/* Clean Top Controls */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={t.demand.modeActions}
            className="inline-flex rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] p-1 [box-shadow:var(--shadow-card)]"
          >
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, kind: 'action' }))}
              aria-pressed={filters.kind === 'action'}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer',
                filters.kind === 'action'
                  ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {t.demand.modeActions}
            </button>
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, kind: 'mention' }))}
              aria-pressed={filters.kind === 'mention'}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer',
                filters.kind === 'mention'
                  ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {t.demand.modeMentions}
            </button>
          </div>

          {onOpenSources && (
            <Button variant="outline" size="md" onClick={onOpenSources}>
              <Database className="h-4 w-4" />
              <span>
                {t.nav.sources} ({totalSources})
              </span>
            </Button>
          )}
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <Input
            value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            placeholder={t.demand.searchPlaceholder}
            aria-label={t.demand.searchPlaceholder}
            className="pl-10 rounded-full"
          />
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<FilterX className="h-7 w-7" />}
          title={t.demand.emptyTitle}
          description={t.demand.emptyDesc}
          action={
            <Button variant="outline" onClick={() => setFilters(DEFAULT_DEMAND_FILTERS)}>
              {t.demand.resetFilters}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Clean Skill Ranking List */}
          <Card className="lg:col-span-5 p-5 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h1 className="text-lg font-semibold text-[var(--text-primary)]">
                {t.roles.tabDemand}
              </h1>
              <span className="text-xs font-mono-data text-[var(--text-muted)]">{rows.length}</span>
            </div>

            <div className="space-y-2">
              {rows.map((row) => {
                const isSelected = activeRow?.concept.conceptId === row.concept.conceptId
                const label =
                  locale === 'kk' ? row.concept.labelKk : row.concept.canonicalLabel
                const pct = Math.round((row.uniqueEmployers.length / maxEmployers) * 100)

                return (
                  <button
                    key={row.concept.conceptId}
                    type="button"
                    onClick={() => onSelectConcept(row.concept.conceptId)}
                    className={cn(
                      'w-full rounded-2xl p-3.5 text-left transition-all cursor-pointer border space-y-2',
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/70'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)]/40 hover:border-[var(--border-strong)]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                        {label}
                      </span>
                      <CoverageBadge status={row.coverageStatus} />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-[var(--text-muted)] shrink-0">
                        {row.uniqueEmployers.length} {t.roles.companiesWord}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </Card>

          {/* RIGHT COLUMN: Teal Skill Banner + Clean Quotes */}
          {activeRow && (
            <div className="lg:col-span-7 space-y-6">
              {/* Teal Summary Card */}
              <section className="rounded-[28px] bg-[var(--accent)] p-6 text-white [box-shadow:var(--shadow-card)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white">
                    {activeRow.uniqueEmployers.length} {t.roles.companiesWord} ·{' '}
                    {activeRow.uniqueVacancies.length} {t.roles.vacanciesWord}
                  </span>
                  {activeRow.hasRecommendation && (
                    <button
                      type="button"
                      onClick={() => onOpenRecommendation(activeRow.concept.conceptId)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-[#111827] hover:bg-white/90 transition-colors cursor-pointer"
                    >
                      <span>{t.roles.openEdit}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-xl font-semibold tracking-[-0.015em]">
                    {locale === 'kk'
                      ? activeRow.concept.labelKk
                      : activeRow.concept.canonicalLabel}
                  </h2>
                  <p className="text-sm leading-relaxed text-white/90">
                    {pick(activeRow.concept.summary)}
                  </p>
                </div>
              </section>

              {/* Vacancy Quotes Card */}
              <Card className="p-6 space-y-4">
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {t.demand.detailVacancyQuotes} ({activeRow.acceptedVacancyEvidence.length})
                </h3>

                {activeRow.acceptedVacancyEvidence.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)]">{t.demand.detailNoQuotes}</p>
                ) : (
                  <div className="space-y-4">
                    {activeRow.acceptedVacancyEvidence.map((ev) => {
                      const vac = vacMap.get(ev.sourceId)
                      return (
                        <div key={ev.evidenceId} className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {vac?.employer ?? ev.sourceId}
                              </span>
                              {ev.status && <VacancyStatusBadge status={ev.status} />}
                            </div>
                            {ev.sourceUrl && (
                              <a
                                href={ev.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sm text-[var(--accent)] hover:underline"
                              >
                                {t.demand.sourceLink}
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                          <QuoteHighlight
                            fullText={vac?.text ?? ev.quote}
                            quote={ev.quote}
                            start={ev.start}
                            end={ev.end}
                          />
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Mentor Reviews */}
                {activeRow.reviewEvidence.length > 0 && (
                  <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <MessageSquareQuote className="h-4 w-4 text-[var(--accent)]" />
                      {t.demand.detailReviewQuotes}
                    </h4>
                    <div className="space-y-3">
                      {activeRow.reviewEvidence.map((ev) => {
                        const rev = revMap.get(ev.sourceId)
                        return (
                          <div key={ev.evidenceId} className="space-y-1">
                            <div className="text-xs font-medium text-[var(--text-muted)]">
                              {ev.sourceId}
                            </div>
                            <QuoteHighlight
                              fullText={rev?.text ?? ev.quote}
                              quote={ev.quote}
                              start={ev.start}
                              end={ev.end}
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Collapsible Excluded Cases */}
                {excludedForSkill.length > 0 && (
                  <div className="pt-3 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setShowExcluded((s) => !s)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showExcluded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                      <span>
                        {t.demand.detailExcludedTitle} ({excludedForSkill.length})
                      </span>
                    </button>

                    {showExcluded && (
                      <div className="mt-3 space-y-2.5">
                        {excludedForSkill.map((ex, idx) => (
                          <div
                            key={`${ex.sourceId}-${idx}`}
                            className="rounded-xl bg-[var(--surface-canvas)] p-3.5 text-sm space-y-1"
                          >
                            <div className="font-medium text-[var(--text-primary)]">
                              «{ex.quote}»
                            </div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              {pick(ex.explanation)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
