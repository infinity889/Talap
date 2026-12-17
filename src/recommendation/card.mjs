import {proof} from './proof.mjs'
import {target} from './target.mjs'
import {exercise} from './material.mjs'

export function card(ctx,conceptId,{materials,keys},{moduleId,mode='automatic'}={}){
  const skill=ctx.concepts.get(conceptId)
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
