import {compare} from '../analysis-input.mjs'

function assess(skill){
  const {conceptId,label,rank,counts,coverage,options,holds}=skill
  const reasons=[]
  if(!(rank>0)) reasons.push('Нет активной или архивной вакансии')
  if(!counts.verifiedEmployers) reasons.push('Нет подтверждённого прямого нанимателя')
  if(coverage==='covered') reasons.push('Действие уже проверяется')
  else if(!['gap','partial'].includes(coverage)) reasons.push('Нужна проверка методиста')
  else if(!options.length) reasons.push('Целевой модуль не определён')
  return {conceptId,label,rank,counts,coverage,holds,reasons,eligible:!reasons.length && !holds.length}
}

export function select(skills){
  const considered=skills.map(assess).sort((a,b)=>
    (a.rank??Infinity)-(b.rank??Infinity) || compare(a.conceptId,b.conceptId))
  const first=considered.find(s=>s.eligible)
  if(!first) return {status:'no-candidate',conceptId:null,considered,
    reason:considered.length?'Нет обоснованной автоматической рекомендации':'Нет рыночных навыков'}
  return {status:'selected',conceptId:first.conceptId,rank:first.rank,considered,
    reason:'Первый допустимый навык по рейтингу спроса'}
}
