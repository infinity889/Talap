import test from 'node:test'
import assert from 'node:assert/strict'
import { metrics } from '../../scripts/evaluate-match.mjs'

test('CM-16. Пропуски не улучшают полноту, нулевой знаменатель явно отмечен',()=>{
 const r=metrics([{expected:'covered',predicted:'covered'},{expected:'covered',predicted:'pending'},
   {expected:'gap',predicted:'covered'},{expected:'review',predicted:'review'}])
 assert.equal(r.classes.covered.precision,0.5)
 assert.equal(r.classes.covered.recall,0.5)
 assert.equal(r.classes.partial.recall,null)
 assert.equal(r.reviewShare,0.25)
 assert.equal(r.pending,1)
 assert.equal(r.matrix.gap.covered,1)
})
