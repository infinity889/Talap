import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  HelpCircle
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import {
  computeSkillDemandList,
  DEFAULT_DEMAND_FILTERS,
  getSnapshotKpis,
  programSummary,
  pickPriorityRecommendation
} from '../../lib/demand'
import type { Mode } from '../../types/analysis'
import type { CoverageStatus, TalapSnapshot } from '../../types/talap'
import { HatchedBar } from '../shared/hatched-bar'
import { CoverageBadge } from '../shared/origin-badges'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '../ui/dialog'
import { Badge, Button, Card } from '../ui/primitives'
import { SkillDetailPanel } from './skill-detail-panel'

interface MethodologistOverviewProps {
  readonly snapshot: TalapSnapshot
  readonly onOpenModule: (moduleId: string) => void
  readonly onOpenCurriculumEdit: (conceptId: string, mode?: Mode) => void
  readonly onOpenStandTask: (conceptId: string, mode?: Mode) => void
  readonly onInspectInAnalyst: (conceptId: string, trigger: string) => void
  readonly onOpenSources: () => void
}

function pluralRu(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

function formatGapsCount(count: number, locale: 'ru' | 'kk'): string {
  if (locale === 'kk') return `${count} олқылық`
  return `${count} ${pluralRu(count, 'пробел', 'пробела', 'пробелов')}`
}

function formatVacanciesCount(count: number, locale: 'ru' | 'kk'): string {
  if (locale === 'kk') return `${count} бірегей вакансия`
  return `${count} ${pluralRu(count, 'уникальная вакансия', 'уникальные вакансии', 'уникальных вакансий')}`
}

function formatDisplayDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  return match ? `${match[3]}.${match[2]}.${match[1]}` : isoDate
}

function CoverageRing({
  covered,
  total
}: {
  readonly covered: number
  readonly total: number
}) {
  const ratio = total > 0 ? Math.min(1, covered / total) : 0
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const offset = circumference - ratio * circumference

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
      <div className="absolute text-center leading-none">
        <span className="text-lg font-bold font-mono-data text-[var(--text-primary)]">
          {covered}
        </span>
        <span className="text-xs font-mono-data text-[var(--text-muted)]">/{total}</span>
      </div>
    </div>
  )
}

export function MethodologistOverview({
  snapshot,
  onOpenModule,
  onOpenCurriculumEdit,
  onOpenStandTask,
  onInspectInAnalyst,
  onOpenSources
}: MethodologistOverviewProps) {
  const { locale, t, pick } = useI18n()
  const kpis = getSnapshotKpis(snapshot)
  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const priorityConceptId = pickPriorityRecommendation(snapshot)
  const priorityDemand = demandRows.find((r) => r.concept.conceptId === priorityConceptId)
  const report = snapshot.analysis!.pack
  const { card: priorityRec, defense, selection } = report.recommendation
  const { all, selected } = report.demand.summary
  const i = t.integration

  const defenseState =
    defense.status === 'active'
      ? i.current
      : defense.status === 'historical'
        ? i.period
        : i[defense.status]

  const { covered: coveredCount, partial: partialCount, gap: gapCount, review: reviewCount,
    unassessed, total: totalSkills } = programSummary(demandRows)
  const defenseCounts = defense.card?.evidence.counts
  const archivedOnly = priorityDemand && priorityDemand.acceptedVacancyEvidence.length > 0 &&
    priorityDemand.acceptedVacancyEvidence.every(ev => ev.status === 'archived')

  const [modalStatus, setModalStatus] = useState<CoverageStatus | null>(null)
  const [modalModuleId, setModalModuleId] = useState<string | null>(null)
  const [selectedModalSkillId, setSelectedModalSkillId] = useState<string | null>(null)
  const returnStatusRef = useRef<CoverageStatus | null>(null)

  const statusTiles: {
    readonly status: CoverageStatus
    readonly count: number
    readonly label: string
    readonly icon: typeof CheckCircle2
    readonly iconWrapClass: string
  }[] = [
    {
      status: 'covered',
      count: coveredCount,
      label: t.statuses.covered,
      icon: CheckCircle2,
      iconWrapClass: 'bg-[var(--status-covered-bg)] text-[var(--status-covered-text)]'
    },
    {
      status: 'partial',
      count: partialCount,
      label: t.statuses.partial,
      icon: Clock,
      iconWrapClass: 'bg-[var(--status-partial-bg)] text-[var(--status-partial-text)]'
    },
    {
      status: 'gap',
      count: gapCount,
      label: t.statuses.gap,
      icon: AlertCircle,
      iconWrapClass: 'bg-[var(--status-gap-bg)] text-[var(--status-gap-text)]'
    },
    {
      status: 'review',
      count: reviewCount,
      label: t.statuses.review,
      icon: HelpCircle,
      iconWrapClass: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
    }
  ]

  function openStatusModal(status: CoverageStatus, filterModuleId: string | null = null) {
    returnStatusRef.current = status
    setModalModuleId(filterModuleId)
    setSelectedModalSkillId(null)
    setModalStatus(status)
  }

  function resolveEditRoute(conceptId: string): Mode | null {
    if (priorityRec?.conceptId === conceptId) return 'automatic'
    if (defense.conceptId === conceptId) return 'defense'
    if (report.recommendation.manual?.card?.conceptId === conceptId) return 'manual'
    return null
  }

  const modalModuleConceptIds = modalModuleId
    ? new Set(
        report.curriculum.byModule
          .filter((m) => m.moduleId === modalModuleId && m.status === modalStatus)
          .map((m) => m.conceptId)
      )
    : null

  const statusRows = modalStatus
    ? demandRows.filter(
        (r) =>
          r.coverageStatus === modalStatus &&
          (!modalModuleConceptIds || modalModuleConceptIds.has(r.concept.conceptId))
      )
    : []
  const selectedModalDemand = selectedModalSkillId
    ? demandRows.find((r) => r.concept.conceptId === selectedModalSkillId) ?? null
    : null

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (4 cols): Honest Coverage Summary Card */}
        <Card className="lg:col-span-4 p-6 space-y-5">
          <div className="flex flex-col items-center text-center space-y-3 pt-1">
            <div>
              <CoverageRing covered={coveredCount} total={totalSkills} />
              <p className="text-xs text-[var(--text-secondary)]">{t.landing.statCovered}</p>
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-semibold leading-snug tracking-[-0.015em] text-[var(--text-primary)]">
                {pick(snapshot.profile.specialtyName)}
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {snapshot.profile.specialtyCode} · {pick(snapshot.profile.qualificationName)}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {pick(snapshot.profile.region)} · {formatDisplayDate(snapshot.profile.capturedOn)}
              </p>
            </div>
          </div>

          {/* 4 Honest Coverage Status Tiles (including Review) */}
          <div className="pt-1">
            <div className="grid grid-cols-2 gap-2.5">
              {statusTiles.map((tile) => {
                const Icon = tile.icon
                const tileInner = (
                  <>
                    <span
                      className={cn(
                        'mx-auto inline-flex h-7 w-7 items-center justify-center rounded-full',
                        tile.iconWrapClass
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="text-lg font-bold font-mono-data text-[var(--text-primary)] leading-tight">
                      {tile.count}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">{tile.label}</div>
                  </>
                )

                if (tile.count === 0) {
                  return (
                    <div
                      key={tile.status}
                      className="rounded-xl border border-transparent bg-[var(--surface-canvas)] p-3 text-center space-y-1 opacity-55"
                    >
                      {tileInner}
                    </div>
                  )
                }

                return (
                  <button
                    key={tile.status}
                    id={`overview-status-${tile.status}`}
                    type="button"
                    onClick={() => openStatusModal(tile.status)}
                    aria-label={`${tile.label}: ${tile.count}`}
                    className="group relative rounded-xl border border-[var(--border-subtle)]/75 bg-[var(--surface-canvas)] p-3 text-center space-y-1 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]/65 cursor-pointer"
                  >
                    {tileInner}
                  </button>
                )
              })}
            </div>
          </div>
          {unassessed > 0 && <p className="text-xs">{t.statuses.unassessed} · {unassessed}</p>}
        </Card>

        {/* RIGHT COLUMN (8 cols): Featured Modules Panel + Route A & Route B */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Featured Modules Panel */}
          <section className="rounded-[24px] bg-[var(--surface-featured)] p-5 sm:p-6 text-white [box-shadow:var(--shadow-card)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em]">
                {t.roles.modulesHeading}
              </h2>
              {snapshot.modules.some((m) => m.origin === 'example') && (
                <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/80">
                  {t.statuses.example}
                </span>
              )}
            </div>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,195px),1fr))] gap-3.5">
              {snapshot.modules.map((mod, idx) => {
                const modMatches = report.curriculum.byModule.filter(
                  (m) => m.moduleId === mod.id && snapshot.analysis?.skills.get(m.conceptId)?.market
                )
                const modCovered = modMatches.filter((m) => m.status === 'covered').length
                const modGaps = modMatches.filter((m) => m.status === 'gap').length
                const modTotal = Math.max(1, modMatches.length)

                return (
                  <article
                    key={mod.id}
                    className="group relative min-w-0 rounded-2xl border border-transparent bg-[var(--surface-card)] text-[var(--text-primary)] p-4 flex flex-col justify-between gap-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-canvas)] has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-[var(--accent)] has-[button:focus-visible]:outline-offset-2"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block font-mono-data text-[11px] font-medium text-[var(--text-muted)]">
                          M{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenModule(mod.id)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)] cursor-pointer focus-visible:outline-none after:absolute after:inset-0 after:rounded-2xl"
                        >
                          <span className="sr-only">{locale === 'kk' ? 'Ашу' : 'Открыть'}</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                      <h3 className="text-sm font-semibold leading-snug text-[var(--text-primary)] [overflow-wrap:anywhere]">
                        {mod.title}
                      </h3>
                    </div>

                    <div className="space-y-2">
                      <HatchedBar
                        percent={(modCovered / modTotal) * 100}
                        height="sm"
                        fillClassName="bg-[var(--status-covered-dot)]"
                      />
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[var(--status-gap-text)] font-medium whitespace-nowrap">
                          {formatGapsCount(modGaps, locale)}
                        </span>
                        <span className="font-mono-data font-medium text-[var(--text-secondary)] whitespace-nowrap">
                          {modCovered} / {modMatches.length}
                        </span>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          {/* Bottom Split: Route A (Priority Gap) + Route B (Defense PLC) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            {/* Route A: Priority Data-Backed Skill */}
            {!priorityDemand ? (
              <Card className="md:col-span-7 p-5 text-sm text-[var(--text-secondary)]">
                <p>{i.none}</p>
                <p className="mt-2">{selection.reason === 'Нет рыночных навыков' ? i.noMarket :
                  selection.reason && !['no-candidate', 'Нет обоснованной автоматической рекомендации'].includes(selection.reason)
                    ? selection.reason : i.unavailableReason}</p>
              </Card>
            ) : (
              <Card className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-[var(--accent-text)] mr-1">
                        {t.methodologistAi.priorityEyebrow}
                      </span>
                      {archivedOnly && (
                        <Badge tone="archive">{i.historical}</Badge>
                      )}
                      {priorityDemand.agencyCount > 0 && (
                        <Badge tone="agency">{t.statuses.agency}</Badge>
                      )}
                    </div>
                    <span className="text-xs font-mono-data text-[var(--text-muted)]">
                      {priorityDemand.rank && `${i.rank} №${priorityDemand.rank}`}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                      {locale === 'kk'
                        ? priorityDemand.concept.labelKk
                        : priorityDemand.concept.canonicalLabel}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {priorityRec?.excerpt ?? priorityRec?.reason}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
                    <div>
                      <span className="text-[var(--text-muted)]">
                        {locale === 'kk' ? 'Мақсатты модуль' : 'Куда добавить'}
                      </span>
                      <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                        {priorityRec?.place.moduleId
                          ? snapshot.analysis?.modules.get(priorityRec.place.moduleId)?.title
                          : i.choose}
                      </p>
                    </div>
                    <div>
                      <span className="text-[var(--text-muted)]">{i.verified}</span>
                      <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                        <span className="font-mono-data font-semibold">
                          {priorityDemand.directCount}
                        </span>{' '}
                        <span className="font-normal text-[var(--text-secondary)]">
                          {priorityDemand.activeEmployers > 0 &&
                            `(${i.active} ${priorityDemand.activeEmployers}) · `}
                          {priorityDemand.activeEmployers === 0 && '· '}
                          {formatVacanciesCount(priorityDemand.uniqueVacancies.length, locale)}
                        </span>
                      </p>
                    </div>
                  </div>
                  {priorityDemand.activeEmployers === 0 && (
                    <p className="text-xs text-[var(--text-muted)]">{i.noActive}</p>
                  )}
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="ink"
                      size="sm"
                      onClick={() => onOpenCurriculumEdit(priorityDemand.concept.conceptId, 'automatic')}
                    >
                      {i.seeEdit}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        onOpenStandTask(priorityDemand.concept.conceptId, 'automatic')
                      }
                    >
                      <span>{t.overview.openRecommendation}</span>
                    </Button>
                  </div>

                  <div>
                    <button
                      type="button"
                      id="inspect-priority"
                      onClick={() => onInspectInAnalyst(priorityDemand.concept.conceptId, 'inspect-priority')}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                    >
                      {t.overview.openEvidence}
                    </button>
                  </div>
                </div>
              </Card>
            )}

            {/* Route B: Separate Defense PLC Scenario */}
            <section
              aria-labelledby="defense-plc-heading"
              className="md:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-sky)] p-5 sm:p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    id="defense-plc-heading"
                    className="text-lg font-semibold leading-snug tracking-[-0.015em] text-[var(--text-primary)]"
                  >
                    {defense.card?.label ?? i.defense}
                  </h2>
                </div>

                <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)] text-xs">
                  <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                    <span>{i.verified}</span>
                    <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                      {defenseCounts?.verifiedEmployers ?? 0}
                    </span>
                  </div>
                  {defenseCounts && (
                    <p className="text-[var(--text-secondary)]">
                      {i.groups} · {defenseCounts.groups}
                    </p>
                  )}
                  <p className="leading-relaxed text-[var(--text-muted)]">{defenseState}</p>
                </div>
              </div>

              <div className="pt-1">
                <Button
                  variant="surface"
                  size="sm"
                  className="w-full"
                  onClick={() => onOpenStandTask(defense.conceptId, 'defense')}
                >
                  <span>{i.defense}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Quiet Compact Transparency Footer (INT-02 full corpus breakdown on demand) */}
      <footer className="pt-3 border-t border-[var(--border-subtle)]/80 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <details className="group min-w-0 flex-1">
            <summary className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 cursor-pointer select-none text-[var(--text-secondary)] hover:text-[var(--text-primary)] list-none [&::-webkit-details-marker]:hidden">
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-open:rotate-90"
                aria-hidden="true"
              />
              <span>{t.overview.corpusSummary}</span>
              <span className="text-[var(--text-muted)]">
                · {t.overview.kpiPublications} {kpis.publicationsCount} · {t.overview.kpiEmployers}{' '}
                {kpis.employersCount}
              </span>
            </summary>
            <div className="mt-2 space-y-1 pl-5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              <p>
                {t.statuses.active} {kpis.activeVacancies} · {t.statuses.archived}{' '}
                {kpis.archivedVacancies} · {t.statuses.suspended} {all.byStatus.suspended} ·{' '}
                {i.direct}: {all.direct}
              </p>
              <p>
                {i.actions}: {t.overview.kpiPublications} {selected.publications} ·{' '}
                {t.overview.kpiEmployers} {selected.publishers} · {i.verified}{' '}
                {selected.verifiedEmployers} ({i.active} {selected.activeEmployers}) · {i.pairs} ·{' '}
                {report.curriculum.completed} · {i.pedagogy}{' '}
                {report.curriculum.byConcept.filter((x) => !x.market).length}
              </p>
            </div>
          </details>
          <button
            type="button"
            onClick={onOpenSources}
            className="font-medium text-[var(--accent-text)] hover:underline cursor-pointer shrink-0"
          >
            {t.roles.tabSources} ({kpis.publicationsCount + kpis.reviewsCount}) →
          </button>
        </div>
      </footer>

      <Dialog
        open={modalStatus !== null}
        onOpenChange={(open) => {
          if (!open) {
            setModalStatus(null)
            setModalModuleId(null)
            setSelectedModalSkillId(null)
          }
        }}
      >
        <DialogContent
          closeLabel={t.sources.closeDialog}
          className="w-[min(94vw,56rem)] p-0"
          restoreFocus={() => {
            const status = returnStatusRef.current
            if (!status) return
            document.getElementById(`overview-status-${status}`)?.focus({ preventScroll: true })
          }}
        >
          {selectedModalDemand ? (
            <div>
              <div className="px-5 py-3 sm:px-6 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/75 pr-12">
                <button
                  type="button"
                  onClick={() => setSelectedModalSkillId(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.overview.backToStatusList}</span>
                </button>
              </div>
              <SkillDetailPanel
                snapshot={snapshot}
                demand={selectedModalDemand}
                inDialog
                onOpenRecommendation={(conceptId) => {
                  const route = resolveEditRoute(conceptId) ?? 'automatic'
                  setModalStatus(null)
                  setSelectedModalSkillId(null)
                  onOpenCurriculumEdit(conceptId, route)
                }}
              />
            </div>
          ) : modalStatus ? (
            <div>
              <DialogHeader className="p-5 sm:p-6 pr-12 border-b border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <DialogTitle>{t.statuses[modalStatus]}</DialogTitle>
                  <CoverageBadge status={modalStatus} />
                  <span className="font-mono-data text-xs text-[var(--text-muted)]">
                    {statusRows.length}
                  </span>
                </div>
                <DialogDescription>{t.overview.statusModalHint}</DialogDescription>
              </DialogHeader>

              <ul className="divide-y divide-[var(--border-subtle)]">
                {statusRows.map((row) => {
                  const skillLabel =
                    locale === 'kk' ? row.concept.labelKk : row.concept.canonicalLabel
                  const editRoute = resolveEditRoute(row.concept.conceptId)
                  const matchingModules = report.curriculum.byModule
                    .filter(
                      (m) => m.conceptId === row.concept.conceptId && m.status === modalStatus
                    )
                    .map((m) => snapshot.analysis?.modules.get(m.moduleId)?.title)
                    .filter((title): title is string => Boolean(title))
                  const recModuleTitle =
                    editRoute === 'automatic' && priorityRec?.place.moduleId
                      ? snapshot.analysis?.modules.get(priorityRec.place.moduleId)?.title
                      : editRoute === 'defense' && defense.card?.place.moduleId
                        ? snapshot.analysis?.modules.get(defense.card.place.moduleId)?.title
                        : undefined
                  const moduleSummary =
                    matchingModules.length > 0
                      ? matchingModules.join(' · ')
                      : recModuleTitle

                  return (
                    <li
                      key={row.concept.conceptId}
                      className="flex flex-col gap-2 px-5 py-3.5 sm:px-6 sm:flex-row sm:items-center sm:justify-between hover:bg-[var(--surface-subtle)]/40 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedModalSkillId(row.concept.conceptId)}
                        className="min-w-0 flex-1 text-left space-y-1 cursor-pointer group"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                            {row.rank ? `№${row.rank} · ` : '— '}
                            {skillLabel}
                          </span>
                          <ChevronRight
                            className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent-text)]"
                            aria-hidden="true"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--text-muted)]">
                          <span>
                            {i.verified}:{' '}
                            <strong className="font-mono-data font-medium text-[var(--text-secondary)]">
                              {row.directCount}
                            </strong>
                          </span>
                          <span>
                            {i.groups}:{' '}
                            <strong className="font-mono-data font-medium text-[var(--text-secondary)]">
                              {row.uniqueVacancies.length}
                            </strong>
                          </span>
                          {moduleSummary && <span>{moduleSummary}</span>}
                        </div>
                      </button>

                      {editRoute && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="shrink-0 self-start sm:self-center"
                          onClick={() => {
                            setModalStatus(null)
                            setSelectedModalSkillId(null)
                            onOpenCurriculumEdit(row.concept.conceptId, editRoute)
                          }}
                        >
                          <span>{t.overview.openEditShort}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
