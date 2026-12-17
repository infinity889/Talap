import {card} from './card.mjs'

export function readiness({verifiedEmployers,activeEmployers}){
  const all=new Set(verifiedEmployers)
  const active=new Set(activeEmployers.filter(id=>all.has(id)))
  if(active.size>=2) return {status:'active',reason:'Подтверждены несколько активных прямых нанимателей'}
  if(all.size>=2) return {status:'historical',reason:'Несколько нанимателей за весь период. Активных подтверждений меньше двух.'}
  return {status:'insufficient',reason:'Для защиты нужны минимум два разных подтверждённых прямых нанимателя. Условие не выполнено.'}
}

export function defense(ctx,bundle){
  const {conceptId}=bundle.defense
  if(!conceptId) throw Error('Не задан навык защиты')
  if(!ctx.concepts.has(conceptId)) return {conceptId,status:'absent',reason:'В снимке нет такого рыночного навыка'}
  return {conceptId,...readiness(ctx.rows.get(conceptId)),card:card(ctx,conceptId,bundle,{mode:'example'})}
}
