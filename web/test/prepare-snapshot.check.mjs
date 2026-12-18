import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepare, collect } from '../prepare-snapshot.mjs'
import { readSnapshot } from '../../src/recommendation/input.mjs'

test('same release, verified without overwriting upstream files',async()=>{
  const paths=['skill-evidence.json','output/analysis.json','output/recommendation/report.json',
    'output/curriculum-match/report.json','output/employer-demand/report.json']
  const data=()=>paths.map(p=>readFileSync(p,'utf8'))
  const before=data()
  const pack=await prepare()
  assert.deepEqual(pack,await prepare())
  assert.equal(pack.analysis.skills.length,40)
  assert.deepEqual(data(),before)
  const snapshot=await readSnapshot()
  snapshot.program.pairs[0].status='pending'
  assert.throws(()=>collect(snapshot,pack.recommendation))
  const fresh=await readSnapshot()
  assert.throws(()=>collect({...fresh,market:{...pack.demand,complete:false}},pack.recommendation))
  pack.recommendation.card.label='changed'
  assert.throws(()=>collect(fresh,pack.recommendation))
})
