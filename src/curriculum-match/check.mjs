import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { loadInput } from '../analysis-input.mjs'
import { json } from '../skill-evidence/cache.mjs'
import { save } from '../skill-evidence/export.mjs'
import { pairs } from './pairs.mjs'
import { aggregate } from './aggregate.mjs'
import { verified } from './cache.mjs'
import { output,cache } from './export.mjs'

export function match(input,raw,decisions=[]){
  const matrix=pairs(input)
  const ready=verified(raw,matrix.filter(r=>!r.manual))
  return aggregate(input,matrix,ready,decisions)
}
export async function publish(report,dir=output) {
  await mkdir(dir,{recursive:true})
  const file=report.complete?'report.json':'preview.json'
  if(report.complete) {
    await save(dir+'review.json',report.pairs.filter(p=>p.status==='review'))
  }
  await save(dir+file,report)
  return file
}
export function local(input){
  const path=cache+'responses.json'
  return match(input,existsSync(path)?json(path):null,json('data/curriculum-match/decisions.json'))
}
if(import.meta.main){
  const report=local(await loadInput())
  const counts=Object.entries(Object.groupBy(report.byConcept,c=>c.status)).map(([s,list])=>[s,list.length])
  console.log(await publish(report),report.completed,'/',report.expected,Object.fromEntries(counts))
  if(!report.complete){
    console.error('Pending',report.pendingSources,report.pending.length,'pairs')
    if(process.argv.includes('--strict')) process.exitCode=1
  }
}
