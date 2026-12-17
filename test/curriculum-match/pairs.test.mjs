import test from 'node:test'
import assert from 'node:assert/strict'
import { loadInput } from '../../src/analysis-input.mjs'
import { pairs } from '../../src/curriculum-match/pairs.mjs'
test('CM-01/02/07/10/13. Матрица, повтор и смена критерия',async()=>{
 const data=await loadInput()
 const first=pairs(data)
 assert.equal(first.filter(p=>p.market).length,120)
 assert.equal(new Set(first.map(p=>p.id)).size,123)
 data.market.push({...data.market[0], evidenceId:'duplicate'})
 data.modules[1].outcomes[0].criterion+=' Новый критерий.'
 const next=pairs(data)
 assert.equal(next.filter((p,i)=>p.key===first[i].key).length,82)
 data.modules[1].outcomes.push({...data.modules[1].outcomes[0],id:'new'})
 assert.equal(pairs(data).length,164)
 data.modules[1].outcomes[0].criterion=''
 assert.throws(()=>pairs(data))
})
