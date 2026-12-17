import test from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import { loadInput } from '../../src/analysis-input.mjs'
import { json } from '../../src/skill-evidence/cache.mjs'
import { demand } from '../../src/employer-demand/check.mjs'
import { join } from '../../src/check-analysis.mjs'
import { local } from '../../src/curriculum-match/check.mjs'
import { cache, controls } from '../../src/curriculum-match/export.mjs'
import { verified } from '../../src/curriculum-match/cache.mjs'

test('Приёмка сохранённых ответов Studio на реальном снимке Атырау без сети',async t=>{
  const offline=()=>assert.fail('network')
  const fetch=t.mock.method(globalThis,'fetch',offline)
  const socket=t.mock.method(net.Socket.prototype,'connect',offline)
  const input=await loadInput()
  const report=local(input)
  assert.equal(report.expected,123)
  assert.equal(report.completed,123)
  assert.equal(report.pairs.filter(p=>p.market).length,120)
  assert.equal(report.complete,true)
  assert.equal(report.byModule.length,123)
  assert.equal(report.byConcept.length,41)
  assert.equal(report.pending.length,0)
  assert.deepEqual(report,local(await loadInput()))
  const {skills}=join(input,demand(input),report)
  assert.equal(skills.length,40)
  const plc=skills.find(c=>c.conceptId==='diagnose/plc')
  assert.equal(plc.counts.verifiedEmployers,0)
  assert.equal(plc.coverage,'gap')
  assert.ok(plc.options.some(m=>m.moduleId==='module-2'))
  for(const conceptId of ['calculate/relative-error','calculate/absolute-error']){
    const match=report.pairs.find(p=>p.conceptId===conceptId && p.outcomeId==='outcome-1')
    assert.equal(match.status,'covered')
    assert.ok(match.checkedBy)
  }
  for(const pair of report.pairs){
    const goal=input.modules.find(m=>m.id===pair.moduleId).outcomes.find(o=>o.id===pair.outcomeId)
    assert.equal(pair.request.criterion,goal.criterion)
    assert.equal(pair.request.outcome,goal.text)
    const ids=pair.market?pair.evidenceIds:pair.reviewIds
    assert.ok(ids.length)
    assert.ok(pair.request.sources.every(text=>ids.some(id=>report.proof[id].quote===text)))
    if(['diagnose/scada','diagnose/digital-positioner','diagnose/plc'].includes(pair.conceptId))
      assert.notEqual(pair.status,'covered')
  }
  const entries=verified(json(cache+'control-results.json'),controls(),{strict:true})
  assert.equal(entries.size,8)
  const recorded=json(cache+'responses.json')
  const pilot=json(cache+'pilot.json')
  assert.equal(pilot.results.length,3)
  for(const row of pilot.results) assert.deepEqual(recorded.results.find(p=>p.key===row.key),row)
  assert.equal(fetch.mock.callCount()+socket.mock.callCount(),0)
})
