import { test } from 'node:test'
import assert from 'node:assert/strict'
import { uploads, completed, checkOwner } from '../../.agents/skills/lightning-ai/scripts/match.mjs'
import { payload } from '../../src/curriculum-match/export.mjs'
import { hash } from '../../src/analysis-input.mjs'
import { pairKey } from '../../src/curriculum-match/pairs.mjs'

test('Studio. Защита передачи и журналов соседней задачи',()=>{
  assert.deepEqual(uploads,['scripts/match_batch.py','scripts/match-inference.json','data/curriculum-match/work/match-inputs.json'])
  assert.throws(()=>checkOwner('OTHER','wanted'))
  assert.throws(()=>checkOwner('MATCH\nwrong\nCOMPLETE wanted','wanted'))
  assert.equal(checkOwner('MATCH\nwanted\nlog','wanted'),'MATCH')
  assert.equal(completed('COMPLETE wanted\nError','wanted'),false)
  assert.ok(completed('COMPLETE wanted\n','wanted'))
  const id=hash('test')
  const request={skill:'repair',sources:['mail@example.org'],qualifiers:[],module:'sample',
    outcome:'repair',action:'repair',object:'pump',criterion:'works'}
  assert.throws(()=>payload([{id,request,key:pairKey(id,request)}]))
})
