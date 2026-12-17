import test from 'node:test'
import assert from 'node:assert/strict'
import { loadInput } from '../../src/analysis-input.mjs'
import { json } from '../../src/skill-evidence/cache.mjs'
import { pairs } from '../../src/curriculum-match/pairs.mjs'
import { batch,control,pilot,controls,payload } from '../../src/curriculum-match/export.mjs'
import { uploads,completed } from '../../.agents/skills/lightning-ai/scripts/match.mjs'

test('CM-16. Пилот и контроль из разных групп, разметка не передаётся',async()=>{
  const input=await loadInput(), rows=pairs(input)
  const evidence=new Map(input.market.map(e=>[e.evidenceId,e]))
  const seen=new Set(pilot(rows).flatMap(p=>p.evidenceIds.map(k=>evidence.get(k).primaryId)))
  const labels=json(control+'labels.json')
  for(const c of labels.cases.filter(c=>c.sourceId)){
    const p=rows.find(p=>p.conceptId===c.conceptId && p.outcomeId===c.outcomeId)
    assert.ok(p.evidenceIds.some(id=>evidence.get(id).sourceId===c.sourceId))
    assert.ok(p.evidenceIds.every(id=>!seen.has(evidence.get(id).primaryId)))
  }
  assert.equal(labels.cases.length,controls().length+4)
  assert.equal(new Set(labels.cases.map(r=>r.expected)).size,4)
  const full=await batch('full')
  assert.equal(full.items.length,131)
  assert.doesNotMatch(JSON.stringify(full),/employer_id|sourceUrl|publisherRole|expected|vac-00|review-2|evidenceId/)
  assert.equal(uploads.length,3)
  assert.ok(!completed('INCOMPLETE abc','abc'))
  assert.ok(!completed('COMPLETE wrong','abc'))
  assert.ok(completed('COMPLETE abc','abc'))
  assert.throws(()=>payload([...full.items,full.items[0]]))
})
