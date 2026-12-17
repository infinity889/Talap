import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'

import {target} from '../../src/recommendation/target.mjs'

test('REC-09 unique, absent and equal alternatives',()=>{
  const c=structuredClone(ctx),s=c.concepts.get(id)
  const original=target(c,s)
  assert.equal(original.moduleId,'module-1')
  assert.deepEqual(original.before[0].outcome,c.modules.get('module-1').outcomes[0])
  const other=c.program.pairs.find(p=>p.conceptId===id && p.moduleId==='module-2')
  s.options.push({moduleId:other.moduleId,basis:[{pairId:other.id,outcomeId:other.outcomeId,reason:'test'}]})
  assert.equal(target(c,s).status,'choose-module')
  assert.equal(target(c,s,'module-2').moduleId,'module-2')
  assert.throws(()=>target(c,s,'module-3'))
  s.options=[]
  assert.equal(target(c,s).status,'review')
})
test('REC-04,05 prefer partial, retain evidence and exclude covered',()=>{
  const c=structuredClone(ctx),s=c.concepts.get(id)
  s.coverage='partial'
  const p=c.pairs.get(s.options[0].basis[0].pairId)
  Object.assign(p,{status:'partial',demonstrated:'Уже проверено',checkedBy:'Измерение',missing:'Повторная проверка'})
  c.program.byModule.find(x=>x.conceptId===id && x.moduleId===p.moduleId).status='partial'
  s.options.push({moduleId:'module-2',basis:[]})
  const t=target(c,s)
  assert.equal(t.moduleId,'module-1')
  assert.equal(t.before[0].missing,p.missing)
  assert.equal(t.before[0].checkedBy,p.checkedBy)
  s.coverage='covered'
  assert.equal(target(c,s).status,'covered')
})
