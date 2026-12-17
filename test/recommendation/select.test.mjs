import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'

import {select} from '../../src/recommendation/select.mjs'
const skills=ctx.analysis.skills
test('REC-02 review skips rank 1 and keeps historical rank 2',()=>{
  const result=select(skills)
  assert.equal(result.conceptId,id)
  assert.equal(result.rank,2)
  assert.equal(result.considered[0].coverage,'review')
  assert.equal(result.considered.filter(x=>x.eligible).length,1)
})
test('REC-03,18 order, absence of PLC, another leader',()=>{
  const a=ctx.concepts.get(id), b={...a,conceptId:'other',rank:1}
  assert.deepEqual(select([a,b]),select([b,a]))
  assert.equal(select([a,b]).conceptId,'other')
  assert.equal(select([a,{...b,rank:4}]).conceptId,id)
  assert.equal(select(skills.filter(s=>s.conceptId!==plc)).conceptId,id)
})
test('REC-04,06 no candidate or covered, agency, suspended, review',()=>{
  const a=ctx.concepts.get(id)
  for(const set of [[],skills.filter(s=>s!==a),[{...a,coverage:'covered'}],[{...a,rank:null}],[{...a,options:[]}]]){
    assert.equal(select(set).status,'no-candidate')
    assert.ok(select(set).considered.every(s=>s.reasons.length))
  }
})
