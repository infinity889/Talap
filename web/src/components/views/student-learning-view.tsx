import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  PanelRightOpen,
  Sparkles,
  Wrench
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import { download, handout } from '../../lib/materials'
import type { ResumePlanResult, ResumePlanStep } from '../../lib/resume-plan'
import {
  buildDefaultStudentPlan,
  getStudentStandTasks,
  type StudentStandTaskItem,
  type StudyCalendarEvent
} from '../../lib/student-tutor'
import type { CurriculumModule, TalapSnapshot, UserProfile } from '../../types/talap'
import { HatchedBar } from '../shared/hatched-bar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '../ui/dialog'
import { Badge, Button, Card } from '../ui/primitives'
import { SkillDetailPanel } from './skill-detail-panel'
import { StudentAiAssistant, type ExternalTutorPrompt } from './student-ai-assistant'
import { StudentLearningCalendar } from './student-learning-calendar'

interface StudentLearningViewProps {
  readonly snapshot: TalapSnapshot
  readonly userProfile: UserProfile
  readonly plan: ResumePlanResult | null
  readonly doneStepIds: readonly string[]
  readonly calendarEvents: readonly StudyCalendarEvent[]
  readonly onToggleStep: (stepId: string) => void
  readonly onAddCalendarEvent: (date: string, title: string, time?: string) => void
  readonly onToggleCustomCalendarEvent: (eventId: string) => void
  readonly onDeleteCalendarEvent: (eventId: string) => void
  readonly onGoToResumePlan: () => void
}

type StudentTileKey = 'matched' | 'in-plan' | 'gaps' | 'completed'

function pluralStepsRu(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} шаг`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} шага`
  return `${count} шагов`
}

function StudentProgressRing({
  completed,
  total
}: {
  readonly completed: number
  readonly total: number
}) {
  const ratio = total > 0 ? Math.min(1, completed / total) : 0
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
          {completed}
        </span>
        <span className="text-xs font-mono-data text-[var(--text-muted)]">/{total}</span>
      </div>
    </div>
  )
}

export function StudentLearningView({
  snapshot,
  userProfile,
  plan,
  doneStepIds,
  calendarEvents,
  onToggleStep,
  onAddCalendarEvent,
  onToggleCustomCalendarEvent,
  onDeleteCalendarEvent,
  onGoToResumePlan
}: StudentLearningViewProps) {
  const { locale, t, pick } = useI18n()
  const sl = t.studentLearning
  const hasPersonalPlan = plan !== null

  const activePlan = useMemo(
    () => plan ?? buildDefaultStudentPlan(snapshot, locale, 'practice'),
    [plan, snapshot, locale]
  )

  const demandRows = useMemo(
    () => computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale),
    [snapshot, locale]
  )
  const demandById = useMemo(
    () => new Map(demandRows.map((row) => [row.concept.conceptId, row])),
    [demandRows]
  )
  const standTasks = useMemo(() => getStudentStandTasks(snapshot, locale), [snapshot, locale])

  const doneSet = useMemo(() => new Set(doneStepIds), [doneStepIds])
  const completedCount = activePlan.steps.filter((s) => doneSet.has(s.id)).length
  const remainingSteps = activePlan.steps.filter((s) => !doneSet.has(s.id))
  const focusStep: ResumePlanStep | undefined = remainingSteps[0] ?? activePlan.steps[0]
  const focusIndex = focusStep ? activePlan.steps.findIndex((s) => s.id === focusStep.id) : -1
  const focusDemand = focusStep ? demandById.get(focusStep.conceptId) ?? null : null
  const primaryStand: StudentStandTaskItem | undefined =
    (focusStep ? standTasks.find((s) => s.conceptId === focusStep.conceptId) : undefined) ??
    standTasks[0]

  // Modals & AI Panel state (open by default on desktop >= 1024px, closed on compact viewports)
  const [aiOpen, setAiOpen] = useState(
    () => (typeof window === 'undefined' ? true : window.innerWidth >= 1024)
  )
  const [externalPrompt, setExternalPrompt] = useState<ExternalTutorPrompt | null>(null)
  const promptCounter = useRef(0)

  const [activeTileModal, setActiveTileModal] = useState<StudentTileKey | null>(null)
  const [activeModule, setActiveModule] = useState<CurriculumModule | null>(null)
  const [activeStand, setActiveStand] = useState<StudentStandTaskItem | null>(null)
  const [standChecked, setStandChecked] = useState<Record<string, number[]>>({})
  const [standNotice, setStandNotice] = useState('')
  const [inspectConceptId, setInspectConceptId] = useState<string | null>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const inspectedDemand = inspectConceptId ? demandById.get(inspectConceptId) ?? null : null

  // Close mobile AI drawer on Escape
  useEffect(() => {
    if (!aiOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && window.innerWidth < 1024) {
        setAiOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [aiOpen])

  function triggerAiPrompt(text: string, moduleId?: string) {
    promptCounter.current += 1
    setAiOpen(true)
    setExternalPrompt({ id: promptCounter.current, text, moduleId })
  }

  function openQuotes(conceptId: string, trigger?: HTMLElement | null) {
    if (trigger) returnFocusRef.current = trigger
    setInspectConceptId(conceptId)
  }

  function openStandByConcept(conceptId: string) {
    const found = standTasks.find((s) => s.conceptId === conceptId) ?? standTasks[0] ?? null
    if (found) {
      setStandNotice('')
      setActiveStand(found)
    }
  }

  function handleDownloadStandHandout(item: StudentStandTaskItem) {
    try {
      const checked = standChecked[item.conceptId] ?? []
      const md = handout(item.task, checked, t)
      download(md, 'talap-student-practice.md')
      setStandNotice(t.workflow.ready)
    } catch {
      setStandNotice(t.workflow.failed)
    }
  }

  const statusTiles: {
    readonly key: StudentTileKey
    readonly count: number
    readonly label: string
    readonly icon: typeof CheckCircle2
    readonly iconWrapClass: string
  }[] = [
    {
      key: 'matched',
      count: activePlan.matched.length,
      label: sl.tileMatched,
      icon: CheckCircle2,
      iconWrapClass: 'bg-[var(--status-covered-bg)] text-[var(--status-covered-text)]'
    },
    {
      key: 'in-plan',
      count: remainingSteps.length,
      label: sl.tileInPlan,
      icon: Clock,
      iconWrapClass: 'bg-[var(--status-partial-bg)] text-[var(--status-partial-text)]'
    },
    {
      key: 'gaps',
      count: activePlan.gaps.length,
      label: sl.tileGaps,
      icon: AlertCircle,
      iconWrapClass: 'bg-[var(--status-gap-bg)] text-[var(--status-gap-text)]'
    },
    {
      key: 'completed',
      count: completedCount,
      label: sl.tileCompleted,
      icon: BookOpen,
      iconWrapClass: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
    }
  ]

  const goalLabel =
    activePlan.targetGoal === 'practice'
      ? t.resumePlan.targetPractice
      : t.resumePlan.targetInternship

  return (
    <div className="space-y-4">
      {/* Top Action Strip (mirrors Photo 1 "Настроить мой план" pill + right AI toggle) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onGoToResumePlan}>
            {hasPersonalPlan ? sl.updatePlanAction : sl.buildPlanAction}
          </Button>
          {!hasPersonalPlan && (
            <span className="text-xs text-[var(--text-muted)] max-w-[60ch]">
              {sl.noPlanBanner}
            </span>
          )}
        </div>

        {!aiOpen && (
          <Button
            variant="ink"
            size="sm"
            onClick={() => setAiOpen(true)}
            aria-label={sl.aiToggleOpen}
          >
            <PanelRightOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{sl.aiPanelTitle}</span>
          </Button>
        )}
      </div>

      {/* Main Workspace + Right Docked AI Assistant */}
      <div className="flex items-start gap-5">
        {/* Left/Center Student Learning Workspace */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Bento Grid modeled directly on Photo 1 adapted for the Student */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN (4 cols): Student Progress Ring + 4 Interactive Tiles */}
            <Card className="xl:col-span-4 p-6 space-y-5">
              <div className="flex flex-col items-center text-center space-y-3 pt-1">
                <div>
                  <StudentProgressRing
                    completed={completedCount}
                    total={Math.max(1, activePlan.steps.length)}
                  />
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {hasPersonalPlan ? sl.ringCaption : sl.ringCaptionDefault}
                  </p>
                </div>
                <div className="space-y-1">
                  <h1 className="text-lg font-semibold leading-snug tracking-[-0.015em] text-[var(--text-primary)]">
                    {pick(snapshot.profile.specialtyName)}
                  </h1>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {snapshot.profile.specialtyCode} · {pick(snapshot.profile.qualificationName)}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {userProfile.name} · {goalLabel}
                  </p>
                </div>
              </div>

              {/* 4 Honest Student Progress Tiles */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {statusTiles.map((tile) => {
                  const Icon = tile.icon
                  const inner = (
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
                        key={tile.key}
                        className="rounded-xl bg-[var(--surface-canvas)] p-3 text-center space-y-1 opacity-65"
                      >
                        {inner}
                      </div>
                    )
                  }

                  return (
                    <button
                      key={tile.key}
                      type="button"
                      onClick={() => setActiveTileModal(tile.key)}
                      aria-label={`${tile.label}: ${tile.count}`}
                      className="rounded-xl border border-transparent bg-[var(--surface-canvas)] p-3 text-center space-y-1 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]/55 cursor-pointer"
                    >
                      {inner}
                    </button>
                  )
                })}
              </div>
            </Card>

            {/* RIGHT COLUMN (8 cols): Dark Featured Modules Panel + Focus Lesson & Stand Card */}
            <div className="xl:col-span-8 space-y-5 min-w-0">
              {/* Dark Monochrome Featured Panel (Photo 1 signature card) */}
              <section className="rounded-[24px] bg-[var(--surface-featured)] p-5 sm:p-6 text-white [box-shadow:var(--shadow-card)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em]">
                      {sl.modulesHeading}
                    </h2>
                    <p className="text-xs text-white/80 mt-0.5">
                      {sl.modulesSubtitle} · {snapshot.modules.length} · {goalLabel}
                    </p>
                  </div>
                  {primaryStand && (
                    <button
                      type="button"
                      onClick={() => {
                        setStandNotice('')
                        setActiveStand(primaryStand)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs sm:text-sm font-medium text-[#111827] hover:bg-white/90 transition-colors cursor-pointer shrink-0"
                    >
                      <span>{sl.practiceAction}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {snapshot.modules.map((mod, idx) => {
                    const modSteps = activePlan.steps.filter((s) => s.moduleId === mod.id)
                    const modStepsDone = modSteps.filter((s) => doneSet.has(s.id)).length
                    const totalMetric = modSteps.length > 0 ? modSteps.length : mod.outcomes.length
                    const doneMetric = modSteps.length > 0 ? modStepsDone : 0
                    const pct = totalMetric > 0 ? (doneMetric / totalMetric) * 100 : 0
                    const badgeTone =
                      modSteps.length === 0
                        ? 'neutral'
                        : modStepsDone === modSteps.length
                          ? 'covered'
                          : 'partial'
                    const badgeText =
                      modSteps.length === 0
                        ? sl.moduleBaseBadge
                        : modStepsDone === modSteps.length
                          ? sl.moduleDoneBadge
                          : sl.moduleInPlanBadge

                    return (
                      <div
                        key={mod.id}
                        className="relative rounded-2xl bg-[var(--surface-card)] text-[var(--text-primary)] p-4 flex flex-col justify-between gap-3 transition-colors hover:bg-[var(--surface-canvas)]"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <Badge tone={badgeTone}>{badgeText}</Badge>
                            <span className="font-mono-data text-[11px] text-[var(--text-muted)]">
                              M{idx + 1}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold leading-snug text-[var(--text-primary)]">
                            {mod.title}
                          </h3>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[var(--text-muted)]">{sl.moduleStepsDone}</span>
                            <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                              {doneMetric} / {totalMetric}
                            </span>
                          </div>
                          <HatchedBar
                            percent={pct}
                            height="sm"
                            fillClassName="bg-[var(--status-covered-dot)]"
                          />
                          <div className="flex items-center justify-between pt-1 text-xs">
                            <span className="text-[var(--text-muted)] font-medium">
                              {modSteps.length > 0
                                ? locale === 'kk'
                                  ? `${modSteps.length} қадам`
                                  : pluralStepsRu(modSteps.length)
                                : sl.moduleNoSteps}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveModule(mod)}
                              className="inline-flex items-center gap-1 font-medium text-[var(--accent-text)] hover:underline cursor-pointer after:absolute after:inset-0 after:rounded-2xl"
                            >
                              <span>{sl.moduleStudyAction}</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* Bottom Split: Current Focus Step (7 cols) + Stand Practice (5 cols) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                {/* Current Focus Lesson Card */}
                <Card className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                  {focusStep ? (
                    <>
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={doneSet.has(focusStep.id) ? 'covered' : 'partial'}>
                              {doneSet.has(focusStep.id) ? sl.focusDoneBadge : sl.focusStepBadge}
                            </Badge>
                            {focusStep.hasStandTask && (
                              <Badge tone="covered">{t.resumePlan.hasStandPractice}</Badge>
                            )}
                          </div>
                          <span className="text-xs font-mono-data text-[var(--text-muted)]">
                            {t.onboarding.stepPrefix} {focusIndex + 1} / {activePlan.steps.length}
                          </span>
                        </div>

                        <div>
                          <h2 className="text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                            {focusStep.title}
                          </h2>
                          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {focusStep.rationale}
                          </p>
                          {focusStep.actionHint && (
                            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                              {focusStep.actionHint}
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
                          <div>
                            <span className="text-[var(--text-muted)]">{sl.focusTargetModule}</span>
                            <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                              {focusStep.moduleTitle ?? snapshot.modules[0]?.title}
                            </p>
                          </div>
                          <div>
                            <span className="text-[var(--text-muted)]">{sl.focusMarketDemand}</span>
                            <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                              <span className="font-mono-data font-semibold">
                                {focusDemand?.directCount ?? 0}
                              </span>{' '}
                              <span className="font-normal text-[var(--text-secondary)]">
                                {t.integration.verified.toLowerCase()} ·{' '}
                                {focusDemand?.uniqueVacancies.length ?? 0}{' '}
                                {t.integration.groups.toLowerCase()}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          variant="ink"
                          size="sm"
                          onClick={() => onToggleStep(focusStep.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {doneSet.has(focusStep.id) ? sl.unmarkStepDone : sl.markStepDone}
                          </span>
                        </Button>
                        {focusStep.hasStandTask && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openStandByConcept(focusStep.conceptId)}
                          >
                            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{sl.openStandCard}</span>
                          </Button>
                        )}
                        {focusDemand && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => openQuotes(focusStep.conceptId, e.currentTarget)}
                          >
                            <span>{t.resumePlan.openQuotes}</span>
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            triggerAiPrompt(
                              locale === 'kk'
                                ? `«${focusStep.title}» қадамын түсіндіріп, оны меңгеру тәртібін көрсет`
                                : `Объясни шаг «${focusStep.title}» и подскажи, как лучше его освоить`,
                              focusStep.moduleId
                            )
                          }
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{sl.askAiAboutStep}</span>
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                        {sl.focusTitleFallback}
                      </h2>
                      <p className="text-sm text-[var(--text-secondary)]">{sl.focusAllDoneDesc}</p>
                    </div>
                  )}
                </Card>

                {/* Right Tinted Stand Practice Card (Photo 1 secondary card) */}
                <section
                  aria-labelledby="student-stand-card-heading"
                  className="md:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-sky)] p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--accent-text)]">
                        {sl.practiceHeading}
                      </span>
                      {primaryStand && (
                        <span className="font-mono-data text-[var(--text-muted)]">
                          {sl.practiceStepsCount}: {primaryStand.task.steps.length}
                        </span>
                      )}
                    </div>

                    <h2
                      id="student-stand-card-heading"
                      className="text-lg font-semibold leading-snug text-[var(--text-primary)]"
                    >
                      {primaryStand ? primaryStand.label : sl.practiceHeading}
                    </h2>

                    {primaryStand && (
                      <div className="space-y-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        <p>{primaryStand.task.goal}</p>
                        <p className="text-[var(--text-muted)]">
                          {sl.practiceEquipmentCount}: {primaryStand.task.equipment.length} ·{' '}
                          {sl.practiceSubtitle}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-1">
                    {primaryStand && (
                      <Button
                        variant="surface"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          setStandNotice('')
                          setActiveStand(primaryStand)
                        }}
                      >
                        <span>{sl.openStandCard}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        triggerAiPrompt(
                          locale === 'kk'
                            ? `«${primaryStand?.label ?? sl.practiceHeading}» стенд тапсырмасына дайындалуға көмектес`
                            : `Помоги подготовиться к практическому заданию на стенде: «${primaryStand?.label ?? sl.practiceHeading}»`,
                          primaryStand?.moduleId
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{sl.practiceAskAi}</span>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </div>

          {/* Study Calendar Section */}
          <StudentLearningCalendar
            events={calendarEvents}
            doneStepIds={doneStepIds}
            onToggleStep={onToggleStep}
            onAddEvent={onAddCalendarEvent}
            onToggleCustomEvent={onToggleCustomCalendarEvent}
            onDeleteEvent={onDeleteCalendarEvent}
            onOpenStandTask={openStandByConcept}
            onAskAi={(prompt, moduleId) => triggerAiPrompt(prompt, moduleId)}
          />
        </div>

        {/* Right Docked AI Assistant Panel (Desktop >= lg: sticky right pane; Mobile < lg: slide-over drawer) */}
        {aiOpen && (
          <>
            {/* Mobile Backdrop */}
            <div
              className="fixed inset-0 z-40 bg-black/45 lg:hidden"
              aria-hidden="true"
              onClick={() => setAiOpen(false)}
            />
            <div
              className={cn(
                'fixed inset-y-3 right-3 z-50 w-[min(92vw,376px)] lg:static lg:z-auto lg:w-[356px] xl:w-[380px] shrink-0 lg:sticky lg:top-[5.25rem]'
              )}
            >
              <StudentAiAssistant
                snapshot={snapshot}
                userProfile={userProfile}
                plan={activePlan}
                doneStepIds={doneStepIds}
                open={aiOpen}
                onClose={() => setAiOpen(false)}
                externalPrompt={externalPrompt}
                onInspectConcept={(conceptId) => openQuotes(conceptId)}
              />
            </div>
          </>
        )}
      </div>

      {/* Module Study Dialog */}
      <Dialog open={activeModule !== null} onOpenChange={(open) => !open && setActiveModule(null)}>
        <DialogContent closeLabel={t.sources.closeDialog} className="w-[min(94vw,46rem)] p-0">
          {activeModule && (
            <div>
              <DialogHeader className="p-5 sm:p-6 pr-12 border-b border-[var(--border-subtle)]">
                <DialogTitle>{activeModule.title}</DialogTitle>
                <DialogDescription>
                  {activeModule.specialtyCode} · {activeModule.qualificationCode}
                </DialogDescription>
              </DialogHeader>

              <div className="p-5 sm:p-6 space-y-5">
                {/* Student's Plan Steps inside this module */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    {sl.moduleModalPlanSteps}
                  </h3>
                  {activePlan.steps.filter((s) => s.moduleId === activeModule.id).length === 0 ? (
                    <p className="text-xs text-[var(--text-secondary)]">{sl.moduleModalNoSteps}</p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/60">
                      {activePlan.steps
                        .filter((s) => s.moduleId === activeModule.id)
                        .map((step) => {
                          const checked = doneSet.has(step.id)
                          return (
                            <li
                              key={step.id}
                              className="p-3.5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
                            >
                              <div className="space-y-1 min-w-0">
                                <label className="inline-flex items-start gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => onToggleStep(step.id)}
                                    className="mt-0.5 accent-[var(--accent)]"
                                  />
                                  <span
                                    className={cn(
                                      'text-sm font-semibold',
                                      checked
                                        ? 'line-through text-[var(--text-muted)]'
                                        : 'text-[var(--text-primary)]'
                                    )}
                                  >
                                    {step.title}
                                  </span>
                                </label>
                                <p className="text-xs text-[var(--text-secondary)] pl-6">
                                  {step.actionHint || step.rationale}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="shrink-0 self-start"
                                onClick={() => {
                                  const title = step.title
                                  const modId = activeModule.id
                                  setActiveModule(null)
                                  triggerAiPrompt(
                                    locale === 'kk'
                                      ? `«${title}» тақырыбын түсіндір`
                                      : `Объясни подробно тему «${title}»`,
                                    modId
                                  )
                                }}
                              >
                                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{sl.askAiAboutStep}</span>
                              </Button>
                            </li>
                          )
                        })}
                    </ul>
                  )}
                </div>

                {/* Module Learning Outcomes */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    {sl.moduleModalOutcomes}
                  </h3>
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {activeModule.outcomes.map((outcome) => (
                      <li key={outcome.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          {outcome.text}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {t.curriculum.criterionLabel}: {outcome.criterion}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                  <Button
                    variant="ink"
                    size="sm"
                    onClick={() => {
                      const modTitle = activeModule.title
                      const modId = activeModule.id
                      setActiveModule(null)
                      triggerAiPrompt(
                        locale === 'kk'
                          ? `«${modTitle}» модулі бойынша шағын білім тексеру өткіз`
                          : `Проведи мини-проверку знаний по модулю «${modTitle}»`,
                        modId
                      )
                    }}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{sl.aiQuickQuiz}</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Student-Only Stand Task Dialog (STRICTLY excludes teacher answer keys) */}
      <Dialog open={activeStand !== null} onOpenChange={(open) => !open && setActiveStand(null)}>
        <DialogContent closeLabel={t.sources.closeDialog} className="w-[min(94vw,46rem)] p-0">
          {activeStand && (
            <div>
              <DialogHeader className="p-5 sm:p-6 pr-12 border-b border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle>{activeStand.label}</DialogTitle>
                  <Badge tone="covered">{t.integration.student}</Badge>
                </div>
                <DialogDescription>{sl.standModalNotice}</DialogDescription>
              </DialogHeader>

              <div className="p-5 sm:p-6 space-y-5">
                {standTasks.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {standTasks.map((item) => (
                      <button
                        key={item.conceptId}
                        type="button"
                        onClick={() => {
                          setStandNotice('')
                          setActiveStand(item)
                        }}
                        className={cn(
                          'rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                          activeStand.conceptId === item.conceptId
                            ? 'border-[var(--ink-pill)] bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 space-y-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {activeStand.task.goal}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {activeStand.task.initial}
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    {t.recommendation.equipmentLabel}
                  </h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {activeStand.task.equipment.map((eq) => (
                      <li
                        key={eq}
                        className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-xs text-[var(--text-primary)]"
                      >
                        {eq}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    {t.recommendation.stepsLabel}
                  </h3>
                  <ol className="space-y-2">
                    {activeStand.task.steps.map((stepText, idx) => {
                      const list = standChecked[activeStand.conceptId] ?? []
                      const checked = list.includes(idx)
                      return (
                        <li
                          key={stepText}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3"
                        >
                          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-primary)] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                setStandChecked((prev) => {
                                  const curr = prev[activeStand.conceptId] ?? []
                                  return {
                                    ...prev,
                                    [activeStand.conceptId]: e.target.checked
                                      ? [...curr, idx]
                                      : curr.filter((x) => x !== idx)
                                  }
                                })
                              }}
                              className="mt-0.5 accent-[var(--accent)]"
                            />
                            <span className={checked ? 'line-through text-[var(--text-muted)]' : ''}>
                              {idx + 1}. {stepText}
                            </span>
                          </label>
                        </li>
                      )
                    })}
                  </ol>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {t.recommendation.artifactLabel}
                    </span>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {activeStand.task.deliverable}
                    </p>
                  </div>
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {t.integration.rubric}
                    </span>
                    <p className="mt-1 text-[var(--text-secondary)]">{activeStand.task.pass}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                  <div>
                    {standNotice && (
                      <span role="status" className="text-xs text-[var(--text-secondary)]">
                        {standNotice}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadStandHandout(activeStand)}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{sl.standDownloadHandout}</span>
                    </Button>
                    <Button
                      variant="ink"
                      size="sm"
                      onClick={() => {
                        const label = activeStand.label
                        const modId = activeStand.moduleId
                        setActiveStand(null)
                        triggerAiPrompt(
                          locale === 'kk'
                            ? `«${label}» стенд тапсырмасын орындауға дайындалуға көмектес`
                            : `Помоги подготовиться к стендовому заданию «${label}»`,
                          modId
                        )
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{sl.askAiAboutStep}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Status Tile Detail Dialog */}
      <Dialog
        open={activeTileModal !== null}
        onOpenChange={(open) => !open && setActiveTileModal(null)}
      >
        <DialogContent closeLabel={t.sources.closeDialog} className="w-[min(94vw,42rem)] p-0">
          {activeTileModal && (
            <div>
              <DialogHeader className="p-5 sm:p-6 pr-12 border-b border-[var(--border-subtle)]">
                <DialogTitle>
                  {activeTileModal === 'matched'
                    ? sl.statusModalTitleMatched
                    : activeTileModal === 'in-plan'
                      ? sl.statusModalTitleInPlan
                      : activeTileModal === 'gaps'
                        ? sl.statusModalTitleGaps
                        : sl.statusModalTitleCompleted}
                </DialogTitle>
              </DialogHeader>

              <div className="p-5 sm:p-6">
                {activeTileModal === 'matched' && (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {activePlan.matched.map((item) => (
                      <li
                        key={item.conceptId}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            {item.rank ? `№${item.rank} · ` : ''}
                            {item.label}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] truncate">
                            {item.matchedSnippet}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTileModal(null)
                            openQuotes(item.conceptId)
                          }}
                          className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer shrink-0"
                        >
                          {t.resumePlan.openQuotes}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {(activeTileModal === 'in-plan' || activeTileModal === 'completed') && (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {(activeTileModal === 'in-plan'
                      ? remainingSteps
                      : activePlan.steps.filter((s) => doneSet.has(s.id))
                    ).map((step) => {
                      const checked = doneSet.has(step.id)
                      return (
                        <li
                          key={step.id}
                          className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                        >
                          <label className="flex items-start gap-2.5 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleStep(step.id)}
                              className="mt-1 accent-[var(--accent)]"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--text-primary)]">
                                {step.title}
                              </p>
                              {step.moduleTitle && (
                                <p className="text-xs text-[var(--text-muted)]">
                                  {step.moduleTitle}
                                </p>
                              )}
                            </div>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTileModal(null)
                              openQuotes(step.conceptId)
                            }}
                            className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer shrink-0"
                          >
                            {t.resumePlan.openQuotes}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {activeTileModal === 'gaps' && (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {activePlan.gaps.slice(0, 12).map((gap) => (
                      <li
                        key={gap.conceptId}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            {gap.rank ? `№${gap.rank} · ` : ''}
                            {gap.label}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {t.integration.verified}: {gap.directCount} · {t.integration.groups}:{' '}
                            {gap.vacancyCount}
                            {gap.moduleTitle ? ` · ${gap.moduleTitle}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTileModal(null)
                            openQuotes(gap.conceptId)
                          }}
                          className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer shrink-0"
                        >
                          {t.resumePlan.openQuotes}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Skill Quotes Modal */}
      <Dialog
        open={inspectedDemand !== null}
        onOpenChange={(open) => !open && setInspectConceptId(null)}
      >
        <DialogContent
          closeLabel={t.sources.closeDialog}
          className="w-[min(94vw,56rem)] p-0"
          restoreFocus={() => returnFocusRef.current?.focus({ preventScroll: true })}
        >
          {inspectedDemand && (
            <SkillDetailPanel snapshot={snapshot} demand={inspectedDemand} inDialog />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
