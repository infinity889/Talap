import {parseArgs} from 'node:util'
import {hash} from '../analysis-input.mjs'
import {json} from '../skill-evidence/cache.mjs'
import {readSnapshot,verify} from './input.mjs'
import {select} from './select.mjs'
import {card} from './card.mjs'
import {manual} from './decision.mjs'
import {defense} from './defense.mjs'
import {basisKey,resultKey,schemaVersion,rulesVersion} from './version.mjs'
import {publish} from './publish.mjs'

export function readBundle(){
  return Object.fromEntries(['materials','keys','defense','decisions'].map(name=>
    [name,json('data/recommendation/'+name+'.json')]))
}

export function build(ctx,bundle,inspect){
  const {skills,schemaVersion:analysisSchema,...source}=ctx.analysis
  const meta={...source,analysisSchema,schemaVersion,rulesVersion,basisKey:basisKey(ctx,bundle),
    sources:ctx.market.summary.all,modules:ctx.modules.size,reviews:ctx.input.report.reviews.length,
    comparisons:ctx.program.completed,concepts:skills.length,defenseKey:hash(bundle.defense)}
  const teacher={}
  function separate(name,entry){
    if(entry?.teacher){
      teacher[name]=entry.teacher
      delete entry.teacher
    }
    return entry
  }
  if(inspect!==undefined){
    const inspected=card(ctx,inspect,bundle,{mode:'inspection'})
    return {meta,card:separate('inspection',inspected),teacher}
  }
  const selection=select(skills)
  const primary=selection.conceptId?card(ctx,selection.conceptId,bundle):null
  const choice=manual(ctx,bundle,meta.basisKey)
  const example=defense(ctx,bundle)
  separate('manual',choice?.card)
  separate('defense',example.card)
  const report={meta,selection,card:separate('automatic',primary),manual:choice,defense:example,teacher}
  meta.recommendationKey=resultKey(report)
  return report
}

export async function run({dir,snapshot,bundle,inspect}={}){
  const ctx=verify(snapshot??await readSnapshot())
  const report=build(ctx,bundle??readBundle(),inspect)
  if(inspect===undefined) await publish(report,dir)
  return report
}

if(import.meta.main){
  try{
    const {values}=parseArgs({options:{offline:{type:'boolean'},strict:{type:'boolean'},inspect:{type:'string'}}})
    const r=await run({inspect:values.inspect})
    if(values.inspect!==undefined) console.log(JSON.stringify(r,null,2))
    else {
      console.log('output/recommendation/report.json',r.meta.recommendationKey)
      console.log(r.card?.label??r.selection.reason,r.card?.status??r.selection.status,r.card?.limitation??'')
      console.log('Защита —',r.defense.reason)
    }
  } catch(error){
    console.error('invalid-input —',error.message)
    process.exitCode=1
  }
}
