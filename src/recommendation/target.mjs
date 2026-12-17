function describe(ctx,p){
  const module=ctx.modules.get(p.moduleId)
  const outcome=module.outcomes.find(o=>o.id===p.outcomeId)
  return {moduleId:module.id,title:module.title,origin:module.origin,outcome,pairId:p.id,
    status:p.status,reason:p.reason,demonstrated:p.demonstrated,checkedBy:p.checkedBy,missing:p.missing}
}

export function target(ctx,skill,choice){
  const {coverage,options,conceptId}=skill
  if(choice!==undefined && !options.some(o=>o.moduleId===choice))
    throw Error('Необоснованный выбор модуля '+choice)
  if(['covered','review'].includes(coverage)){
    const before=skill.pairIds.map(id=>ctx.pairs.get(id)).filter(p=>p.status===coverage).map(p=>describe(ctx,p))
    return {status:coverage,before,reason:coverage==='covered'?'Уже проверяется программой':'Нужна проверка сопоставления'}
  }
  if(!options.length) return {status:'review',reason:'Целевой модуль не определён'}
  const partial=options.filter(o=>ctx.program.byModule.some(m=>m.conceptId===conceptId &&
    m.moduleId===o.moduleId && m.status==='partial'))
  const preferred=partial.length?partial:options
  const selected=choice!==undefined ? options.find(o=>o.moduleId===choice) : preferred.length===1?preferred[0]:null
  if(!selected) return {status:'choose-module',options,reason:'Равно обоснованные варианты. Модуль выбирает методист'}
  const before=selected.basis.map(b=>describe(ctx,ctx.pairs.get(b.pairId)))
  const retained=skill.pairIds.map(id=>ctx.pairs.get(id)).filter(p=>p.status==='partial').map(p=>describe(ctx,p))
  return {status:'selected',moduleId:selected.moduleId,options,before,retained,
    reason:choice!==undefined?'Выбор методиста':options.length===1?'Единственное обоснованное место изменения':
      'Здесь уже проверяется часть операции'}
}
