import { ArrowRight, Info } from 'lucide-react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import type { CoverageStatus, TalapSnapshot } from '../../types/talap'
import { HatchedBar } from '../shared/hatched-bar'
import { CoverageBadge } from '../shared/origin-badges'
import { SourceButton } from '../shared/source-dialog'
import { Button, Card, SectionHeader } from '../ui/primitives'

interface CurriculumViewProps {
  readonly moduleId?: string | null
  readonly snapshot: TalapSnapshot
  readonly onInspectSkill: (conceptId: string, trigger: string) => void
  readonly onOpenRecommendation: (conceptId: string) => void
}

const COVERAGE_BAR_FILL: Record<CoverageStatus, string> = {
  covered: 'bg-[var(--status-covered-dot)]',
  partial: 'bg-[var(--status-partial-dot)]',
  gap: 'bg-[var(--status-gap-dot)]',
  review: 'bg-[var(--text-muted)]',
  unassessed: 'bg-[var(--border-strong)]'
}

export function CurriculumView({
  moduleId,
  snapshot,
  onInspectSkill,
  onOpenRecommendation
}: CurriculumViewProps) {
  const { locale, t } = useI18n()
  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const demandByConcept = new Map(demandRows.map((d) => [d.concept.conceptId, d]))
  const { curriculum: c, recommendation: r } = snapshot.analysis!.pack
  const market = c.byConcept.filter((s) => s.market)
  const marketPairs = market.reduce((n, s) => n + s.pairIds.length, 0)
  const statuses = ['covered', 'partial', 'gap', 'review'] as const
  const statusCounts = statuses.map((status) => ({
    status,
    count: market.filter((s) => s.status === status).length
  }))
  const totalMarket = Math.max(1, market.length)
  const pedagogyOnly = c.byConcept.filter((s) => !s.market)

  return (
    <div className="space-y-8">
      {!moduleId && (
        <>
          <SectionHeader title={t.curriculum.title} subtitle={t.curriculum.subtitle} />

          {/* Program-wide coverage summary directly on warm paper */}
          <section className="space-y-4">
            <div
              aria-hidden="true"
              className="flex h-2.5 w-full overflow-hidden rounded-sm bg-[var(--surface-subtle)] gap-0.5"
            >
              {statusCounts.map(({ status, count }) =>
                count > 0 ? (
                  <div
                    key={status}
                    className={cn('h-full', COVERAGE_BAR_FILL[status])}
                    style={{ width: `${(count / totalMarket) * 100}%` }}
                  />
                ) : null
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-1">
              {statusCounts.map(({ status, count }) => (
                <div key={status} className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span
                      aria-hidden="true"
                      className={cn('h-2 w-2 rounded-full shrink-0', COVERAGE_BAR_FILL[status])}
                    />
                    <span>{t.statuses[status]}</span>
                  </div>
                  <div className="text-lg font-semibold font-mono-data tabular-nums text-[var(--text-primary)]">
                    {count} / {market.length}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <span>
                {t.integration.pairs} · {marketPairs} + {c.completed - marketPairs} (
                {t.integration.pedagogy}) = {c.completed}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                {t.curriculum.exampleBanner}
              </span>
            </div>

            {pedagogyOnly.length > 0 && (
              <div className="space-y-2 pt-1">
                {pedagogyOnly.map((s) => (
                  <details
                    key={s.conceptId}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 text-xs"
                  >
                    <summary className="cursor-pointer font-medium text-[var(--text-primary)] select-none">
                      {t.integration.pedagogy} · {s.label}
                    </summary>
                    <div className="mt-2.5 space-y-2 text-sm text-[var(--text-secondary)]">
                      {s.reviewIds.map((id) => {
                        const fact = snapshot.analysis!.facts.get(id)!
                        return (
                          <div key={id} className="flex flex-wrap items-center justify-between gap-2">
                            <p className="max-w-[68ch] leading-relaxed">{fact.quote}</p>
                            <SourceButton fact={fact} />
                          </div>
                        )
                      })}
                    </div>
                  </details>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Modules */}
      <div className="space-y-6">
        {snapshot.modules.map((mod, idx) => {
          if (moduleId && mod.id !== moduleId) return null
          const modMatches = c.byModule
            .filter((m) => m.moduleId === mod.id && snapshot.analysis?.skills.get(m.conceptId)?.market)
            .sort(
              (a, b) =>
                (demandByConcept.get(a.conceptId)?.rank ?? Infinity) -
                (demandByConcept.get(b.conceptId)?.rank ?? Infinity)
            )
          const coveredCount = modMatches.filter((m) => m.status === 'covered').length
          const isPriorityGapModule = r.card?.place.moduleId === mod.id

          return (
            <Card
              key={mod.id}
              className={cn(
                'overflow-hidden',
                isPriorityGapModule && 'border-[var(--border-strong)]'
              )}
            >
              {/* Module Header */}
              <div
                className={cn(
                  'px-5 py-4 border-b border-[var(--border-subtle)] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
                  isPriorityGapModule ? 'bg-[var(--surface-sky)]' : 'bg-[var(--surface-card)]'
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex h-7 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-xs font-semibold font-mono-data text-[var(--text-primary)]">
                    M{idx + 1}
                  </span>
                  <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)] min-w-0">
                    {mod.title}
                  </h2>
                </div>

                <div className="text-xs space-y-1.5 sm:w-48 shrink-0">
                  <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                    <span>{t.statuses.covered}</span>
                    <span className="font-mono-data font-medium text-[var(--text-primary)]">
                      {coveredCount} / {modMatches.length}
                    </span>
                  </div>
                  <HatchedBar
                    percent={(100 * coveredCount) / Math.max(1, modMatches.length)}
                    height="sm"
                    fillClassName="bg-[var(--status-covered-dot)]"
                  />
                </div>
              </div>

              {/* Clean 2-column split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
                {/* Left: Existing Outcomes */}
                <div className="lg:col-span-5 p-5 bg-[var(--surface-canvas)]/70 space-y-3">
                  <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                    {t.curriculum.outcomesTitle}
                  </h3>
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {mod.outcomes.map((out, outIdx) => (
                      <div key={out.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                        <div className="font-mono-data text-[11px] text-[var(--text-muted)]">
                          №{outIdx + 1}
                        </div>
                        <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">
                          {out.text}
                        </p>
                        <dl className="space-y-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          <div>
                            <dt className="inline font-medium text-[var(--text-primary)]">
                              {t.curriculum.actionLabel}:{' '}
                            </dt>
                            <dd className="inline">{out.action}</dd>
                          </div>
                          <div>
                            <dt className="inline font-medium text-[var(--text-primary)]">
                              {t.curriculum.objectLabel}:{' '}
                            </dt>
                            <dd className="inline">{out.object}</dd>
                          </div>
                          <div>
                            <dt className="inline font-medium text-[var(--text-primary)]">
                              {t.curriculum.criterionLabel}:{' '}
                            </dt>
                            <dd className="inline">{out.criterion}</dd>
                          </div>
                        </dl>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Matched Market Skills */}
                <div className="lg:col-span-7 max-h-[32rem] overflow-y-auto divide-y divide-[var(--border-subtle)]">
                  <div className="px-5 py-3 bg-[var(--surface-canvas)]/50">
                    <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                      {t.curriculum.matchesTitle} ({modMatches.length})
                    </h3>
                  </div>

                  {modMatches.length === 0 ? (
                    <p className="px-5 py-5 text-sm text-[var(--text-muted)]">
                      {t.curriculum.noMatches}
                    </p>
                  ) : (
                    modMatches.map((match) => {
                      const concept = snapshot.concepts.find(
                        (item) => item.conceptId === match.conceptId
                      )
                      const demand = demandByConcept.get(match.conceptId)
                      const hasRec = !moduleId && demand?.hasRecommendation
                      const label = concept
                        ? locale === 'kk'
                          ? concept.labelKk
                          : concept.canonicalLabel
                        : match.conceptId

                      return (
                        <div
                          key={`${match.moduleId}-${match.conceptId}`}
                          className="px-5 py-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <button
                              type="button"
                              id={`inspect-${mod.id}-${match.conceptId}`}
                              onClick={(event) => onInspectSkill(match.conceptId, event.currentTarget.id)}
                              className="text-left text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                            >
                              {label}
                            </button>
                            <CoverageBadge status={match.status} />
                          </div>

                          <details className="text-xs leading-relaxed text-[var(--text-secondary)]">
                            <summary className="cursor-pointer hover:text-[var(--text-primary)] select-none">
                              {t.curriculum.criterionLabel}
                            </summary>
                            <div className="mt-2.5 space-y-2.5 pl-3 border-l border-[var(--border-strong)]">
                              {match.pairIds.map((id) => {
                                const pair = snapshot.analysis!.pairs.get(id)!
                                return (
                                  <div key={id} className="space-y-1" lang="ru">
                                    <div className="font-medium text-[var(--text-primary)]">
                                      {t.statuses[pair.status]}
                                    </div>
                                    <p>{pair.request.outcome}</p>
                                    <p className="text-[var(--text-muted)]">{pair.request.criterion}</p>
                                    <p>{pair.reason}</p>
                                    {pair.demonstrated && (
                                      <p className="text-[var(--status-covered-text)]">
                                        {pair.demonstrated} · {pair.checkedBy}
                                      </p>
                                    )}
                                    {pair.missing && (
                                      <p className="text-[var(--status-gap-text)]">
                                        {t.statuses.gap} · {pair.missing}
                                      </p>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </details>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <span className="text-xs font-mono-data tabular-nums text-[var(--text-muted)]">
                              {t.integration.verified}: {demand?.directCount ?? 0}
                            </span>
                            {hasRec && (
                              <Button
                                size="sm"
                                variant={match.status === 'gap' ? 'primary' : 'outline'}
                                onClick={() => onOpenRecommendation(match.conceptId)}
                              >
                                {t.curriculum.openUpdate}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
