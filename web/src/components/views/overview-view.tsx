import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  FileSearch,
  Info,
  Layers,
  MessageSquareQuote,
  Wrench
} from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import {
  computeSkillDemandList,
  DEFAULT_DEMAND_FILTERS,
  getSnapshotKpis,
  pickPriorityRecommendation
} from '../../lib/demand'
import type { CoverageStatus, NavTab, TalapSnapshot } from '../../types/talap'
import { HatchedBar } from '../shared/hatched-bar'
import { CoverageBadge, OriginBadge } from '../shared/origin-badges'
import { Badge, Button, Card } from '../ui/primitives'

interface OverviewViewProps {
  readonly snapshot: TalapSnapshot
  readonly onNavigate: (tab: NavTab) => void
  readonly onInspectSkill: (conceptId: string) => void
  readonly onOpenRecommendation: (conceptId: string) => void
}

const SHORT_SKILL_LABELS: Record<string, { ru: string; kk: string }> = {
  'plc-diagnosis': { ru: 'ПЛК диг.', kk: 'ПЛК диг.' },
  'automation-commissioning': { ru: 'Наладка', kk: 'Баптау' },
  'instrumentation-calibration': { ru: 'Калибр.', kk: 'Калибр.' },
  'scada-asutp-troubleshooting': { ru: 'SCADA', kk: 'SCADA' },
  'valve-positioner-diagnostics': { ru: 'Клапаны', kk: 'Клапан' },
  'industrial-protocols': { ru: 'HART/Bus', kk: 'HART/Bus' },
  'plc-programming-config': { ru: 'ПЛК код', kk: 'ПЛК код' },
  'kipia-support': { ru: 'КИПиА', kk: 'БӨАжА' }
}

const MODULE_TILE_COLORS = [
  'bg-[#18a957] text-white',
  'bg-[#165dff] text-white',
  'bg-[#0d162c] text-white'
]

function formatSkillsCount(count: number, locale: 'ru' | 'kk'): string {
  if (locale === 'kk') return `${count} дағды`
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} навык`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} навыка`
  return `${count} навыков`
}

function coverageToPercent(status: CoverageStatus): number {
  if (status === 'covered') return 100
  if (status === 'partial') return 50
  return 0
}

export function OverviewView({
  snapshot,
  onNavigate,
  onInspectSkill,
  onOpenRecommendation
}: OverviewViewProps) {
  const { locale, t, pick } = useI18n()
  const kpis = getSnapshotKpis(snapshot)
  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const priorityConceptId = pickPriorityRecommendation(snapshot)
  const priorityDemand = demandRows.find((r) => r.concept.conceptId === priorityConceptId)
  const priorityRec = snapshot.recommendations.find((r) => r.conceptId === priorityConceptId)

  const [focusedChartId, setFocusedChartId] = useState<string | null>(priorityConceptId)

  const chartRows = demandRows.slice(0, 7)
  const maxEmployers = Math.max(1, ...chartRows.map((r) => r.uniqueEmployers.length))
  const activeChartRow =
    chartRows.find((r) => r.concept.conceptId === focusedChartId) ??
    priorityDemand ??
    chartRows[0] ??
    null

  const progressSkills = demandRows.slice(0, 4)

  const kpiCards = [
    {
      label: t.overview.kpiPublications,
      value: kpis.publicationsCount,
      sub: `${kpis.activeVacancies} / ${kpis.archivedVacancies}`,
      icon: FileSearch,
      iconBg: 'bg-[#e6efff] text-[#165dff] dark:bg-[#1a2c54] dark:text-[#60a5fa]',
      tab: 'sources' as const
    },
    {
      label: t.overview.kpiEmployers,
      value: kpis.employersCount,
      sub: 'employer_id',
      icon: Building2,
      iconBg: 'bg-[#e7f7ee] text-[#136c3b] dark:bg-[#123322] dark:text-[#4ade80]',
      tab: 'demand' as const
    },
    {
      label: locale === 'kk' ? 'Дағдылар' : 'Навыки',
      value: kpis.actionConceptsCount,
      sub: t.statuses.action.split(' ')[0] ?? '',
      icon: Layers,
      iconBg: 'bg-[#fff5df] text-[#9c4b0b] dark:bg-[#38270a] dark:text-[#fcd34d]',
      tab: 'demand' as const
    },
    {
      label: t.overview.kpiModules,
      value: kpis.modulesCount,
      sub: `+${kpis.reviewsCount} ${t.statuses.example.toLowerCase()}`,
      icon: BookOpen,
      iconBg: 'bg-[#f1ecff] text-[#5b21b6] dark:bg-[#2a1d4a] dark:text-[#d8b4fe]',
      tab: 'curriculum' as const
    }
  ]

  return (
    <div className="space-y-5">
      {/* Greeting-style Context Header (Acadence) */}
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-[1.75rem] tracking-[-0.025em] leading-tight text-[var(--text-primary)]">
            <span className="font-normal text-[var(--text-secondary)]">
              {pick(snapshot.profile.region)},{' '}
            </span>
            <span className="font-semibold">
              {snapshot.profile.specialtyCode}
            </span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {pick(snapshot.profile.specialtyName)} · {snapshot.profile.qualificationCode}{' '}
            {pick(snapshot.profile.qualificationName)}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-mono-data">
          <span>{t.overview.capturedOnLabel}:</span>
          <span className="font-medium text-[var(--text-primary)]">
            {snapshot.profile.capturedOn}
          </span>
        </div>
      </div>

      {/* Main 12-Column Bento Grid (Acadence + Ronas IT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN (4 cols): Featured Sky-Blue Hero Card + Module Tracker */}
        <div className="lg:col-span-4 space-y-4">
          {/* Featured Priority Skill Card (Acadence Hero + Ronas IT Hatched Progress) */}
          {priorityDemand && (
            <section className="talap-hero-surface rounded-[22px] p-5 flex flex-col gap-4 [box-shadow:var(--shadow-card)]">
              <div className="flex flex-wrap items-center gap-1.5">
                <CoverageBadge status={priorityDemand.coverageStatus} />
                {priorityDemand.archivedCount > 0 && priorityDemand.activeCount === 0 && (
                  <Badge tone="archive">{t.statuses.archived}</Badge>
                )}
                {priorityDemand.agencyCount > 0 && (
                  <Badge tone="agency">{t.statuses.agency}</Badge>
                )}
              </div>

              <div>
                <h2 className="text-lg font-semibold tracking-[-0.02em] leading-snug text-[var(--text-primary)]">
                  {locale === 'kk'
                    ? priorityDemand.concept.labelKk
                    : priorityDemand.concept.canonicalLabel}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {priorityRec
                    ? pick(priorityRec.priorityReason)
                    : pick(priorityDemand.concept.summary)}
                </p>
              </div>

              {/* Hatched coverage indicator */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {t.demand.filterCoverage} (module-2)
                  </span>
                  <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                    {coverageToPercent(priorityDemand.coverageStatus)}%
                  </span>
                </div>
                <HatchedBar
                  percent={coverageToPercent(priorityDemand.coverageStatus)}
                  height="sm"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <div>
                  <span className="text-lg font-bold font-mono-data text-[var(--text-primary)]">
                    {priorityDemand.uniqueEmployers.length}
                  </span>{' '}
                  <span className="text-[var(--text-secondary)]">employer_id</span>
                </div>
                <div>
                  <span className="text-lg font-bold font-mono-data text-[var(--text-primary)]">
                    {priorityDemand.uniqueVacancies.length}
                  </span>{' '}
                  <span className="text-[var(--text-secondary)]">
                    {t.overview.priorityVacancies}
                  </span>
                </div>
              </div>

              {/* Dual Acadence Capsule CTAs */}
              <div className="space-y-2 pt-1">
                <Button
                  variant="surface"
                  size="lg"
                  className="w-full"
                  onClick={() => onInspectSkill(priorityDemand.concept.conceptId)}
                >
                  {t.overview.openEvidence}
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => onOpenRecommendation(priorityDemand.concept.conceptId)}
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>{t.overview.openRecommendation}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </section>
          )}

          {/* Curriculum Module Tracker (Acadence Assignment Tracker style) */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.nav.curriculum}
                </h2>
                <OriginBadge origin="example" />
              </div>
              <button
                type="button"
                onClick={() => onNavigate('curriculum')}
                aria-label={t.nav.curriculum}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {snapshot.modules.map((mod, idx) => {
                const modMatches = snapshot.matches.filter((m) => m.moduleId === mod.id)
                const hasGap = modMatches.some((m) => m.status === 'gap')
                const hasPartial = modMatches.some((m) => m.status === 'partial')
                const overallStatus: CoverageStatus = hasGap
                  ? 'gap'
                  : hasPartial
                    ? 'partial'
                    : 'covered'

                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => onNavigate('curriculum')}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl p-2 -mx-2 hover:bg-[var(--surface-subtle)]/70 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold font-mono-data',
                          MODULE_TILE_COLORS[idx % MODULE_TILE_COLORS.length]
                        )}
                      >
                        M{idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                          {mod.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {mod.id} · {formatSkillsCount(modMatches.length, locale)}
                        </div>
                      </div>
                    </div>
                    <CoverageBadge status={overallStatus} />
                  </button>
                )
              })}
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN (8 cols): 4 KPI Tiles + Bar Chart & Hatched Bars + 3 Action Cards */}
        <div className="lg:col-span-8 space-y-4">
          {/* Top 4 KPI Mini-Cards (Acadence style) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {kpiCards.map((kpi) => {
              const Icon = kpi.icon
              return (
                <button
                  key={kpi.label}
                  type="button"
                  onClick={() => onNavigate(kpi.tab)}
                  className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 text-left [box-shadow:var(--shadow-card)] hover:border-[var(--accent)]/40 transition-all cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                        kpi.iconBg
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.9} />
                    </span>
                    <span className="text-xs font-medium leading-tight text-[var(--text-secondary)]">
                      {kpi.label}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-2xl font-bold font-mono-data tabular-nums text-[var(--text-primary)]">
                      {kpi.value}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] truncate">
                      {kpi.sub}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Middle Bento Split: Interactive Acadence Bar Chart + Ronas IT Hatched Progress */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Interactive Skill Demand Bar Chart (Acadence Learning Activity) */}
            <Card className="xl:col-span-7 p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.demand.title}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {locale === 'kk'
                      ? 'Түрлі employer_id саны (пікірлерсіз)'
                      : 'Уникальные employer_id (без отзывов)'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('demand')}
                  className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {locale === 'kk' ? 'Барлығы' : 'Все'} ({demandRows.length}) →
                </button>
              </div>

              {/* Vertical Bar Chart */}
              <div className="pt-8 pb-1">
                <div className="grid grid-cols-7 gap-2.5 items-end h-[156px]">
                  {chartRows.map((row) => {
                    const isFocused = activeChartRow?.concept.conceptId === row.concept.conceptId
                    const heightPct = Math.max(
                      20,
                      Math.round((row.uniqueEmployers.length / maxEmployers) * 100)
                    )
                    const shortLabel =
                      SHORT_SKILL_LABELS[row.concept.conceptId]?.[locale] ??
                      row.concept.canonicalLabel.slice(0, 7)

                    return (
                      <button
                        key={row.concept.conceptId}
                        type="button"
                        onClick={() => setFocusedChartId(row.concept.conceptId)}
                        className="group flex flex-col items-center justify-end h-full gap-2 cursor-pointer focus-visible:outline-offset-4"
                      >
                        <div className="w-full flex flex-col items-center justify-end flex-1">
                          <div
                            className="relative w-full max-w-[38px] flex flex-col items-center justify-end"
                            style={{ height: `${heightPct}%` }}
                          >
                            {isFocused && (
                              <span className="absolute -top-7 z-10 rounded-full bg-[var(--ink-pill)] px-2.5 py-0.5 text-[11px] font-mono-data font-semibold text-[var(--ink-pill-foreground)] whitespace-nowrap shadow-sm">
                                {row.uniqueEmployers.length} emp
                              </span>
                            )}
                            <div
                              className={cn(
                                'w-full h-full rounded-t-[10px] rounded-b-[4px] transition-all duration-200',
                                isFocused
                                  ? 'talap-hatched-bar-active shadow-sm'
                                  : 'bg-[var(--surface-subtle)] group-hover:bg-[var(--accent-soft)]'
                              )}
                            />
                          </div>
                        </div>
                        <span
                          className={cn(
                            'text-[10px] font-medium truncate max-w-full',
                            isFocused
                              ? 'text-[var(--text-primary)] font-semibold'
                              : 'text-[var(--text-muted)]'
                          )}
                        >
                          {shortLabel}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {activeChartRow && (
                <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {locale === 'kk'
                        ? activeChartRow.concept.labelKk
                        : activeChartRow.concept.canonicalLabel}
                    </span>
                    <span className="font-mono-data text-[var(--text-muted)] whitespace-nowrap">
                      {activeChartRow.uniqueEmployers.length} employer_id ·{' '}
                      {activeChartRow.uniqueVacancies.length} vac
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectSkill(activeChartRow.concept.conceptId)}
                    className="font-semibold text-[var(--accent)] hover:underline cursor-pointer shrink-0"
                  >
                    {t.demand.inspectSkill} →
                  </button>
                </div>
              )}
            </Card>

            {/* Ronas IT Learning Process Hatched Coverage Panel */}
            <Card className="xl:col-span-5 p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.demand.filterCoverage}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('curriculum')}
                  className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {t.nav.curriculum} →
                </button>
              </div>

              <div className="space-y-4">
                {progressSkills.map((row) => {
                  const pct = coverageToPercent(row.coverageStatus)
                  const label =
                    locale === 'kk' ? row.concept.labelKk : row.concept.canonicalLabel
                  return (
                    <button
                      key={row.concept.conceptId}
                      type="button"
                      onClick={() => onInspectSkill(row.concept.conceptId)}
                      className="w-full text-left space-y-1.5 group cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate">
                          {label}
                        </span>
                        <span className="font-mono-data font-semibold text-[var(--text-secondary)] shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <HatchedBar percent={pct} height="md" />
                    </button>
                  )
                })}
              </div>

              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                {locale === 'kk'
                  ? 'Штрихталған бөлік — бағдарламада қамтылмаған нарық талабы.'
                  : 'Штриховка показывает разрыв между спросом работодателей и текущими модулями.'}
              </p>
            </Card>
          </div>

          {/* Bottom 3-Column Strip (Acadence My Schedule — Dark Hero Card + 2 Crisp White Cards) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Dark Midnight Navy Spotlight Card (Acadence Live Now card) */}
            <div className="rounded-[20px] bg-[var(--surface-dark-card)] text-white p-5 flex flex-col justify-between gap-4 [box-shadow:var(--shadow-card)]">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                    {t.statuses.gap}
                  </span>
                  <span className="text-[11px] font-mono-data text-slate-300">
                    {priorityRec ? `${priorityRec.standTask.durationMinutes} ${t.recommendation.minutesShort}` : '45 мин'}
                  </span>
                </div>
                <h3 className="text-sm font-semibold leading-snug text-white">
                  {priorityRec ? pick(priorityRec.standTask.title) : t.nav.recommendation}
                </h3>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                  <Wrench className="h-3.5 w-3.5 text-sky-300" />
                  module-2
                </span>
                <button
                  type="button"
                  onClick={() =>
                    priorityConceptId
                      ? onOpenRecommendation(priorityConceptId)
                      : onNavigate('recommendation')
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0d162c] hover:bg-sky-50 transition-colors cursor-pointer"
                >
                  {locale === 'kk' ? 'Ашу' : 'Открыть'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* White Card 2: Sources Registry */}
            <button
              type="button"
              onClick={() => onNavigate('sources')}
              className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 text-left [box-shadow:var(--shadow-card)] hover:border-[var(--accent)]/40 transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono-data text-[var(--text-muted)]">
                  {kpis.activeVacancies} {t.statuses.active.toLowerCase()} · {kpis.archivedVacancies}{' '}
                  {t.statuses.archived.toLowerCase()}
                </div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.overview.pipelineStep1Title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t.overview.pipelineStep1Desc}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--accent)]">
                <span>{t.nav.sources}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>

            {/* White Card 3: Mentor Reviews (Separated transparently) */}
            <button
              type="button"
              onClick={() => onNavigate('sources')}
              className="rounded-[20px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 text-left [box-shadow:var(--shadow-card)] hover:border-[var(--accent)]/40 transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <OriginBadge origin="example" />
                  <MessageSquareQuote className="h-4 w-4 text-[var(--status-example-text)]" />
                </div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.overview.kpiReviews} ({kpis.reviewsCount})
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t.demand.detailReviewNotice}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--accent)]">
                <span>{t.demand.inspectSkill}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Quiet Honesty Footnote */}
      <div className="flex items-start gap-2 px-1 text-xs leading-relaxed text-[var(--text-muted)]">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <p className="max-w-[82ch]">
          <strong className="font-medium text-[var(--text-secondary)]">
            {t.overview.methodologyTitle}:{' '}
          </strong>
          {t.overview.methodologyNote}
        </p>
      </div>
    </div>
  )
}
