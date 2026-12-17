import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Search
} from 'lucide-react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import {
  computeSkillDemandList,
  DEFAULT_DEMAND_FILTERS,
  pickPriorityRecommendation
} from '../../lib/demand'
import type { CoverageStatus, TalapSnapshot } from '../../types/talap'
import { CoverageBadge } from '../shared/origin-badges'
import { Badge, Button, Card } from '../ui/primitives'

interface MethodologistOverviewProps {
  readonly snapshot: TalapSnapshot
  readonly onOpenCurriculumEdit: (conceptId: string) => void
  readonly onInspectInAnalyst: (conceptId: string) => void
}

function CircularProgress({ percent }: { readonly percent: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamped / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="var(--surface-subtle)"
          strokeWidth="8"
        />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-300"
        />
      </svg>
      <span className="absolute text-xl font-bold font-mono-data text-[var(--text-primary)]">
        {clamped}%
      </span>
    </div>
  )
}

export function MethodologistOverview({
  snapshot,
  onOpenCurriculumEdit,
  onInspectInAnalyst
}: MethodologistOverviewProps) {
  const { locale, t, pick } = useI18n()

  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const recConcepts = new Set(snapshot.recommendations.map((r) => r.conceptId))

  const priorityConceptId = pickPriorityRecommendation(snapshot)
  const priorityDemand = demandRows.find((r) => r.concept.conceptId === priorityConceptId)
  const priorityRec = snapshot.recommendations.find((r) => r.conceptId === priorityConceptId)

  const coveredCount = snapshot.matches.filter((m) => m.status === 'covered').length
  const partialCount = snapshot.matches.filter((m) => m.status === 'partial').length
  const gapCount = snapshot.matches.filter((m) => m.status === 'gap').length
  const totalMatches = snapshot.matches.length
  const overallCoveragePct =
    totalMatches > 0
      ? Math.round(((coveredCount * 100 + partialCount * 50) / (totalMatches * 100)) * 100)
      : 0

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Clean Summary Card (EasyLearn Statistic logic + EduLead Teal) */}
      <Card className="lg:col-span-4 p-6 space-y-6">
        <div className="flex flex-col items-center text-center space-y-3 pt-2">
          <CircularProgress percent={overallCoveragePct} />
          <div className="space-y-1">
            <h1 className="text-lg font-semibold leading-snug text-[var(--text-primary)]">
              {pick(snapshot.profile.specialtyName)}
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              {pick(snapshot.profile.qualificationName)} · {pick(snapshot.profile.region)}
            </p>
          </div>
        </div>

        {/* 3 Simple Status Tiles */}
        <div className="grid grid-cols-3 gap-2.5 pt-2">
          <div className="rounded-2xl bg-[var(--surface-canvas)] p-3 text-center space-y-1.5">
            <span className="mx-auto inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--status-covered-bg)] text-[var(--status-covered-text)]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="text-lg font-bold font-mono-data text-[var(--text-primary)]">
              {coveredCount}
            </div>
            <div className="text-xs text-[var(--text-muted)]">{t.statuses.covered}</div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-canvas)] p-3 text-center space-y-1.5">
            <span className="mx-auto inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--status-partial-bg)] text-[var(--status-partial-text)]">
              <Clock className="h-4 w-4" />
            </span>
            <div className="text-lg font-bold font-mono-data text-[var(--text-primary)]">
              {partialCount}
            </div>
            <div className="text-xs text-[var(--text-muted)]">{t.statuses.partial}</div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-canvas)] p-3 text-center space-y-1.5">
            <span className="mx-auto inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--status-gap-bg)] text-[var(--status-gap-text)]">
              <AlertCircle className="h-4 w-4" />
            </span>
            <div className="text-lg font-bold font-mono-data text-[var(--text-primary)]">
              {gapCount}
            </div>
            <div className="text-xs text-[var(--text-muted)]">{t.statuses.gap}</div>
          </div>
        </div>
      </Card>

      {/* RIGHT COLUMN: Teal Modules Container + Priority Action */}
      <div className="lg:col-span-8 space-y-6">
        {/* Teal Featured Container (EasyLearn "Your courses" logic in EduLead Teal) */}
        <section className="rounded-[28px] bg-[var(--accent)] p-6 text-white [box-shadow:var(--shadow-card)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-[-0.015em]">
              {t.roles.modulesHeading}
            </h2>
            {priorityDemand && (
              <button
                type="button"
                onClick={() => onOpenCurriculumEdit(priorityDemand.concept.conceptId)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-[#111827] hover:bg-white/90 transition-colors cursor-pointer"
              >
                <span>{t.roles.tabCurriculumEdit}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {snapshot.modules.map((mod) => {
              const modMatches = snapshot.matches.filter((m) => m.moduleId === mod.id)
              const scoreSum = modMatches.reduce(
                (sum, m) => sum + (m.status === 'covered' ? 100 : m.status === 'partial' ? 50 : 0),
                0
              )
              const coveragePct =
                modMatches.length > 0 ? Math.round(scoreSum / modMatches.length) : 0
              const hasGap = modMatches.some((m) => m.status === 'gap')
              const hasPartial = modMatches.some((m) => m.status === 'partial')
              const overallStatus: CoverageStatus = hasGap
                ? 'gap'
                : hasPartial
                  ? 'partial'
                  : 'covered'

              const actionableMatch = modMatches.find(
                (m) => m.status !== 'covered' && recConcepts.has(m.conceptId)
              )

              return (
                <div
                  key={mod.id}
                  className="rounded-[20px] bg-[var(--surface-card)] p-4 text-[var(--text-primary)] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <CoverageBadge status={overallStatus} />
                    <h3 className="text-sm font-semibold leading-snug text-[var(--text-primary)]">
                      {mod.title}
                    </h3>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-muted)]">{t.roles.moduleCoverage}</span>
                      <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                        {coveragePct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-200',
                          overallStatus === 'covered'
                            ? 'bg-[var(--status-covered-dot)]'
                            : overallStatus === 'partial'
                              ? 'bg-[var(--status-partial-dot)]'
                              : 'bg-[var(--status-gap-dot)]'
                        )}
                        style={{ width: `${coveragePct}%` }}
                      />
                    </div>

                    {actionableMatch && (
                      <button
                        type="button"
                        onClick={() => onOpenCurriculumEdit(actionableMatch.conceptId)}
                        className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        <span>{t.roles.fixGap}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Bottom Row: Priority Gap Card + Quick Check */}
        {priorityDemand && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <Card className="md:col-span-7 p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <Badge tone="gap">{t.roles.priorityBadge}</Badge>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {locale === 'kk'
                    ? priorityDemand.concept.labelKk
                    : priorityDemand.concept.canonicalLabel}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {priorityRec
                    ? pick(priorityRec.priorityReason)
                    : pick(priorityDemand.concept.summary)}
                </p>
              </div>

              <div>
                <Button
                  variant="ink"
                  size="md"
                  onClick={() => onOpenCurriculumEdit(priorityDemand.concept.conceptId)}
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>{t.roles.openEdit}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>

            <Card className="md:col-span-5 p-6 flex flex-col justify-between gap-4 bg-[var(--surface-sky)]/60 dark:bg-[var(--surface-card)]">
              <div className="space-y-2">
                <div className="text-sm font-medium text-[var(--text-muted)]">
                  {t.roles.tabDemand}
                </div>
                <div className="text-3xl font-bold font-mono-data text-[var(--text-primary)]">
                  {priorityDemand.uniqueEmployers.length}{' '}
                  <span className="text-base font-normal text-[var(--text-secondary)]">
                    {t.roles.companiesWord}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">
                  {priorityDemand.uniqueVacancies.length} {t.roles.vacanciesWord}
                </p>
              </div>

              <div>
                <Button
                  variant="surface"
                  size="md"
                  className="w-full"
                  onClick={() => onInspectInAnalyst(priorityDemand.concept.conceptId)}
                >
                  <Search className="h-4 w-4" />
                  <span>{t.roles.checkQuotes}</span>
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
