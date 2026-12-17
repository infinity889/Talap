import {proof,reviewsFor} from './proof.mjs'
import {target} from './target.mjs'
import {exercise} from './material.mjs'

export function card(ctx,conceptId,{materials,keys},{moduleId,mode='automatic'}={}){
  const skill=ctx.concepts.get(conceptId)
  if(!skill && mode==='inspection'){
    const item=ctx.program.byConcept.find(p=>!p.market && p.conceptId===conceptId)
    if(item) return {conceptId,label:item.label,coverage:item.status,mode:'example',rank:null,
      status:'review',reason:'Только педагогические основания. Рыночный спрос не установлен.',
      place:target(ctx,{...item,coverage:item.status}),
      evidence:{quotes:[],reviews:reviewsFor(ctx,conceptId),
        counts:{publications:0,groups:0,publishers:0,verifiedEmployers:0,activeEmployers:0}}}
  }
  if(!skill) throw Error('Неизвестный навык '+conceptId)
  const evidence=proof(ctx,conceptId)
  const place=target(ctx,skill,moduleId)
  const example=!evidence.counts.verifiedEmployers || !skill.rank
  const base={conceptId,label:skill.label,mode:example?'example':mode,rank:skill.rank,
    coverage:skill.coverage,holds:skill.holds,evidence,place,
    limitation:example?'Учебный пример. Прямой спрос не подтверждён.':
      evidence.historicalOnly?'Подтверждено только в архиве':null}
  if(place.status!=='selected') return {...base,status:place.status,reason:place.reason}
  const task=exercise(skill,place,evidence,materials,keys)
  return {...base,...task,reason:task.reason??place.reason}
}
