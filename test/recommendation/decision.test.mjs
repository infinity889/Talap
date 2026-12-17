import test from 'node:test'
import assert from 'node:assert/strict'
import {readSnapshot,verify} from '../../src/recommendation/input.mjs'
const ctx=verify(await readSnapshot())
const id='adjust/instrument', plc='diagnose/plc'
import {json} from '../../src/skill-evidence/cache.mjs'
const materials=json('data/recommendation/materials.json'),keys=json('data/recommendation/keys.json')

import {basisKey} from '../../src/recommendation/version.mjs'
import {manual} from '../../src/recommendation/decision.mjs'
const bundle={materials,keys}
const basis=basisKey(ctx,bundle)
const d={author:'Тестовый методист',date:'2026-12-17',reason:'Сверка примера',conceptId:id,moduleId:'module-1',basisKey:basis}

test('REC-09,14 explicit choice, conflict and invalid selection',()=>{
  const apply=(...decisions)=>manual(ctx,{...bundle,decisions},basis)
  const r=apply(d)
  assert.equal(r.card.mode,'manual')
  assert.deepEqual(r.decision,d)
  assert.equal(apply(d,d).status,'review')
  for(const patch of [{author:''},{reason:''},{date:'2026-02-31'},{conceptId:'bad'},{moduleId:'other'},{basisKey:null}])
    assert.throws(()=>apply({...d,...patch}))
  assert.equal(apply({...d,conceptId:plc,moduleId:'module-2'}).card.mode,'example')
})
test('REC-13,14 changes invalidate the choice, history stays',()=>{
  const c=structuredClone(ctx)
  c.input.modules[0].outcomes[0].criterion+='!'
  for(const next of [basisKey(c,bundle),basisKey(ctx,{...bundle,keys:[]}),
    basisKey(ctx,{...bundle,materials:[{...materials[0],version:2}]})]){
    assert.notEqual(next,basis)
    const decisions=[d]
    assert.equal(manual(ctx,{...bundle,decisions},next).status,'stale')
    assert.deepEqual(decisions,[d])
  }
  assert.equal(basisKey(ctx,{...bundle,decisions:[d]}),basis)
})
