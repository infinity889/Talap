import {card} from './card.mjs'

export function manual(ctx,bundle,basisKey){
  const {decisions}=bundle
  if(!Array.isArray(decisions)) throw Error('Ожидался список решений')
  for(const d of decisions){
    if(![d.author,d.reason,d.conceptId,d.moduleId,d.basisKey,d.date].every(s=>typeof s==='string' && s.trim()) ||
      !/^[a-f0-9]{64}$/.test(d.basisKey) || !Number.isFinite(Date.parse(d.date)) ||
      new Date(d.date).toISOString().slice(0,10)!==d.date)
      throw Error('Неполное решение методиста '+d.conceptId)
  }
  const current=decisions.filter(d=>d.basisKey===basisKey)
  if(!current.length) return decisions.length?
    {status:'stale',reason:'Основания изменились. Нужна повторная проверка.'}:null
  if(current.length>1) return {status:'review',reason:'Несколько решений на одном основании',conflicts:current}
  const decision=current[0]
  const chosen=card(ctx,decision.conceptId,bundle,{mode:'manual',moduleId:decision.moduleId})
  return {decision,status:chosen.status,card:chosen}
}
