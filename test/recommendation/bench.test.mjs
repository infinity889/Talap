import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'
import {json} from '../../src/skill-evidence/cache.mjs'
const materials=json('data/recommendation/materials.json'),keys=json('data/recommendation/keys.json')

import {checkExample} from '../../src/recommendation/material.mjs'
import {card} from '../../src/recommendation/card.mjs'

test('REC-16 hidden fault, two observations and evidence-based conclusion',()=>{
  const r=card(ctx,plc,{materials,keys})
  assert.equal(r.status,'ready')
  assert.equal(r.place.before[0].outcome.id,'outcome-2')
  assert.equal(r.mode,'example')
  const answer={channel:'B',observations:['11→10','01→00'],referenceChecked:true,sourceConfirmed:true}
  assert.deepEqual(checkExample(r.teacher,answer),[])
  for(const bad of [{address:1},{...answer,channel:'A'},{...answer,observations:['11→10']},
    {...answer,referenceChecked:false},{channel:'B'},{...answer,sourceConfirmed:false}])
    assert.ok(checkExample(r.teacher,bad).length)
  assert.ok(!JSON.stringify(r.student).includes('11→10'))
  const other=card(ctx,plc,{materials:materials.map(m=>m.conceptId===plc?{...m,variant:'alternate'}:m),keys})
  assert.equal(other.status,'ready')
  assert.ok(checkExample(other.teacher,answer).length)
  assert.deepEqual(checkExample(other.teacher,{...answer,channel:'A',observations:['11→01','10→00']}),[])
  assert.deepEqual(other.student,r.student)
})
