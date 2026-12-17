import { mkdir } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { loadInput,distinct,compare,hash } from '../analysis-input.mjs'
import { save } from '../skill-evidence/export.mjs'
import { aggregate,select,matches } from './aggregate.mjs'
import { checkedEvidence } from './evidence.mjs'
import { rank } from './rank.mjs'
import { audit } from './audit.mjs'

export const output='output/employer-demand/'
export const rulesVersion='1.0.0'
export function demand(input, options={}) {
  const filters=select(options)
  const {rows:all,roles}=checkedEvidence(input)
  const selected=all.filter(r=>matches(r,filters)).sort((a,b)=>compare(a.evidenceId,b.evidenceId))
  const proof=Object.fromEntries(selected.map(e=>[e.evidenceId,e]))
  const rows=rank(aggregate(selected,filters),input.meta.complete)
  for(const row of rows){
    if(row.evidenceIds.some(id=>proof[id]?.conceptId!==row.conceptId)) throw Error('Broken proof '+row.conceptId)
  }
  const vacancies=input.report.vacancies
  const filteredOut=distinct(all.filter(e=>!matches(e,filters)).map(e=>e.evidenceId))
  const count=field=>distinct(rows.flatMap(g=>g[field])).length
  const summary={
    all:{publications:vacancies.length,groups:input.groups.length,publishers:distinct(vacancies.map(v=>v.employer_id)).length,
      direct:distinct([...roles.values()].map(r=>r.verifiedEmployerId).filter(Boolean)).length,
      byStatus:Object.fromEntries(select().statuses.map(s=>[s,vacancies.filter(v=>v.status===s).length]))},
    selected:{concepts:rows.length,publications:count('publications'),groups:count('groups'),
      publishers:count('publishers'),verifiedEmployers:count('verifiedEmployers'),activeEmployers:count('activeEmployers')}
  }
  return {...input.meta,schemaVersion:'talap-demand-1',rulesVersion,filters,
    demandKey:hash([input.meta,filters,rulesVersion,input.roles]),summary,rows,proof,...audit(input,roles,filteredOut)}
}
export async function publish(report,dir=output) {
  const filtered=report.filters.statuses.length!==3 || report.filters.roles.length!==3
  const file=!report.complete?'preview.json':filtered?'filtered.json':'report.json'
  await mkdir(dir,{recursive:true})
  await save(dir+file,report)
  return file
}
if(import.meta.main){
  const {values}=parseArgs({options:{strict:{type:'boolean'},offline:{type:'boolean'},
    role:{type:'string',multiple:true},status:{type:'string',multiple:true}}})
  const report=demand(await loadInput(),{statuses:values.status,roles:values.role})
  console.log(await publish(report),report.summary)
  if(!report.complete){
    console.error('Pending',report.pending)
    if(values.strict) process.exitCode=1
  }
}
