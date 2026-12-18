import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { defenseLabel, download, reportMarkdown } from '../../lib/materials'
import { routeFor, type SavedPlan, type Step } from '../../lib/workflow'
import type { TalapSnapshot, UserProfile } from '../../types/talap'
import { Button, Card } from '../ui/primitives'
import { HatchedBar } from './hatched-bar'

interface Props {
  snapshot: TalapSnapshot
  profile: UserProfile
  plan: SavedPlan
  save: (next: SavedPlan) => void
  open: (step: Step) => void
  openStand?: () => void
  onAskAi?: (prompt: string, targetModuleId?: string | null) => void
  configure: () => void
  browse: () => void
}

export function WorkflowPlan({snapshot, profile, plan, save, open, openStand, onAskAi, configure, browse}: Props) {
  const {t} = useI18n()
  const [notice, setNotice] = useState('')
  const w = t.workflow
  const o = t.onboarding
  const index = snapshot.analysis!
  const {pack} = index
  const route = routeFor(pack, profile.role, plan)
  if (route.kind !== 'ready') return null
  const mod = index.modules.get(route.target)!
  const teaching = profile.role === 'instructor'
  const card = route.option?.card
  const counts = card?.evidence.counts
  const matches = pack.curriculum.byModule.filter(row =>
    row.moduleId === mod.id && index.skills.get(row.conceptId)?.market)
  const review = matches.filter(row => row.status === 'review')
  const gaps = matches.filter(row => row.status === 'gap')
  const next = route.steps.find(step => !plan.done.includes(step))
  const labels: Record<Step,string> = {
    evidence: o.stepQuotesTitle, edit: t.integration.seeEdit, report: w.report,
    read: w.read, questions: w.questions, check: w.check, give: w.give, equipment: w.equipment
  }
  const descriptions: Record<Step,string> = {
    evidence: w.stepDescEvidence, edit: w.stepDescEdit, report: w.stepDescReport,
    read: w.stepDescRead, questions: w.stepDescQuestions, check: w.stepDescCheck,
    give: w.stepDescGive, equipment: w.stepDescEquipment
  }
  const goal = plan.goal === 'close-gap' ? (teaching ? o.instructorGoalCloseGap : o.goalCloseGap)
    : plan.goal === 'update-module' ? (teaching ? o.instructorGoalUpdateModule : o.goalUpdateModule)
    : teaching ? o.instructorGoalStandDefense : o.goalStandDefense

  function visit(step: Step) {
    save({...plan, current: step})
    if (step === 'report') {
      const check = routeFor(pack, profile.role, plan)
      if (check.kind !== 'ready' || !check.option || !plan.mode || check.option.card.conceptId !== plan.concept) {
        setNotice(w.failed)
        return
      }
      try {
        download(reportMarkdown(pack, check.option.card, plan.mode, t, profile), 'talap-report.md')
        setNotice(w.ready)
      } catch {
        setNotice(w.failed)
      }
    } else open(step)
  }

  return (
    <Card className="no-print max-w-4xl mx-auto p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs text-[var(--accent-text)]">{profile.name} {profile.organization}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{o.planTitle}</h1>
          <p className="text-xs text-[var(--text-secondary)]">{goal} · {mod.title}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!teaching && onAskAi && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onAskAi(
                  plan.mode === 'defense'
                    ? t.methodologistAi.quickPlc
                    : card
                      ? t.methodologistAi.quickMemo
                      : t.methodologistAi.quickModuleDraft,
                  mod.id
                )
              }
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.methodologistAi.askAboutPlan}</span>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={configure}>{next ? o.changeFocus : w.newTask}</Button>
          <Button variant="ghost" size="sm" onClick={browse}>{teaching ? w.stand : o.showFullOverview}</Button>
        </div>
      </div>
      <div className="rounded-xl bg-[var(--surface-sky)] p-4 text-sm space-y-1">
        {card && counts ? <>
          <p className="font-semibold">{teaching ? card.student?.goal : card.label}</p>
          <p>{t.statuses[index.skills.get(card.conceptId)?.status ?? 'unassessed']} · {t.integration.groups} {counts.groups} · {t.integration.verified} {counts.verifiedEmployers} ({t.integration.active} {counts.activeEmployers})</p>
          {plan.mode === 'defense' && <p>{t.integration.defense} · {defenseLabel(pack,t)}</p>}
          {card.limitation && <p>{card.limitation}</p>}
          {counts.activeEmployers === 0 && <p>{t.integration.noActive}</p>}
        </> : <p>{w.readOnly}</p>}
      </div>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <strong role="status" className="text-sm">
            {w.done} {plan.done.length}/{route.steps.length}
            {!next && ` · ${card ? w.finished : w.readDone}`}
          </strong>
          {next && <Button size="sm" onClick={() => visit(next)}>{w.next}</Button>}
        </div>
        <HatchedBar
          percent={route.steps.length > 0 ? (plan.done.length / route.steps.length) * 100 : 0}
          height="sm"
          fillClassName="bg-[var(--accent)]"
        />
      </div>
      <ol className="divide-y divide-[var(--border-subtle)]">
        {route.steps.map((step,n) => (
          <li key={step} className="flex items-start sm:items-center justify-between flex-wrap gap-3 py-4">
            <div className="min-w-0 flex-1 space-y-1">
              <button id={`step-${step}`} type="button" onClick={() => visit(step)}
                className="text-left text-sm font-medium hover:underline cursor-pointer">
                <span className="mr-2 inline-block rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] px-2 py-1 text-xs">
                  {o.stepPrefix} {n+1}
                </span>
                {labels[step]}
                {plan.current === step && next && <span className="block text-xs text-[var(--accent-text)]">{w.selected}</span>}
              </button>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{descriptions[step]}</p>
              {step === 'report' && !teaching && plan.mode === 'defense' && openStand && (
                <button
                  type="button"
                  onClick={() => {
                    save({...plan, current: step})
                    openStand()
                  }}
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  {w.openDemoStand}
                </button>
              )}
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer shrink-0">
              <input type="checkbox" className="accent-[var(--accent)]" checked={plan.done.includes(step)}
                aria-label={`${w.mark} · ${labels[step]}`}
                onChange={e => save({...plan, done: e.target.checked ? [...plan.done,step] : plan.done.filter(s=>s!==step)})} />
              {plan.done.includes(step) ? w.done : w.mark}
            </label>
          </li>
        ))}
      </ol>
      {notice && <p role="status">{notice}</p>}
      {!card && <section id="work-read" className="space-y-3 text-sm">
        <h2 className="font-semibold">{w.read}</h2>
        {mod.outcomes.map(outcome => <div key={outcome.id}>
          <p>{outcome.text}</p><p className="text-xs text-[var(--text-secondary)]">{outcome.criterion}</p>
        </div>)}
      </section>}
      {!teaching && plan.goal === 'update-module' && <section id="work-questions" className="space-y-2 text-sm">
        <h2 className="font-semibold">{w.questions} · {mod.title}</h2>
        <details><summary className="cursor-pointer">{t.integration.gaps} · {gaps.length}</summary>
          {gaps.map(row => <p key={row.conceptId}>{index.skills.get(row.conceptId)?.label}</p>)}
        </details>
        <p>{t.statuses.review} · {review.length}</p>
        {!review.length && <p>{w.empty}</p>}
        {review.map(row => <div key={row.conceptId}>
          <strong>{index.skills.get(row.conceptId)?.label}</strong>
          {row.pairIds.map(id => <p key={id}>{index.pairs.get(id)?.reason}</p>)}
        </div>)}
      </section>}
    </Card>
  )
}
