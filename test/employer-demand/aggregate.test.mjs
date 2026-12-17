import test from 'node:test'
import assert from 'node:assert/strict'
import { aggregate } from '../../src/employer-demand/aggregate.mjs'
import { rank } from '../../src/employer-demand/rank.mjs'
const ev = {conceptId:'read/diagram',canonicalLabel:'Чтение схем',origin:'published',sourceType:'vacancy',
  sourceId:'one',primaryId:'one',kind:'action',decision:'accepted',status:'active',employer_id:'a',
  verifiedEmployerId:'a',sectorVerified:true,publisherRole:'direct',evidenceId:'first'}
const copy={...ev,sourceId:'copy',evidenceId:'second'}
const b={...ev,sourceId:'b',primaryId:'b',employer_id:'b',verifiedEmployerId:'b',evidenceId:'third'}

test('ED-02/03/15. Две вакансии одного работодателя, копия, синоним и другой наниматель',()=>{
 const [group]=aggregate([ev,copy,b,{...ev,evidenceId:'synonym',language:'en'},
   {...ev,primaryId:'two',sourceId:'two',evidenceId:'fourth'}])
 assert.deepEqual(group.counts,{publications:4,groups:3,publishers:2,verifiedEmployers:2,activeEmployers:2})
 assert.equal(group.evidenceIds.length,5)
 assert.equal(aggregate([ev,copy])[0].counts.verifiedEmployers,1)
 assert.equal(aggregate([ev,{...ev,conceptId:'draft/diagram'}]).length,2)
})
test('ED-04/05/07/08. Срез по публикации до исключения копий',()=>{
 const archive={...copy,status:'archived'}
 const paused={...b,status:'suspended'}
 const agency={...b,publisherRole:'agency',status:'archived',verifiedEmployerId:null}
 assert.equal(aggregate([archive],{statuses:['active']}).length,0)
 assert.equal(aggregate([ev,archive])[0].counts.groups,1)
 assert.deepEqual(aggregate([ev,archive])[0].byStatus.archived,['one'])
 assert.deepEqual(aggregate([ev,archive,paused])[0].counts,{publications:3,groups:2,publishers:2,verifiedEmployers:1,activeEmployers:1})
 assert.equal(aggregate([ev,agency],{statuses:['active'],roles:['agency']}).length,0)
 assert.equal(aggregate([ev],{roles:[]}).length,0)
 assert.throws(()=>aggregate([ev],{roles:['invalid']}))
 assert.equal(aggregate([{...ev,sectorVerified:false},agency,paused])[0].counts.verifiedEmployers,0)
})
test('ED-10. Порядок рейтинга, равенство, только приостановленные',()=>{
 const rows=[ev,{...ev,conceptId:'a'},...[1,2,3].map(i=>({...ev,conceptId:'z',status:'archived',
   primaryId:String(i),verifiedEmployerId:String(i)})),{...b,conceptId:'aa',status:'suspended'}]
 const sorted=rank(aggregate(rows))
 assert.deepEqual(sorted.map(s=>s.conceptId),['a','read/diagram','z','aa'])
 assert.equal(sorted.at(-1).rank,null)
 assert.deepEqual(rank(aggregate(rows.reverse())),sorted)
})
