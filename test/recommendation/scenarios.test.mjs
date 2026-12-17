import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'

import {build,readBundle} from '../../src/recommendation/check.mjs'
import {checkExample} from '../../src/recommendation/material.mjs'
const bundle=readBundle()

test('REC-08 every concept can be inspected, including review-only skills outside selection',()=>{
  const first=build(ctx,bundle)
  for(const item of ctx.program.byConcept){
    const {card}=build(ctx,bundle,item.conceptId)
    assert.equal(card.conceptId,item.conceptId)
    if(!item.market){
      assert.equal(card.mode,'example')
      assert.equal(card.rank,null)
      assert.equal(card.evidence.counts.verifiedEmployers,0)
      assert.equal(card.evidence.reviews[0].sourceId,'review-2')
      assert.ok(!first.selection.considered.some(s=>s.conceptId===item.conceptId))
    }
  }
})

test('REC-10,12,15,16 trace both exercises from sources to instructor-only answers',()=>{
  const r=build(ctx,bundle)
  for(const [name,entry] of [['automatic',r.card],['defense',r.defense.card]]){
    assert.equal(entry.status,'ready')
    const e=entry.evidence.quotes.find(q=>q.evidenceId===entry.evidenceId)
    assert.ok(ctx.sources.get(e.sourceId).text.includes(entry.excerpt))
    assert.equal(entry.teacher,undefined)
    assert.equal(entry.variant,r.teacher[name].variant)
    const key=r.teacher[name]
    const success=Object.fromEntries(key.checks.map(c=>[c.field,c.expected]))
    assert.deepEqual(checkExample(key,success),[])
    assert.ok(checkExample(key,{}).length)
    assert.ok(!JSON.stringify(entry.student).includes(key.solution))
  }
  assert.equal(r.defense.status,'insufficient')
  assert.equal(r.manual,null)
})
test('REC-06,14,18 no candidate, no PLC and changed input never force a fixed winner',()=>{
  const c=structuredClone(ctx)
  c.analysis.skills=[]
  c.concepts.clear()
  const empty=build(c,bundle)
  assert.equal(empty.selection.status,'no-candidate')
  assert.equal(empty.defense.status,'absent')
  assert.equal(empty.card,null)
  const first=build(ctx,bundle)
  const decision={basisKey:first.meta.basisKey,author:'Тест',reason:'Разбор стенда',date:'2026-12-17',
    conceptId:plc,moduleId:'module-2'}
  const next=build(ctx,{...bundle,decisions:[decision]})
  assert.deepEqual(next.selection,first.selection)
  assert.deepEqual(next.card,first.card)
  assert.equal(next.manual.card.mode,'example')
  assert.notEqual(next.meta.recommendationKey,first.meta.recommendationKey)
  assert.equal(build(ctx,{...bundle,materials:[]}).card.status,'review')
})
test('REC-14 defense configuration is part of the edition, including absent scenarios',()=>{
  const changed=build(ctx,{...bundle,defense:{conceptId:plc,version:2}})
  assert.notEqual(changed.meta.recommendationKey,build(ctx,bundle).meta.recommendationKey)
})
