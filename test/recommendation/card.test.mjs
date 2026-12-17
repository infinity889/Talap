import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'
import {json} from '../../src/skill-evidence/cache.mjs'
const materials=json('data/recommendation/materials.json'),keys=json('data/recommendation/keys.json')

import {card} from '../../src/recommendation/card.mjs'
import {hash} from '../../src/analysis-input.mjs'

test('REC-02,10 planned change preserves the current outcome',()=>{
  const before=hash(ctx.input.modules)
  const r=card(ctx,id,{materials,keys})
  assert.equal(r.status,'ready')
  assert.equal(r.place.moduleId,'module-1')
  assert.equal(r.evidence.historicalOnly,true)
  assert.equal(r.excerpt,'Корректировка показаний приборов в рабочих условиях')
  assert.equal(r.place.before[0].outcome.text,ctx.input.modules[0].outcomes[0].text)
  assert.equal(hash(ctx.input.modules),before)
  assert.ok(!JSON.stringify(r.student).includes('−0,4'))
  assert.equal(card(ctx,id,{materials:[],keys}).status,'review')
  assert.equal(card(ctx,'verify/automation',{materials,keys}).status,'review')
})
test('REC-05 third concept can use a new material for just the remaining operation',()=>{
  const c=structuredClone(ctx),conceptId='adjust/sensor'
  const s=c.concepts.get(id)
  s.conceptId=conceptId
  c.concepts.set(conceptId,s)
  const row=c.rows.get(id)
  row.conceptId=conceptId
  c.rows.set(conceptId,row)
  const e=c.market.proof[s.evidenceIds[0]]
  e.conceptId=conceptId
  s.coverage='partial'
  const p=c.pairs.get(s.options[0].basis[0].pairId)
  const remaining='Внести поправку и повторно измерить'
  Object.assign(p,{status:'partial',missing:remaining,checkedBy:'Сверка с эталоном',demonstrated:'Оценить смещение'})
  const m={...materials[0],id:'repeat',coverage:'partial',conceptId}
  assert.equal(card(c,conceptId,{materials:[m],keys}).status,'review')
  const r=card(c,conceptId,{materials:[{...m,remaining}],keys})
  assert.equal(r.status,'ready')
  assert.equal(r.place.retained[0].missing,remaining)
  assert.ok(!r.addition.outcome.includes(p.demonstrated))
})
