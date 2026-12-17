import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'
import {json} from '../../src/skill-evidence/cache.mjs'
const materials=json('data/recommendation/materials.json'),keys=json('data/recommendation/keys.json')

import {defense,readiness} from '../../src/recommendation/defense.mjs'
import {select} from '../../src/recommendation/select.mjs'
const bundle={materials,keys,defense:json('data/recommendation/defense.json')}
test('REC-15 real published quotes and limitations',()=>{
  const d=defense(ctx,bundle)
  assert.equal(d.status,'insufficient')
  assert.equal(d.card.mode,'example')
  assert.equal(d.card.evidence.counts.verifiedEmployers,0)
  assert.equal(d.card.evidence.counts.publishers,2)
  assert.deepEqual(d.card.evidence.quotes.map(e=>e.sourceId).sort(),['vac-001','vac-002'])
  assert.deepEqual(d.card.evidence.quotes.map(e=>e.publisherRole).sort(),['agency','unknown'])
  assert.ok(d.card.evidence.quotes.every(e=>e.status==='archived'))
  assert.equal(d.card.evidence.reviews[0].sourceId,'review-2')
})
test('REC-17 independent employers and active subset',()=>{
  for(const [all,active,status] of [[['a','a'],[],'insufficient'],[['a','b'],[],'historical'],
    [['a','b'],['b'],'historical'],[['a','b'],['a','b'],'active']])
    assert.equal(readiness({verifiedEmployers:all,activeEmployers:active}).status,status)
})
test('REC-18 no skill, covered skill and competing priority',()=>{
  const c=structuredClone(ctx), s=c.concepts.get(plc)
  c.concepts.delete(plc)
  assert.equal(defense(c,bundle).status,'absent')
  c.concepts.set(plc,s)
  s.coverage='covered'
  assert.equal(defense(c,bundle).card.status,'covered')
  s.coverage='gap'
  s.counts.verifiedEmployers=2
  s.holds=[]
  assert.equal(select([...c.concepts.values()]).conceptId,id)
})
