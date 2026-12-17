import test from 'node:test'
import assert from 'node:assert/strict'
import { simulated } from '../analysis-fixtures.mjs'
import { match } from '../../src/curriculum-match/check.mjs'
import { loadInput } from '../../src/analysis-input.mjs'
import { verified } from '../../src/curriculum-match/cache.mjs'
import { pairs } from '../../src/curriculum-match/pairs.mjs'

test('CM-11/12/13. Отсутствие ответа, подмена и инвалидация',async()=>{
  const input=await loadInput(), raw=simulated(input)
  assert.equal(match(input,null).pending.length,123)
  assert.equal(match(input,{...raw,version:'old'}).pending.length,123)
  assert.throws(()=>verified(raw,pairs(input),{strict:true,batchId:'different'}))
  assert.throws(()=>match(input,{...raw,results:[...raw.results,raw.results[0]]}))
  const damaged=structuredClone(raw)
  damaged.results[0].answer.test='full'
  assert.throws(()=>match(input,damaged))
  input.modules[1].outcomes[0].criterion+=' Другая проверка.'
  const partial=match(input,raw)
  assert.equal(partial.completed,82)
  assert.equal(partial.pending.length,41)
  assert.ok(partial.byConcept.every(r=>r.status==='pending'))
})
test('CM-04/14/15. Одно оборудование не доказывает действие, изменение задания устраняет пробел',async()=>{
  const data=await loadInput()
  const status=()=>match(data,simulated(data,p=>p.conceptId==='diagnose/plc'&&p.moduleId==='module-2'?'covered':'unrelated'))
    .byConcept.find(c=>c.conceptId==='diagnose/plc').status
  assert.equal(status(),'review')
  const c=match(data,simulated(data))
  const plc=c.byConcept.find(c=>c.conceptId==='diagnose/plc')
  assert.equal(plc.status,'gap')
  assert.deepEqual(plc.options.map(i=>i.moduleId),['module-2'])
  assert.equal(c.byConcept.find(c=>c.conceptId==='diagnose/digital-positioner').options.length,0)
  const goal=data.modules[1].outcomes[0]
  Object.assign(goal,{text:'Диагностировать отказ ПЛК на стенде и подтвердить причину измерениями.',
    action:'Диагностировать',object:'ПЛК',criterion:'Место и причина отказа ПЛК сверены с эталоном по измерениям.'})
  assert.equal(status(),'covered')
  goal.text='Локализовать отказ ПЛК по измерениям на стенде.'
  goal.action='Локализовать'
  assert.equal(status(),'covered')
})
test('CM-09/10/16. Ручная языковая проверка и независимость от отзывов и сценария',async()=>{
  const data=await loadInput()
  const raw=simulated(data), first=match(data,raw)
  const noReview=match({...data,pedagogy:[]},raw)
  assert.deepEqual(noReview.byConcept,first.byConcept.filter(c=>c.market))
  const noPLC={...data,market:data.market.filter(e=>!e.conceptId.includes('plc')),pedagogy:[]}
  assert.ok(!match(noPLC,raw).byConcept.some(c=>c.conceptId.includes('plc')))
  const [one]=data.market
  const kk=match({...data,market:[{...one,language:'kk'}],pedagogy:[]},raw)
  assert.equal(kk.review.length,3)
  assert.equal(kk.byConcept[0].status,'review')
})

test('CM-05. Проверка сигнала как часть локализации причины отказа',async()=>{
  const data=await loadInput()
  data.market=[{...data.market[0],conceptId:'diagnose/sensor',
    canonicalLabel:'Диагностика отказа датчика',
    quote:'Для поиска причины отказа датчика проверить сигнал и установить причину.'}]
  data.pedagogy=[]
  Object.assign(data.modules[0].outcomes[0],{text:'При диагностике отказа датчика проверить наличие сигнала.',
    object:'Сигнал датчика',action:'Проверить',criterion:'Значение измеренного сигнала записано правильно.'})
  const raw=simulated(data,p=>p.moduleId==='module-1'?'substep':'unrelated')
  const c=match(data,raw)
  assert.equal(c.byConcept[0].status,'partial')
  const pair=c.pairs.find(r=>r.status==='partial')
  assert.equal(pair.demonstrated,data.modules[0].outcomes[0].text)
  assert.ok(pair.missing && pair.checkedBy && pair.reason)
})
