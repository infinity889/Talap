import test from 'node:test'
import assert from 'node:assert/strict'
import { roleOf } from '../../src/employer-demand/evidence.mjs'
import { loadInput } from '../../src/analysis-input.mjs'
import { demand } from '../../src/employer-demand/check.mjs'

test('ED-05. Противоречие, неверная дата и неизвестная отрасль',()=>{
  const v={id:'v',employer_id:'e',sourceUrl:'https://example.org/v'}
  const r={sourceId:'v',verifiedEmployerId:'e',sourceUrl:v.sourceUrl,checkedOn:'2026-12-17',
    publisherRole:'direct',sectorVerified:true,basis:'Публикация прямого нанимателя'}
  for(const entries of [[r,r],[{...r,sourceUrl:'other'}],[{...r,basis:''}],[{...r,checkedOn:'2026-02-30'}]]){
    assert.equal(roleOf(v,entries).publisherRole,'unknown')
  }
  assert.equal(roleOf(v,[{...r,sectorVerified:false}]).sectorVerified,false)
  assert.equal(roleOf(v,[{...r,publisherRole:'agency'}]).verifiedEmployerId,null)
})

test('ED-06. Педагогические источники не участвуют в рейтинге и фильтрах',async()=>{
  const data=await loadInput(), baseline=demand(data)
  data.pedagogy.push({...data.pedagogy[0],origin:'published',conceptId:baseline.rows[0].conceptId,evidenceId:'review-extra'})
  const extra=demand(data)
  assert.deepEqual(extra.rows,baseline.rows)
  assert.equal(extra.pedagogy.published.length,1)
  assert.equal(extra.pedagogy.example.length,1)
  assert.equal(extra.audit.excluded.length,50)
  assert.ok(extra.audit.excluded.every(r=>r.reason))
  assert.ok(extra.rows.every(r=>r.evidenceIds.every(id=>extra.proof[id].origin==='published')))
  assert.equal(demand(data,{statuses:['active'],roles:['direct']}).rows.length,0)
})
