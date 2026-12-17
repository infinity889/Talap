import test from 'node:test'
import assert from 'node:assert/strict'
import { loadInput } from '../../src/analysis-input.mjs'
import { demand } from '../../src/employer-demand/check.mjs'

test('ED-01/09/13/14. Реальные значения, проверяемые отрывки и границы предмета',async()=>{
 const data=await loadInput()
 const report=demand(data)
 assert.equal(report.rows.length,40)
 assert.equal(report.summary.all.publishers,13)
 assert.equal(report.summary.all.groups,21)
 assert.equal(report.summary.all.direct,5)
 assert.equal(report.summary.selected.verifiedEmployers,4)
 const plc=report.rows.find(r=>r.conceptId==='diagnose/plc')
 assert.deepEqual(plc.publications,['vac-001','vac-002'])
 assert.deepEqual(plc.byStatus.archived,plc.publications)
 assert.equal(plc.byRole.agency.length,1)
 assert.equal(plc.byRole.unknown.length,1)
 assert.equal(plc.counts.verifiedEmployers,0)
 assert.equal(report.rows.find(r=>r.conceptId==='diagnose/plc-logic').rank,null)
 const other=demand({...data,market:data.market.filter(e=>!e.conceptId.includes('plc'))})
 assert.ok(!other.rows.some(r=>r.conceptId.includes('plc')))
 data.market[0].start++
 assert.throws(()=>demand(data))
})
test('ED-05/06/11/12. Роль, аудит, неполнота и пустой набор',async()=>{
 const data=await loadInput()
 const original=demand(data)
 const subset={...data,pedagogy:[],market:[...data.market].reverse()}
 assert.deepEqual(demand(subset).rows,original.rows)
 assert.equal(demand({...data,roles:[]}).summary.selected.verifiedEmployers,0)
 assert.equal(demand({...data,market:[]}).rows.length,0)
 const preview=demand({...data,meta:{...data.meta,complete:false,pending:['missing']}})
 assert.ok(preview.rows.every(r=>r.rank===null))
 assert.equal(precise(original),true)
 function precise(report){return report.rows.every(row=>row.evidenceIds.every(id=>
   report.proof[id].sourceType==='vacancy'&&report.proof[id].decision==='accepted'))}
})
