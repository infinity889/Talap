import { ArrowRight, Info } from 'lucide-react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import type { TalapSnapshot } from '../../types/talap'
import { HatchedBar } from '../shared/hatched-bar'
import { CoverageBadge, OriginBadge } from '../shared/origin-badges'
import { Button, Card, SectionHeader } from '../ui/primitives'

interface CurriculumViewProps {
  readonly snapshot: TalapSnapshot
  readonly onInspectSkill: (conceptId: string) => void
  readonly onOpenRecommendation: (conceptId: string) => void
}

const MODULE_TILE_COLORS = [
  'bg-[#18a957] text-white',
  'bg-[#165dff] text-white',
  'bg-[#0d162c] text-white'
]

export function CurriculumView({
  snapshot,
  onInspectSkill,
  onOpenRecommendation
}: CurriculumViewProps) {
  const { locale, t, pick } = useI18n()
  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const demandByConcept = new Map(demandRows.map((d) => [d.concept.conceptId, d]))
  const recConcepts = new Set(snapshot.recommendations.map((r) => r.conceptId))

  return (
    <div className="space-y-6">
      <SectionHeader title={t.curriculum.title} subtitle={t.curriculum.subtitle} />

      <div className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-secondary)]">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--status-example-text)]" />
        <p className="max-w-[75ch]">{t.curriculum.exampleBanner}</p>
      </div>

      <div className="space-y-5">
        {snapshot.modules.map((mod, idx) => {
          const modMatches = snapshot.matches.filter((m) => m.moduleId === mod.id)
          const gapCount = modMatches.filter((m) => m.status === 'gap').length
          const scoreSum = modMatches.reduce(
            (sum, m) => sum + (m.status === 'covered' ? 100 : m.status === 'partial' ? 50 : 0),
            0
          )
          const coveragePct = modMatches.length > 0 ? Math.round(scoreSum / modMatches.length) : 0
          const isPriorityGapModule = gapCount > 0 && mod.id === 'module-2'

          return (
            <Card key={mod.id} className="overflow-hidden">
              {/* Module Header — Ronas IT sky-blue highlight on critical gap module */}
              <div
                className={cn(
                  'px-5 py-4 border-b border-[var(--border-subtle)] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
                  isPriorityGapModule ? 'bg-[var(--surface-sky)]' : 'bg-[var(--surface-card)]'
                )}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xs font-bold font-mono-data',
                      MODULE_TILE_COLORS[idx % MODULE_TILE_COLORS.length]
                    )}
                  >
                    M{idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                        {mod.title}
                      </h2>
                      <OriginBadge origin={mod.origin} />
                    </div>
                    <p className="mt-0.5 text-xs font-mono-data text-[var(--text-muted)]">
                      {mod.id} · {mod.specialtyCode} · {mod.qualificationCode}
                    </p>
                  </div>
                </div>

                {/* Ronas IT Hatched Module Coverage Bar */}
                <div className="sm:w-52 shrink-0 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">
                      {t.demand.filterCoverage}
                    </span>
                    <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                      {coveragePct}%
                    </span>
                  </div>
                  <HatchedBar percent={coveragePct} height="sm" />
                </div>
              </div>

              {/* Clean 2-column split (no nested cards) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
                {/* Left: Existing Outcomes */}
                <div className="lg:col-span-5 p-5 bg-[var(--surface-subtle)]/35 space-y-3">
                  <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                    {t.curriculum.outcomesTitle}
                  </h3>
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {mod.outcomes.map((out) => (
                      <div key={out.id} className="py-2 first:pt-0 last:pb-0 space-y-2">
                        <div className="font-mono-data text-[11px] font-medium text-[var(--accent)]">
                          {out.id}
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
                <div className="lg:col-span-7 divide-y divide-[var(--border-subtle)]">
                  <div className="px-5 py-3 bg-[var(--surface-subtle)]/20">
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
                        (c) => c.conceptId === match.conceptId
                      )
                      const demand = demandByConcept.get(match.conceptId)
                      const hasRec = recConcepts.has(match.conceptId)
                      const label = concept
                        ? locale === 'kk'
                          ? concept.labelKk
                          : concept.canonicalLabel
                        : match.conceptId

                      return (
                        <div
                          key={`${match.moduleId}-${match.conceptId}`}
                          className="px-5 py-4 space-y-2"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onInspectSkill(match.conceptId)}
                              className="text-left text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                            >
                              {label}
                            </button>
                            <CoverageBadge status={match.status} />
                          </div>

                          <p className="text-xs leading-relaxed text-[var(--text-secondary)] max-w-[65ch]">
                            {pick(match.note)}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <span className="text-[11px] font-mono-data tabular-nums text-[var(--text-muted)]">
                              {demand
                                ? `${demand.uniqueEmployers.length} employer_id · ${demand.uniqueVacancies.length} vac`
                                : '0 employer_id'}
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
