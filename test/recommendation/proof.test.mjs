import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'

import {proof} from '../../src/recommendation/proof.mjs'
import {aggregate} from '../../src/employer-demand/aggregate.mjs'

test('REC-07 synonyms, copies, agency and repeat hire preserve direct IDs',()=>{
  const c=structuredClone(ctx)
  const row=c.rows.get(id), source=c.sources.get('vac-004')
  const e=c.market.proof[row.evidenceIds[0]]
  const list=[e]
  for(const [n,primaryId] of [['copy',source.id],['repeat','repeat'],['agency','agency']]){
    const org=n==='agency'?{publisherRole:'agency',verifiedEmployerId:null,employer_id:'other'}:{}
    const v={...source,id:n,primaryId,...org}
    c.sources.set(n,v)
    list.push({...e,sourceId:n,evidenceId:n,primaryId,...org})
  }
  list.push({...e,evidenceId:'synonym',action:'регулировка'})
  c.market.proof=Object.fromEntries(list.map(e=>[e.evidenceId,e]))
  c.rows.set(id,aggregate(list)[0])
  const p=proof(c,id)
  assert.deepEqual(p.counts,{groups:3,publications:4,publishers:2,activeEmployers:0,verifiedEmployers:1})
  assert.equal(p.quotes.length,5)
  assert.equal(p.quotes.find(q=>q.sourceId==='copy').primaryId,source.id)
})
test('REC-08 pedagogical examples, published reviews and no review',()=>{
  const c=structuredClone(ctx), first=proof(c,plc)
  assert.equal(first.reviews[0].relation,'topic')
  assert.equal(proof(c,id).reviews.length,0)
  c.input.pedagogy=[{...c.input.pedagogy[0],origin:'published',conceptId:plc}]
  c.sources.get('review-2').origin='published'
  assert.equal(proof(c,plc).reviews[0].relation,'action')
  c.input.pedagogy=[]
  assert.deepEqual(proof(c,plc),{...first,reviews:[]})
})
test('REC-13 evidence must point to exact fragment',()=>{
  for(const change of [{fragmentId:'unknown'},{start:1},{quote:'other'}]){
    const c=structuredClone(ctx)
    Object.assign(c.market.proof[c.rows.get(id).evidenceIds[0]],change)
    assert.throws(()=>proof(c,id),/vac-004/)
  }
})
