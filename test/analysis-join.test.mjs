import test from 'node:test'
import assert from 'node:assert/strict'
import { loadInput } from '../src/analysis-input.mjs'
import { demand } from '../src/employer-demand/check.mjs'
import { match } from '../src/curriculum-match/check.mjs'
import { join } from '../src/check-analysis.mjs'
import { simulated } from './analysis-fixtures.mjs'

test('S2. Join must be complete, current, unfiltered and auditable',async()=>{
  const data=await loadInput(), raw=simulated(data), d=demand(data), c=match(data,raw)
  const good=join(data,d,c)
  assert.equal(good.skills.length,40)
  assert.ok(!good.skills.some(e=>e.conceptId==='explain/plc'))
  assert.throws(()=>join(data,demand(data,{roles:['direct']}),c))
  for(const field of ['factsKey','analysisKey','profile','curriculumKey','schemaVersion','complete']){
    assert.throws(()=>join(data,d,{...c,[field]:null}))
  }
  assert.throws(()=>join(data,d,{...c,pairs:c.pairs.slice(1)}))
  const fake=structuredClone(c)
  fake.byConcept.find(r=>r.market).evidenceIds=[]
  assert.throws(()=>join(data,d,fake))
  const changed=structuredClone(c)
  changed.pairs[0].request.criterion='Подмена'
  assert.throws(()=>join(data,d,changed))
  const wrong=structuredClone(d)
  wrong.rows[0].counts.verifiedEmployers=20
  assert.throws(()=>join(data,wrong,c))
  raw.results.pop()
  assert.throws(()=>join(data,d,match(data,raw)))
})
