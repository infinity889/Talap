import test from 'node:test'
import assert from 'node:assert/strict'

import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
import {hash} from '../../src/analysis-input.mjs'

const snapshot=await readSnapshot()
test('REC-01 current full profile, sources and complete pairs',()=>{
  const before=hash(snapshot)
  const {input,analysis,program}=verify(snapshot)
  assert.deepEqual([input.report.vacancies.length,input.report.reviews.length,input.modules.length,
    analysis.skills.length,program.pairs.length],[21,3,3,40,123])
  assert.equal(analysis.skills.some(s=>s.conceptId==='explain/plc'),false)
  assert.equal(hash(snapshot),before)
})
test('REC-13 reject stale, incomplete, filtered or tampered files with context',()=>{
  for(const [change,reason] of [
    [s=>s.analysis.resultKey='old',/resultKey/],
    [s=>s.market.filters.roles.pop(),/filters/],
    [s=>s.program.pairs[0].status='pending',new RegExp(snapshot.program.pairs[0].id)],
    [s=>s.analysis.skills[0].holds=[],/verify\/automation/],
    [s=>Object.values(s.market.proof)[0].quote+='!',/proof/],
    [s=>s.program.byModule.pop(),/byModule/]
  ]){
    const copy=structuredClone(snapshot)
    change(copy)
    assert.throws(()=>verify(copy),reason)
  }
})
