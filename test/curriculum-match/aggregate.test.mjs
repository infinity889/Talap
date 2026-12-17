import test from 'node:test'
import assert from 'node:assert/strict'
import { rollup } from '../../src/curriculum-match/aggregate.mjs'
import { classify,validateAnswer } from '../../src/curriculum-match/validate.mjs'
import { resolve } from '../../src/curriculum-match/review.mjs'
import { pairKey,config } from '../../src/curriculum-match/pairs.mjs'
import { hash } from '../../src/analysis-input.mjs'

test('CM-08/09/12. Сводка не складывает частичное покрытие и не скрывает пропуски',()=>{
 const result=(...list)=>rollup(list.map(status=>({status})))
 assert.equal(result('partial','partial'),'partial')
 assert.equal(result('partial','review'),'review')
 assert.equal(result('covered','gap'),'covered')
 assert.equal(result('covered','pending'),'pending')
 assert.equal(result('gap','gap'),'gap')
 assert.equal(result(),'pending')
})
test('CM-04/05/06. Проверка части операции, другого объекта и противоречий',()=>{
 assert.equal(classify(config.verdicts.substep),'partial')
 assert.equal(classify(config.verdicts.other_task),'gap')
 assert.equal(classify(config.verdicts.unrelated),'gap')
 assert.equal(classify({...config.verdicts.covered,object:'other'}),'review')
})
test('CM-09/11/13. Ручное решение связано с конкретным сравнением',()=>{
 const pair={id:'id',request:{criterion:'A'}}
 pair.key=pairKey(pair.id,pair.request)
 const answer=config.verdicts.unclear
 const row={...pair,answer,attempts:1,seconds:1,status:'ok',checksum:hash([pair.key,answer])}
 assert.equal(validateAnswer(pair,row),answer)
 assert.throws(()=>validateAnswer({...pair,request:{criterion:'B'}},row))
 assert.throws(()=>validateAnswer(pair,{...row,answer:{...answer,criterion:'fake'}}))
 const auto=resolve(pair,'review',row,[])
 const decision={reviewKey:auto.reviewKey,reviewer:'test',reason:'Проверено по исходному тексту',
   reviewedAt:'2026-12-17',status:'gap'}
 assert.equal(resolve(pair,'review',row,[decision]).status,'gap')
 assert.equal(resolve(pair,'review',row,[decision,decision]).status,'review')
 assert.equal(resolve({...pair,key:'new'},'review',row,[decision]).status,'review')
 assert.equal(resolve(pair,'pending',undefined,[decision]).status,'pending')
})
