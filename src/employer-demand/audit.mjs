import { distinct,compare } from '../analysis-input.mjs'
export function audit(input,roles,filteredOut) {
  const excluded=input.report.evidence.filter(e=>e.kind!=='action' || e.decision!=='accepted')
    .map(e=>({evidenceId:e.evidenceId,sourceId:e.sourceId,decision:e.decision,
      reason:e.reason || 'Упоминание без действия'}))
  const pedagogy=Object.fromEntries(['published','example'].map(origin=>{
    const list=input.pedagogy.filter(e=>e.origin===origin)
    return [origin,distinct(list.map(e=>e.conceptId)).map(conceptId=>({conceptId,
      evidenceIds:distinct(list.filter(e=>e.conceptId===conceptId).map(e=>e.evidenceId))}))]
  }))
  return {pedagogy,audit:{excluded,filteredOut,groups:input.groups.map(g=>({...g,publicationIds:distinct(g.publicationIds)}))
    .sort((a,b)=>compare(a.primaryId,b.primaryId)),roles:Object.fromEntries([...roles].sort(([a],[b])=>compare(a,b)))}}
}
