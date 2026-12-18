import { expect, it } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import type { Pack } from '../types/analysis'
import { makePlan, restorePlan, routeFor } from '../lib/workflow'

const pack: Pack = JSON.parse(raw)
const expected = {
  'close-gap': ['module-1','module-1','conflict','conflict'],
  'update-module': ['module','module-1','module-2','read'],
  'stand-defense': ['module-2','conflict','module-2','conflict']
}
for (const role of ['methodologist','instructor'] as const) {
  for (const goal of ['close-gap','update-module','stand-defense'] as const) {
    for (const [n, moduleId] of ['all','module-1','module-2','module-3'].entries()) {
      it(`PW-04 ${role} ${goal} ${moduleId}`, () => {
        const result = routeFor(pack, role, { moduleId, goal })
        const want = expected[goal][n]
        if (result.kind !== 'ready') {
          expect(result.kind).toBe(want)
          expect(makePlan(pack, role, {moduleId,goal})).toBeUndefined()
        } else {
          expect(result.option?.card.place.moduleId ?? 'read').toBe(want)
          if (want === 'read') {
            expect(result.target).toBe('module-3')
            expect(result.steps).toEqual(role === 'instructor' ? ['read'] : ['read','questions'])
          } else {
            expect(result.option?.card.conceptId).toBe(want === 'module-1' ? 'adjust/instrument' : 'diagnose/plc')
            expect(result.steps).toHaveLength(3)
          }
        }
      })
    }
  }
}
it('PW-06,14 restores a validated option, never a replacement', () => {
  const p = structuredClone(pack)
  const choice = {moduleId:'module-2',goal:'update-module'} as const
  const plan = makePlan(p,'instructor',choice)!
  p.evidence.modules.reverse()
  expect(restorePlan(p,'instructor',plan)?.mode).toBe('defense')
  expect(restorePlan(p,'instructor',{...plan,snapshotKey:'old'})).toBeUndefined()
  delete p.recommendation.defense.card
  expect(restorePlan(p,'instructor',plan)).toBeUndefined()
  expect(routeFor(p,'instructor',{...choice,goal:'stand-defense'}).kind).toBe('unavailable')
})

it('PW-06,07 handles multiple options, choose-module, no-candidate, conflict, stale and missing student task', () => {
  const multi = structuredClone(pack)
  const card = multi.recommendation.card!
  const modId = card.place.moduleId!
  multi.recommendation.manual = {
    status: 'ready',
    decision: {
      moduleId: modId,
      conceptId: card.conceptId,
      basisKey: multi.recommendation.meta.basisKey,
      date: '2026-12-17',
      author: 'Методист',
      reason: 'Выбор комиссии'
    },
    card: { ...card, variant: 'manual-v1' }
  }
  const choose = routeFor(multi, 'methodologist', { moduleId: modId, goal: 'update-module' })
  expect(choose.kind).toBe('choose')
  if (choose.kind === 'choose') {
    expect(choose.options.map((o) => o.mode)).toEqual(['automatic', 'manual'])
  }
  const picked = routeFor(multi, 'methodologist', { moduleId: modId, goal: 'update-module', mode: 'manual' })
  expect(picked.kind).toBe('ready')
  if (picked.kind === 'ready') expect(picked.option?.mode).toBe('manual')

  // Conflict / stale manual must not be offered as ready option
  multi.recommendation.manual.status = 'conflict'
  expect(routeFor(multi, 'methodologist', { moduleId: modId, goal: 'update-module' }).kind).toBe('ready')
  multi.recommendation.manual.status = 'stale'
  expect(routeFor(multi, 'methodologist', { moduleId: modId, goal: 'update-module' }).kind).toBe('ready')

  // Missing candidate / choose-module makes close-gap unavailable without substitution
  const noCand = structuredClone(pack)
  noCand.recommendation.card = { ...noCand.recommendation.card!, status: 'choose-module' }
  expect(routeFor(noCand, 'methodologist', { moduleId: 'all', goal: 'close-gap' }).kind).toBe('unavailable')

  const empty = structuredClone(pack)
  empty.recommendation.card = null
  expect(routeFor(empty, 'instructor', { moduleId: 'all', goal: 'close-gap' }).kind).toBe('unavailable')

  // Methodologist project without student task cannot promise an instructor lesson
  const noStudent = structuredClone(pack)
  noStudent.recommendation.card = { ...noStudent.recommendation.card!, student: undefined }
  const mRoute = routeFor(noStudent, 'methodologist', { moduleId: modId, goal: 'update-module' })
  const iRoute = routeFor(noStudent, 'instructor', { moduleId: modId, goal: 'update-module' })
  expect(mRoute.kind).toBe('ready')
  expect(iRoute.kind).toBe('ready')
  if (iRoute.kind === 'ready') {
    expect(iRoute.option).toBeUndefined()
    expect(iRoute.steps).toEqual(['read'])
  }
})
