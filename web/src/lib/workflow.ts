import type { Mode, Pack, Proposal } from '../types/analysis'
import type { UserPlanPreferences, UserRole } from '../types/talap'
import { moduleOptions } from './materials'

export type Choice = UserPlanPreferences & { mode?: Mode }
export type Step = 'evidence' | 'edit' | 'report' | 'equipment' | 'check' | 'give' | 'read' | 'questions'
export interface SavedPlan extends Choice {
  snapshotKey: string
  target: string
  concept: string | null
  done: Step[]
  current?: Step
}

type Option = { mode: Mode; card: Proposal }
export type Route =
  | { kind: 'module' | 'missing' | 'unavailable' }
  | { kind: 'conflict'; target: string }
  | { kind: 'choose'; options: Option[] }
  | { kind: 'ready'; target: string; option?: Option; steps: Step[] }

export function routeFor(pack: Pack, role: UserRole, choice: Choice): Route {
  const { moduleId, goal, mode } = choice
  const { recommendation: report } = pack
  if (role === 'analyst' || role === 'student') return { kind: 'unavailable' }
  if (moduleId !== 'all' && !pack.evidence.modules.some(m => m.id === moduleId)) {
    return { kind: 'missing' }
  }
  const byModule = goal === 'update-module'
  if (byModule && moduleId === 'all') return { kind: 'module' }
  const required = goal === 'stand-defense' ? 'defense' : 'automatic'
  const card = required === 'defense' ? report.defense.card : report.card
  const target = byModule ? moduleId : card?.place.moduleId
  if (!target || (!byModule && (card?.status !== 'ready' ||
      (required === 'defense' && report.defense.status === 'absent')))) {
    return { kind: 'unavailable' }
  }
  if (moduleId !== 'all' && moduleId !== target) return { kind: 'conflict', target }

  const teaching = role === 'instructor'
  const options = moduleOptions(pack, target).filter(o =>
    (byModule || o.mode === required) &&
    (o.mode !== 'defense' || report.defense.status !== 'absent') &&
    (!teaching || (o.card.student && report.teacher[o.mode])))
  if (!options.length) {
    if (!byModule) return { kind: 'unavailable' }
    return { kind: 'ready', target, steps: teaching ? ['read'] : ['read', 'questions'] }
  }
  const option = options.length === 1 ? options[0] : options.find(o => o.mode === mode)
  if (!option) return { kind: 'choose', options }
  return { kind: 'ready', target, option,
    steps: teaching ? ['equipment','check','give'] : ['evidence','edit','report'] }
}

export function makePlan(pack: Pack, role: UserRole, choice: Choice): SavedPlan | undefined {
  const route = routeFor(pack, role, choice)
  if (route.kind !== 'ready') return
  return {
    goal: choice.goal, moduleId: choice.moduleId, target: route.target,
    snapshotKey: pack.meta.snapshotKey, concept: route.option?.card.conceptId ?? null,
    mode: route.option?.mode, done: []
  }
}

export function samePlan(a: SavedPlan, b: SavedPlan) {
  return a.snapshotKey === b.snapshotKey && a.target === b.target && a.goal === b.goal &&
    a.moduleId === b.moduleId && a.concept === b.concept && a.mode === b.mode
}

export function restorePlan(pack: Pack, role: UserRole, saved?: SavedPlan) {
  if (!saved || saved.snapshotKey !== pack.meta.snapshotKey) return
  const valid = makePlan(pack, role, saved)
  if (!valid || !samePlan(valid, saved)) return
  const route = routeFor(pack, role, saved)
  if (route.kind !== 'ready') return
  const done = route.steps.filter(step => saved.done.includes(step))
  const current = saved.current && route.steps.includes(saved.current) ? saved.current : undefined
  return { ...valid, done, current }
}
