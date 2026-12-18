import { ArrowRight, Check, Layers, ShieldAlert, Target, Upload } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { routeFor, type Choice } from '../../lib/workflow'
import { defenseLabel } from '../../lib/materials'
import type { TalapSnapshot, UserGoal, UserProfile } from '../../types/talap'
import { Button, Card } from '../ui/primitives'

interface OnboardingSetupViewProps {
  readonly snapshot: TalapSnapshot
  readonly userProfile: UserProfile
  readonly onOpenUpload: () => void
  readonly initial?: Choice
  readonly editing: boolean
  readonly stale: boolean
  readonly onInspect: () => void
  readonly onCompletePlan: (plan: Choice) => void
  readonly onSkip: () => void
}

export function OnboardingSetupView({
  snapshot,
  userProfile,
  onOpenUpload,
  initial, editing, stale, onInspect,
  onCompletePlan,
  onSkip
}: OnboardingSetupViewProps) {
  const { t, pick } = useI18n()
  const o = t.onboarding
  const report = snapshot.analysis!.pack
  const w = t.workflow
  const [choice, setChoice] = useState<Choice>(initial ?? {moduleId:'all', goal:'close-gap'})
  const {moduleId, goal} = choice
  const result = routeFor(report, userProfile.role, choice)
  const option = result.kind === 'ready' ? result.option : undefined
  const target = 'target' in result ? snapshot.analysis?.modules.get(result.target) : undefined
  const isInstructor = userProfile.role === 'instructor'

  const goalOptions: readonly {
    readonly id: UserGoal
    readonly title: string
    readonly desc: string
    readonly icon: typeof Target
  }[] = [
    {
      id: 'close-gap',
      title: isInstructor ? o.instructorGoalCloseGap : o.goalCloseGap,
      desc: isInstructor ? o.instructorGoalCloseGapDesc : o.goalCloseGapDesc,
      icon: Target
    },
    {
      id: 'update-module',
      title: isInstructor ? o.instructorGoalUpdateModule : o.goalUpdateModule,
      desc: isInstructor ? o.instructorGoalUpdateModuleDesc : o.goalUpdateModuleDesc,
      icon: Layers
    },
    {
      id: 'stand-defense',
      title: isInstructor ? o.instructorGoalStandDefense : o.goalStandDefense,
      desc: isInstructor ? o.instructorGoalStandDefenseDesc : o.goalStandDefenseDesc,
      icon: ShieldAlert
    }
  ]

  function handleSelectModule(nextModuleId: string) {
    setChoice({moduleId: nextModuleId, goal})
  }

  return (
    <div className="max-w-3xl mx-auto">
      <Card className="p-6 sm:p-8 space-y-7">
        <header className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
          <p className="text-xs font-medium text-[var(--accent-text)]">
            {o.greeting}, {userProfile.name}
            {userProfile.organization ? ` · ${userProfile.organization}` : ''}
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {o.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-[65ch]">
            {o.subtitle} {w.local}
          </p>
        </header>

        {stale && <p role="alert" className="text-sm">{w.different}</p>}
        {/* Step 1: Specialty & Focus Module */}
        <section className="space-y-3" aria-labelledby="onboarding-step-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                {t.methodologistAi.onboardingStepOneTag}
              </span>
              <h2
                id="onboarding-step-1"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                {o.stepSpecialtyTitle}
              </h2>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onOpenUpload}>
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{w.data}</span>
            </Button>
          </div>

          <div className="rounded-xl bg-[var(--surface-canvas)] px-4 py-3 text-xs space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-mono-data font-semibold text-[var(--accent-text)]">
                {snapshot.profile.specialtyCode}
              </span>
              <span className="font-semibold text-[var(--text-primary)]">
                {pick(snapshot.profile.specialtyName)}
              </span>
            </div>
            <p className="text-[var(--text-muted)]">
              {pick(snapshot.profile.qualificationName)} · {pick(snapshot.profile.region)} · {report.meta.capturedOn}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {t.roles[userProfile.role]} · {w.hint}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-labelledby="onboarding-step-1"
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={moduleId === 'all'}
              onClick={() => handleSelectModule('all')}
              className={cn(
                'rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex items-start justify-between gap-2',
                moduleId === 'all'
                  ? 'border-[var(--accent)] bg-[var(--surface-sky)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
              )}
            >
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-[var(--text-primary)]">
                  {o.allModulesTitle}
                </div>
                <div className="text-xs text-[var(--text-muted)]">{o.allModulesDesc}</div>
              </div>
              {moduleId === 'all' && (
                <Check className="h-4 w-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
              )}
            </button>

            {snapshot.modules.map((mod, idx) => {
              const available = routeFor(report, userProfile.role, {moduleId:mod.id, goal:'update-module'})
              const selected = moduleId === mod.id
              const modMatches = report.curriculum.byModule.filter(
                (m) => m.moduleId === mod.id && snapshot.analysis?.skills.get(m.conceptId)?.market
              )
              const covered = modMatches.filter((m) => m.status === 'covered').length
              return (
                <button
                  key={mod.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectModule(mod.id)}
                  className={cn(
                    'rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex items-start justify-between gap-2',
                    selected
                      ? 'border-[var(--accent)] bg-[var(--surface-sky)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                  )}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-mono-data text-[var(--text-muted)]">
                      <span>M{idx + 1}</span>
                      <span>·</span>
                      <span>
                        {covered}/{modMatches.length} {t.statuses.covered.toLowerCase()}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[var(--text-primary)] leading-snug">
                      {mod.title}
                    </div>
                    <span className="inline-block mt-1 rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {available.kind === 'choose' ? t.integration.chooseEdit :
                        available.kind === 'ready' && available.option
                          ? available.option.mode === 'defense' ? t.integration.defense :
                            isInstructor ? t.integration.student : t.roles.tabCurriculumEdit
                          : w.readShort}
                    </span>
                  </div>
                  {selected && (
                    <Check
                      className="h-4 w-4 text-[var(--accent)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </section>

        {/* Step 2: Goal */}
        <section className="space-y-3" aria-labelledby="onboarding-step-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
              {t.methodologistAi.onboardingStepTwoTag}
            </span>
            <h2 id="onboarding-step-2" className="text-sm font-semibold text-[var(--text-primary)]">
              {o.stepGoalTitle}
            </h2>
          </div>

          <div
            role="radiogroup"
            aria-labelledby="onboarding-step-2"
            className="grid grid-cols-1 gap-2.5"
          >
            {goalOptions.map((option) => {
              const Icon = option.icon
              const selected = goal === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setChoice({moduleId, goal: option.id})}
                  className={cn(
                    'rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex items-start gap-3',
                    selected
                      ? 'border-[var(--accent)] bg-[var(--surface-sky)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      selected
                        ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {option.title}
                      </span>
                      {selected && (
                        <Check
                          className="h-4 w-4 text-[var(--accent)] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--text-secondary)] leading-relaxed">
                      {option.desc}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section
          aria-live="polite"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-sky)] p-4 sm:p-5 text-sm space-y-2.5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold text-[var(--text-primary)]">{w.preview}</h2>
            <span className="text-[11px] text-[var(--text-muted)]">
              {t.methodologistAi.onboardingPreviewSubtitle}
            </span>
          </div>
          {target && (
            <p className="text-xs font-medium text-[var(--accent-text)]">{target.title}</p>
          )}
          {result.kind === 'conflict' ? (
            <div className="space-y-2.5">
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                {w.conflict} · {target?.title}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => handleSelectModule(result.target)}>{w.switch}</Button>
                <Button size="sm" variant="outline" onClick={() => setChoice({moduleId,goal:'update-module'})}>{w.stay}</Button>
              </div>
            </div>
          ) : result.kind === 'choose' ? (
            <div className="space-y-2">
              <p className="text-xs text-[var(--text-secondary)]">{t.integration.chooseEdit}</p>
              <div className="flex flex-wrap gap-2">
                {result.options.map(({mode,card}) => (
                  <Button key={mode} variant="outline" className="h-auto py-2"
                    onClick={() => setChoice({...choice,mode})}>
                    {card.label} · {mode === 'automatic' ? t.integration.priority : t.integration[mode]}
                  </Button>
                ))}
              </div>
            </div>
          ) : result.kind !== 'ready' ? (
            <p className="text-xs text-[var(--text-secondary)]">{w[result.kind]}</p>
          ) : option ? (
            <div className="space-y-1.5">
              <p className="font-medium text-[var(--text-primary)]">
                {option.card.label} · {isInstructor ? t.integration.student : w.report}
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {option.card.student?.goal ?? option.card.addition?.outcome}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {option.mode === 'defense' ? defenseLabel(report,t) : option.card.limitation}
                {option.card.evidence.counts.activeEmployers === 0 && <> · {t.integration.noActive}</>}
              </p>
              {choice.mode && <Button variant="ghost" size="sm" onClick={() => setChoice({moduleId,goal})}>{t.integration.chooseEdit}</Button>}
            </div>
          ) : <p className="text-xs text-[var(--text-secondary)]">{w.readOnly}</p>}
          {!isInstructor && (
            <div className="pt-1">
              <button
                type="button"
                id="setup-demand"
                className="text-xs font-medium text-[var(--accent-text)] underline cursor-pointer"
                onClick={onInspect}
              >
                {w.inspect}
              </button>
            </div>
          )}
        </section>

        <footer className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onSkip}
            className="justify-center sm:justify-start"
          >
            {editing ? w.cancel : isInstructor ? o.skipInstructorButton : o.skipButton}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={result.kind !== 'ready'}
            onClick={() => onCompletePlan(choice)}
            className="justify-center"
          >
            <span>{o.buildPlanButton}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </footer>
      </Card>
    </div>
  )
}
