import { Sparkles } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LandingView } from './components/landing/landing-view'
import type { RegistrationPayload } from './components/landing/registration-card'
import { AppShell } from './components/layout/app-shell'
import { SnapshotUploadDialog } from './components/layout/snapshot-upload-dialog'
import { SourceProvider } from './components/shared/source-dialog'
import { CurriculumEditView } from './components/views/curriculum-edit-view'
import { DemandView } from './components/views/demand-view'
import { InstructorStandView } from './components/views/instructor-stand-view'
import {
  MethodologistAiAssistant,
  type ExternalMethodologistPrompt
} from './components/views/methodologist-ai-assistant'
import { MethodologistOverview } from './components/views/methodologist-overview'
import { WorkflowPlan } from './components/shared/workflow-plan'
import { makePlan, restorePlan, samePlan, type Choice, type SavedPlan, type Step } from './lib/workflow'
import { Button } from './components/ui/primitives'
import { OnboardingSetupView } from './components/views/onboarding-setup-view'
import { SourcesView } from './components/views/sources-view'
import { StudentLearningView } from './components/views/student-learning-view'
import { StudentResumeView } from './components/views/student-resume-view'
import { I18nProvider, useI18n } from './i18n/use-i18n'
import { moduleOptions } from './lib/materials'
import { loadSnapshot } from './lib/analysis-index'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS, programSummary } from './lib/demand'
import type { ResumePlanResult } from './lib/resume-plan'
import {
  buildDefaultStudentPlan,
  buildInitialStudySchedule,
  getStudentStandTasks,
  type StudyCalendarEvent
} from './lib/student-tutor'
import {
  clearStoredProfile,
  createDemoProfile,
  DEFAULT_TAB_BY_ROLE,
  loadStoredProfile,
  saveStoredProfile
} from './lib/user-profile'
import type { Mode } from './types/analysis'
import type {
  LandingMetrics,
  NavTab,
  TalapSnapshot,
  UserProfile,
  UserRole
} from './types/talap'

export function buildLandingMetrics(snapshot: TalapSnapshot, locale: 'ru' | 'kk'): LandingMetrics {
  const demandRows = snapshot.analysis
    ? computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
    : []
  const summary = programSummary(demandRows)

  const pack = snapshot.analysis?.pack
  const priorityCard = pack?.recommendation.card
  const priorityQuoteObj = priorityCard?.evidence.quotes[0]
  const priorityVacancy = priorityQuoteObj
    ? snapshot.vacancies.find((v) => v.id === priorityQuoteObj.sourceId)
    : undefined
  const priorityModule = priorityCard?.place.moduleId
    ? snapshot.modules.find((m) => m.id === priorityCard.place.moduleId)
    : undefined
  const defenseCard = pack?.recommendation.defense.card

  return {
    publications: snapshot.vacancies.length,
    organizations: snapshot.employers.length,
    skills: summary.total,
    modules: snapshot.modules.length,
    sourcesCount: snapshot.vacancies.length + snapshot.reviews.length,
    coveredSkills: summary.covered,
    gapSkills: summary.gap,
    reviewSkills: summary.review,
    partialSkills: summary.partial,
    unassessedSkills: summary.unassessed,
    specialtyCode: snapshot.profile.specialtyCode,
    specialtyName: snapshot.profile.specialtyName[locale],
    qualificationCode: snapshot.profile.qualificationCode,
    qualificationName: snapshot.profile.qualificationName[locale],
    regionName: snapshot.profile.region[locale],
    capturedOn: snapshot.profile.capturedOn,
    prioritySkillLabel: priorityCard?.label ?? '',
    hasAnalysis: Boolean(pack),
    priorityStatus: priorityVacancy?.status ?? null,
    priorityPublishedOn: priorityVacancy?.publishedOn ?? null,
    priorityModuleTitle: priorityModule?.title ?? '',
    priorityQuote: priorityVacancy && priorityQuoteObj ? priorityQuoteObj.quote : '',
    priorityVacancyId: priorityVacancy?.id ?? '',
    priorityEmployer: priorityVacancy?.employer ?? '',
    defenseSkillLabel: defenseCard?.label ?? ''
  }
}

function Workspace({
  snapshot,
  userProfile,
  onUpdateProfile,
  onSwitchRole,
  onSignOut,
  upload,
  reset
}: {
  snapshot: TalapSnapshot
  userProfile: UserProfile
  onUpdateProfile: (updater: (prev: UserProfile) => UserProfile) => void
  onSwitchRole: (role: UserRole) => void
  onSignOut: () => void
  upload: () => void
  reset: () => void
}) {
  const { locale, t } = useI18n()
  const { analysis } = snapshot
  const pack = analysis?.pack
  const report = pack?.recommendation
  const limited = !report
  const role = userProfile.role
  const canPlan = !limited && (role === 'methodologist' || role === 'instructor')
  const saved = canPlan ? userProfile.plans?.[role] : undefined
  const plan = pack && canPlan ? restorePlan(pack,role,saved) : undefined
  const stale = Boolean(saved && !plan) || Boolean(userProfile.needsReview)
  const [editing, setEditing] = useState(false)
  const [browse, setBrowse] = useState(false)
  const [previewDemand, setPreviewDemand] = useState(false)
  const needsOnboarding =
    canPlan && (editing || (!userProfile.isDemo && (!userProfile.onboardingCompleted || stale)))
  const [methodologistAiOpen, setMethodologistAiOpen] = useState(false)
  const [methodologistPrompt, setMethodologistPrompt] = useState<ExternalMethodologistPrompt | null>(null)
  const methodologistPromptCounter = useRef(0)

  const [tab, setTab] = useState<NavTab>(
    limited ? 'sources' : DEFAULT_TAB_BY_ROLE[userProfile.role]
  )
  const [id, select] = useState<string | null>(plan ? plan.concept : report?.selection.conceptId ?? null)
  const [mode, setMode] = useState<Mode>(plan?.mode ?? 'automatic')
  const [moduleId, setModuleId] = useState<string | null>(null)
  const filters = useState(DEFAULT_DEMAND_FILTERS)
  const [studentPlan, setStudentPlan] = useState<ResumePlanResult | null>(null)
  const [studentDoneIds, setStudentDoneIds] = useState<string[]>([])
  const [customCalendarEvents, setCustomCalendarEvents] = useState<StudyCalendarEvent[]>([])

  const studentStandTasks = useMemo(
    () => getStudentStandTasks(snapshot, locale),
    [snapshot, locale]
  )
  const effectiveStudentPlan = useMemo(
    () => studentPlan ?? buildDefaultStudentPlan(snapshot, locale, 'practice'),
    [studentPlan, snapshot, locale]
  )
  const studentCalendarEvents = useMemo(
    () => [
      ...buildInitialStudySchedule(effectiveStudentPlan, studentStandTasks, locale),
      ...customCalendarEvents
    ],
    [effectiveStudentPlan, studentStandTasks, locale, customCalendarEvents]
  )

  function handleStudentPlanGenerated(nextPlan: ResumePlanResult) {
    setStudentPlan(nextPlan)
    setStudentDoneIds([])
  }

  function handleToggleStudentStep(stepId: string) {
    setStudentDoneIds((prev) =>
      prev.includes(stepId) ? prev.filter((x) => x !== stepId) : [...prev, stepId]
    )
  }

  function handleAddCalendarEvent(date: string, title: string, time?: string) {
    setCustomCalendarEvents((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date,
        time,
        title,
        kind: 'custom',
        customDone: false
      }
    ])
  }

  function handleToggleCustomCalendarEvent(eventId: string) {
    setCustomCalendarEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, customDone: !ev.customDone } : ev))
    )
  }

  function handleDeleteCalendarEvent(eventId: string) {
    setCustomCalendarEvents((prev) => prev.filter((ev) => ev.id !== eventId))
  }

  const [origin, setOrigin] = useState<{
    tab: NavTab; skill: string | null; trigger: string
  } | null>(null)
  const [jump, setJump] = useState<{ target: string } | null>(null)

  // Resolve the one-shot request after the destination tab has mounted.
  useLayoutEffect(() => {
    if (!jump || jump.target === 'skill-quotes') {
      document.documentElement.scrollTop = 0
      return
    }
    const target = document.getElementById(jump.target) ?? document.querySelector('main h1')
    if (target instanceof HTMLElement) {
      if (!target.hasAttribute('tabindex') && target.tagName !== 'BUTTON') target.tabIndex = -1
      target.focus({ preventScroll: true })
      const header = document.querySelector('header')?.getBoundingClientRect().height ?? 0
      target.style.scrollMarginTop = `${header + 12}px`
      target.scrollIntoView?.({ block: 'center', behavior: 'instant' })
    }
  }, [tab, userProfile.role, jump])

  function handleSwitchRole(nextRole: UserRole) {
    if (limited) {
      setTab('sources')
      return
    }
    setJump(null)
    setOrigin(null)
    filters[1](DEFAULT_DEMAND_FILTERS)
    setModuleId(null)
    select(report.selection.conceptId)
    setMode('automatic')
    onSwitchRole(nextRole)
    setTab(DEFAULT_TAB_BY_ROLE[nextRole])
  }

  function handleSelectTab(nextTab: NavTab) {
    if (limited) {
      setTab('sources')
      return
    }
    if (previewDemand) {
      setPreviewDemand(false)
      setTab('gaps')
      setJump({target:'setup-demand'})
      return
    }
    if (needsOnboarding) return
    if (plan && !browse && nextTab === 'gaps' && !origin) {
      backToPlan()
      return
    }
    if (nextTab === 'gaps' && origin) {
      select(origin.skill)
      setTab(origin.tab)
      setJump({ target: origin.trigger })
      setOrigin(null)
      return
    }
    setJump(null)
    if (nextTab === 'curriculum-edit') {
      if (plan && !browse) {
        if (plan.concept) openCurriculumEdit(plan.concept,plan.mode)
        else openModule(plan.target)
        return
      }
      openCurriculumEdit(report.selection.conceptId ?? '', 'automatic')
      return
    }
    setTab(nextTab)
  }

  function resolveMode(skill: string, route?: Mode): Mode {
    if (route) return route
    if (report?.card?.conceptId === skill) return 'automatic'
    if (report?.manual?.card?.conceptId === skill) return 'manual'
    if (report?.defense.conceptId === skill) return 'defense'
    return 'automatic'
  }

  function inspectInAnalyst(skill: string, trigger: string) {
    setOrigin({ tab, skill: id, trigger })
    setJump({ target: 'skill-quotes' })
    select(skill)
    filters[1](DEFAULT_DEMAND_FILTERS)
    setTab('demand')
  }

  function openModule(target: string) {
    if (!pack) return
    const options = moduleOptions(pack, target)
    const single = options.length === 1 ? options[0] : undefined
    setJump(null)
    setModuleId(target)
    select(single?.card.conceptId ?? null)
    setMode(single?.mode ?? 'automatic')
    setTab('curriculum-edit')
  }

  function openCurriculumEdit(skill: string, route?: Mode) {
    setJump(null)
    setOrigin(null)
    setModuleId(null)
    select(skill || null)
    setMode(resolveMode(skill, route))
    setTab('curriculum-edit')
  }

  function openStandTask(skill: string, route?: Mode) {
    setJump(null)
    setOrigin(null)
    select(skill || null)
    setMode(resolveMode(skill, route))
    setTab('stand-tasks')
  }

  function openSources() {
    setJump(null)
    setTab('sources')
  }

  const sourcesCount = snapshot.vacancies.length + snapshot.reviews.length
  const atHome = tab === DEFAULT_TAB_BY_ROLE[role]
  const showingPlan = Boolean(plan && !browse && atHome)
  function savePlan(next: SavedPlan) {
    onUpdateProfile(prev => ({
      ...prev, plan: undefined, needsReview: false, onboardingCompleted: true,
      plans: {...prev.plans, [role]:next}
    }))
  }

  function handleCompleteOnboarding(choice: Choice) {
    if (!pack) return
    const proposed = makePlan(pack,role,choice)
    if (!proposed) return
    const unchanged = plan && samePlan(plan,proposed)
    if (saved && !unchanged && !window.confirm(t.workflow.reset)) return
    const next = unchanged ? plan : proposed
    savePlan(next)
    setEditing(false)
    setBrowse(false)
    setOrigin(null)
    setModuleId(null)
    select(next.concept)
    setMode(next.mode ?? 'automatic')
    setJump(null)
    setTab(DEFAULT_TAB_BY_ROLE[role])
  }

  function handleSkipOnboarding() {
    if (editing && !stale) {
      setEditing(false)
      return
    }
    if (saved && !window.confirm(t.workflow.reset)) return
    onUpdateProfile(prev => ({...prev, onboardingCompleted:true, needsReview:false,
      plan:undefined, plans:{...prev.plans,[role]:undefined}}))
    setEditing(false)
    setJump(null)
    setTab(DEFAULT_TAB_BY_ROLE[role])
  }

  function handleChangeFocus() {
    setJump(null)
    setEditing(true)
  }

  function backToPlan() {
    if (!plan) return
    setBrowse(false)
    setOrigin(null)
    setModuleId(null)
    select(plan.concept)
    setMode(plan.mode ?? 'automatic')
    setTab(DEFAULT_TAB_BY_ROLE[role])
    setJump({target:plan.current ? `step-${plan.current}` : 'workflow-home'})
  }

  function visitStep(step: Step) {
    if (!plan) return
    if (step === 'evidence' && plan.concept) inspectInAnalyst(plan.concept,'step-evidence')
    else if (step === 'edit' && plan.concept) openCurriculumEdit(plan.concept,plan.mode)
    else setJump({target:`work-${step}`})
  }

  const showMethodologistAiSlot =
    !limited &&
    role === 'methodologist' &&
    !needsOnboarding &&
    (tab === 'gaps' || tab === 'curriculum-edit')

  useEffect(() => {
    if (!methodologistAiOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && window.innerWidth < 1024) {
        setMethodologistAiOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [methodologistAiOpen])

  function triggerMethodologistAi(promptText: string, targetModId?: string | null) {
    methodologistPromptCounter.current += 1
    setMethodologistAiOpen(true)
    setMethodologistPrompt({
      id: methodologistPromptCounter.current,
      text: promptText,
      moduleId: targetModId
    })
  }

  return (
    <SourceProvider snapshot={snapshot}>
      <AppShell
        userProfile={userProfile}
        returnToSetup={previewDemand}
        returnToEdit={origin?.tab === 'curriculum-edit'}
        activeTab={limited ? 'sources' : tab}
        onSelectTab={handleSelectTab}
        onSwitchRole={handleSwitchRole}
        onSetup={canPlan && !needsOnboarding ? handleChangeFocus : undefined}
        onSignOut={onSignOut}
        snapshotProfile={snapshot.profile}
        sourcesCount={sourcesCount}
        onOpenUpload={upload}
        onResetDemo={reset}
        limited={limited}
      >
        {limited && (
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-4 mb-5 space-y-1">
            <strong className="text-sm text-[var(--text-primary)]">{t.integration.only}</strong>
            <p className="text-xs text-[var(--text-secondary)]">{t.integration.open}</p>
          </div>
        )}

        {needsOnboarding && <div hidden={previewDemand}>
          <OnboardingSetupView
            snapshot={snapshot}
            userProfile={userProfile}
            onOpenUpload={upload}
            initial={plan ?? (saved ? {goal:saved.goal,moduleId:saved.moduleId} : userProfile.plan)}
            editing={editing && !stale}
            stale={stale}
            onInspect={() => {
              setPreviewDemand(true)
              setTab('demand')
              setJump(null)
            }}
            onCompletePlan={handleCompleteOnboarding}
            onSkip={handleSkipOnboarding}
          />
        </div>}
        {(!needsOnboarding || previewDemand) && (
          <div className={showMethodologistAiSlot && methodologistAiOpen ? 'flex items-start gap-5' : undefined}>
            <div className="min-w-0 flex-1">
              {((canPlan && !plan && !needsOnboarding && atHome) ||
                (plan && !showingPlan && !previewDemand) ||
                (showMethodologistAiSlot && !methodologistAiOpen)) && (
                <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {canPlan && !plan && !needsOnboarding && atHome && (
                      <Button variant="outline" size="sm" onClick={handleChangeFocus}>
                        {t.workflow.setup}
                      </Button>
                    )}
                    {plan && !showingPlan && !previewDemand && (
                      <Button variant="outline" size="sm" onClick={backToPlan}>
                        {t.onboarding.backToPlan}
                      </Button>
                    )}
                  </div>
                  {showMethodologistAiSlot && !methodologistAiOpen && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setMethodologistAiOpen(true)}
                      aria-label={t.methodologistAi.toggleOpen}
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.methodologistAi.toggleOpen}</span>
                    </Button>
                  )}
                </div>
              )}

              {plan && showingPlan && (
                <div id="workflow-home" className="mb-5 no-print">
                  <WorkflowPlan snapshot={snapshot} profile={userProfile} plan={plan}
                    save={savePlan} open={visitStep}
                    openStand={plan.concept ? () => openStandTask(plan.concept!, plan.mode) : undefined}
                    onAskAi={role === 'methodologist' ? triggerMethodologistAi : undefined}
                    configure={handleChangeFocus}
                    browse={() => {
                      setBrowse(true)
                      if (!plan.concept) {
                        select(report?.selection.conceptId ?? null)
                        setMode('automatic')
                      }
                      setJump(null)
                    }} />
                </div>
              )}
              {!limited && tab === 'gaps' && !showingPlan && (
                <MethodologistOverview
                  snapshot={snapshot}
                  onOpenModule={openModule}
                  onOpenCurriculumEdit={openCurriculumEdit}
                  onOpenStandTask={openStandTask}
                  onInspectInAnalyst={inspectInAnalyst}
                  onOpenSources={openSources}
                />
              )}

              {!limited && tab === 'curriculum-edit' && (
                <CurriculumEditView
                  snapshot={snapshot}
                  selectedConceptId={id}
                  mode={mode}
                  moduleId={moduleId}
                  author={userProfile}
                  onSelectConcept={openCurriculumEdit}
                  onOpenStandTask={openStandTask}
                  onInspectInAnalyst={inspectInAnalyst}
                  onAskAi={role === 'methodologist' ? triggerMethodologistAi : undefined}
                  onBack={() => handleSelectTab('gaps')}
                />
              )}

              {!limited && tab === 'stand-tasks' && (!showingPlan || plan?.concept) && (
                <InstructorStandView
                  snapshot={snapshot}
                  selectedConceptId={id}
                  mode={mode}
                  onSelectConcept={(skill,route) => {
                    if (plan && (skill !== plan.concept || route !== plan.mode)) setBrowse(true)
                    openStandTask(skill,route)
                  }}
                />
              )}

              {!limited && tab === 'demand' && (
                <DemandView
                  snapshot={snapshot}
                  selectedConceptId={id}
                  filterState={filters}
                  explicitSelection={jump?.target === 'skill-quotes' && Boolean(origin)}
                  onSelectConcept={(skill) => {
                    select(skill)
                  }}
                  onOpenRecommendation={previewDemand ? undefined : (skill) => openCurriculumEdit(skill)}
                  onOpenSources={openSources}
                  sourcesCount={sourcesCount}
                />
              )}

              {!limited && tab === 'student-plan' && (
                <StudentResumeView
                  snapshot={snapshot}
                  userProfile={userProfile}
                  plan={studentPlan}
                  doneIds={studentDoneIds}
                  onPlanGenerated={handleStudentPlanGenerated}
                  onToggleDone={handleToggleStudentStep}
                  onGoToLearning={() => {
                    setJump(null)
                    setTab('student-learning')
                  }}
                />
              )}

              {!limited && tab === 'student-learning' && (
                <StudentLearningView
                  snapshot={snapshot}
                  userProfile={userProfile}
                  plan={studentPlan}
                  doneStepIds={studentDoneIds}
                  calendarEvents={studentCalendarEvents}
                  onToggleStep={handleToggleStudentStep}
                  onAddCalendarEvent={handleAddCalendarEvent}
                  onToggleCustomCalendarEvent={handleToggleCustomCalendarEvent}
                  onDeleteCalendarEvent={handleDeleteCalendarEvent}
                  onGoToResumePlan={() => {
                    setJump(null)
                    setTab('student-plan')
                  }}
                />
              )}

              {tab === 'sources' && (
                <SourcesView
                  snapshot={snapshot}
                  onBackToDemand={!limited ? () => setTab('demand') : undefined}
                />
              )}
            </div>

            {showMethodologistAiSlot && methodologistAiOpen && (
              <>
                <div
                  className="no-print fixed inset-0 z-40 bg-black/45 lg:hidden"
                  aria-hidden="true"
                  onClick={() => setMethodologistAiOpen(false)}
                />
                <div className="no-print fixed inset-y-3 right-3 z-50 w-[min(92vw,376px)] lg:static lg:z-auto lg:w-[356px] xl:w-[380px] shrink-0 lg:sticky lg:top-[5.25rem]">
                  <MethodologistAiAssistant
                    snapshot={snapshot}
                    userProfile={userProfile}
                    plan={plan}
                    open={methodologistAiOpen}
                    onClose={() => setMethodologistAiOpen(false)}
                    externalPrompt={methodologistPrompt}
                    onInspectConcept={(conceptId) => {
                      setMethodologistAiOpen(false)
                      inspectInAnalyst(conceptId, 'methodologist-ai')
                    }}
                    onOpenEdit={(conceptId, editMode) => {
                      openCurriculumEdit(conceptId, editMode)
                    }}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {pack && tab === 'sources' && (
          <details className="mt-8 pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)] space-y-1">
            <summary className="cursor-pointer hover:text-[var(--text-secondary)] select-none">
              {t.integration.details}
            </summary>
            <p className="pt-2">
              {snapshot.profile.sourceLabel} · {pack.meta.capturedOn} · {pack.schemaVersion}
            </p>
            <p>
              {t.integration.release} ·{' '}
              <span className="font-mono-data">{pack.meta.recommendationKey}</span>
            </p>
            <p>
              SHA-256 · <span className="font-mono-data">{pack.meta.snapshotKey}</span>
            </p>
          </details>
        )}
      </AppShell>
    </SourceProvider>
  )
}

function Release({
  initial,
  initialProfile
}: {
  initial: string
  initialProfile?: UserProfile | null
}) {
  const { locale, t } = useI18n()
  const [embedded, setEmbedded] = useState<TalapSnapshot>()
  const [uploaded, setUploaded] = useState<TalapSnapshot>()
  const [storageWarning, setStorageWarning] = useState<'temporary'|'clearError'>()
  const [issue, setIssue] = useState('')
  const [open, show] = useState(false)
  const [edition, change] = useState(0)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() =>
    initialProfile !== undefined ? initialProfile : loadStoredProfile()
  )

  useEffect(() => {
    let current = true
    loadSnapshot(initial)
      .then((value) => {
        if (current) setEmbedded(value)
      })
      .catch((error) => {
        if (current) setIssue(error instanceof SyntaxError ? 'JSON' : String(error.message))
      })
    return () => {
      current = false
    }
  }, [initial])

  useEffect(() => {
    if (userProfile && !userProfile.isDemo) {
      setStorageWarning(saveStoredProfile(userProfile) ? undefined : 'temporary')
    }
  }, [userProfile])

  const current = uploaded ?? embedded
  function switchTo(next?: TalapSnapshot) {
    setUploaded(next)
    change((x) => x + 1)
  }

  function handleCompleteAuth(payload: RegistrationPayload) {
    const nextProfile: UserProfile = {
      role: payload.role,
      name: payload.name.trim(),
      organization: payload.organization?.trim() || undefined,
      isDemo: payload.isDemo === true,
      onboardingCompleted:
        payload.isDemo === true || payload.role === 'analyst' || payload.role === 'student',
      createdAt: new Date().toISOString()
    }
    setUserProfile(nextProfile)
  }

  function handleQuickDemo(role: UserRole) {
    const demoProfile = createDemoProfile(role, locale)
    setUserProfile(demoProfile)
  }

  function handleUpdateProfile(updater: (prev: UserProfile) => UserProfile) {
    setUserProfile((prev) => {
      if (!prev) return prev
      const updated = updater(prev)
      return updated
    })
  }

  function handleSwitchRole(nextRole: UserRole) {
    setUserProfile((prev) => {
      if (!prev) return prev
      const updated: UserProfile = prev.isDemo
        ? createDemoProfile(nextRole, locale)
        : { ...prev, role: nextRole, onboardingCompleted: true }
      return updated
    })
  }

  function handleSignOut() {
    if (!userProfile?.isDemo) {
      if (!window.confirm(t.workflow.logout)) return
      setStorageWarning(clearStoredProfile() ? undefined : 'clearError')
    }
    setUploaded(undefined)
    show(false)
    setUserProfile(null)
  }

  return (
    <>
      {storageWarning && <p role="alert" className="p-3 text-sm text-center">{t.workflow[storageWarning]}</p>}
      {current ? (
        userProfile ? (
          <Workspace
            key={`${edition}-${userProfile.role}`}
            snapshot={current}
            userProfile={userProfile}
            onUpdateProfile={handleUpdateProfile}
            onSwitchRole={handleSwitchRole}
            onSignOut={handleSignOut}
            upload={() => show(true)}
            reset={() => switchTo()}
          />
        ) : (
          <LandingView
            metrics={buildLandingMetrics(current, locale)}
            onCompleteAuth={handleCompleteAuth}
            onQuickDemo={handleQuickDemo}
          />
        )
      ) : (
        <main className="max-w-xl mx-auto p-8 space-y-4">
          {issue ? (
            <>
              <p role="alert">
                {t.integration.invalid} · {issue}
              </p>
              <Button onClick={() => show(true)}>{t.topbar.uploadJson}</Button>
            </>
          ) : (
            <p role="status">{t.integration.loading}</p>
          )}
        </main>
      )}
      <SnapshotUploadDialog open={open} onOpenChange={show} onSnapshotLoaded={switchTo} />
    </>
  )
}

export function App({
  initial,
  initialProfile
}: {
  initial: string
  initialProfile?: UserProfile | null
}) {
  return (
    <I18nProvider>
      <Release initial={initial} initialProfile={initialProfile} />
    </I18nProvider>
  )
}
