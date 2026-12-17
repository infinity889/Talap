import {compare} from '../analysis-input.mjs'

function cite(ctx,e){
  const s=ctx.sources.get(e.sourceId)
  const f=s?.fragments.find(f=>f.id===e.fragmentId)
  if(!f || e.start<f.start || e.end>f.end || e.end<=e.start || s.text.slice(e.start,e.end)!==e.quote ||
    s.origin!==e.origin || e.decision!=='accepted' || e.kind!=='action')
    throw Error('Повреждено свидетельство '+e.sourceId+' '+e.evidenceId)
  return {...e,employer:s.employer??null,title:s.title??null}
}

export function reviewsFor(ctx,conceptId){
  return ctx.input.pedagogy.filter(e=>e.conceptId.split('/')[1]===conceptId.split('/')[1])
    .sort((a,b)=>compare(a.evidenceId,b.evidenceId)).map(e=>({
      ...cite(ctx,e),relation:e.conceptId===conceptId?'action':'topic',
      use:'Дополнительный ориентир для проверки действия «'+e.action+' '+e.object+'». Не учитывается в спросе.'
    }))
}

export function proof(ctx,conceptId){
  const row=ctx.rows.get(conceptId)
  if(!row) throw Error('Неизвестный навык '+conceptId)
  const quotes=row.evidenceIds.map(id=>{
    const e=ctx.market.proof[id]
    if(e?.conceptId!==conceptId) throw Error('Нет основания '+id)
    return cite(ctx,e)
  })
  for(const employer of row.verifiedEmployers){
    if(!quotes.some(e=>e.verifiedEmployerId===employer && e.publisherRole==='direct' &&
      e.sectorVerified && ['active','archived'].includes(e.status)))
      throw Error('Нет прямой цитаты '+employer+' '+conceptId)
  }
  const reviews=reviewsFor(ctx,conceptId)
  return {...row,quotes,reviews,historicalOnly:row.counts.verifiedEmployers>0 && !row.counts.activeEmployers}
}
