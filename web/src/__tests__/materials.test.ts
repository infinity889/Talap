import {it,expect} from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import type {Pack} from '../types/analysis'
import {handout,reportMarkdown,resolve,moduleOptions} from '../lib/materials'
import {ru} from '../i18n/ru'
const pack:Pack=JSON.parse(raw)
it('INT-13 does not substitute another recommendation',()=>{
  expect(resolve(pack,'automatic','other')).toBeNull()
  expect(resolve(pack,'manual','adjust/instrument')).toBeNull()
})
it('INT-15..17 keeps hidden inputs and answers out of handouts',()=>{
  const card=pack.recommendation.defense.card!
  const md=handout({...card.student!,secret:'answer'} as typeof card.student & {secret:string},[],ru)
  expect(md).toContain('Монитор')
  expect(md).not.toContain('answer')
  expect(md).not.toContain('11→10')
  const report=reportMarkdown(pack,card,'defense',ru)
  expect(report).toContain('vac-001')
  expect(report).toContain('vac-002')
  expect(report).toContain('Нужно два')
  expect(report).toContain('https://')
})

it('UX-01 keeps only ready options for the requested module and current decision', () => {
  const data = structuredClone(pack)
  const r = data.recommendation
  const card = r.card!
  const id = card.place.moduleId!
  data.evidence.modules.reverse()
  expect(moduleOptions(data, 'missing')).toEqual([])
  expect(moduleOptions(data, id).map(o => o.mode)).toEqual(['automatic'])
  const decision = { moduleId: id, conceptId: card.conceptId, basisKey: r.meta.basisKey,
    date: '2026-12-17', author: 'Test', reason: 'Test' }
  r.manual = {status: 'ready', decision, card}
  expect(moduleOptions(data, id).map(o => o.mode)).toEqual(['automatic', 'manual'])
  for (const status of ['stale', 'review']) {
    r.manual.status = status
    expect(moduleOptions(data, id)).toHaveLength(1)
  }
  card.status = 'choose-module'
  expect(moduleOptions(data, id)).toEqual([])
})
