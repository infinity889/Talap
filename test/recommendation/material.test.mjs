import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'
import {json} from '../../src/skill-evidence/cache.mjs'
const materials=json('data/recommendation/materials.json'),keys=json('data/recommendation/keys.json')

import {exercise,checkExample} from '../../src/recommendation/material.mjs'
import {proof} from '../../src/recommendation/proof.mjs'
import {target} from '../../src/recommendation/target.mjs'
const s=ctx.concepts.get(id), key=keys[0]
const build=m=>exercise(s,target(ctx,s),proof(ctx,id),[m],keys)
test('REC-10,11 reject vague goal, wrong object, missing criterion or answer',()=>{
  assert.equal(build(materials[0]).status,'ready')
  for(const change of [{action:'Ознакомиться с автоматизацией'},{object:'насос'},
    {criterion:''},{criterion:'Уметь работать'},{action:'Установить'},{object:'показания насоса'},
    {sourceAction:'ремонт'},{variant:'unknown'},{equipment:[]}]){
    const r=build({...materials[0],...change})
    assert.equal(r.status,'review')
    assert.ok(r.reason)
  }
})
test('REC-12 correct sign, repeat measurements and tolerance inclusive',()=>{
  const work={correction:-0.4,after:[10,20,30],signExplained:true}
  assert.deepEqual(checkExample(key,work),[])
  assert.deepEqual(checkExample(key,{...work,after:[9.9,20.1,30]}),[])
  for(const change of [{correction:0.4},{after:[10.2,20,30]},{after:[10,20]},{signExplained:false},{after:[]}]){
    assert.ok(checkExample(key,{...work,...change}).length)
  }
})

test('REC-11 changed source constraints must not silently reuse a task',()=>{
  const market=proof(ctx,id)
  market.quotes[0].qualifiers=['только по инструкции изготовителя']
  assert.equal(exercise(s,target(ctx,s),market,materials,keys).status,'review')
})
