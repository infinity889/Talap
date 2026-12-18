import type { VacancyRecord,ReviewRecord } from '../types/talap'
import type { EvidenceFile, Pack, Proposal } from '../types/analysis'
import { canonical, digest } from './snapshot-key'
import { splitQuoteSegments } from './quote'

function check(ok:unknown, field:string): asserts ok {
  if(!ok) throw Error(field)
}
const equal=(a:unknown,b:unknown)=>canonical(a)===canonical(b)
const text=(v:unknown)=>typeof v==='string' && v.trim().length>0
const strings=(list:unknown)=>Array.isArray(list) && list.every(text)
function index<T>(rows:T[],key:(row:T)=>string,field:string){
  const map=new Map<string,T>()
  for(const row of rows){
    const id=key(row)
    check(text(id) && !map.has(id),field+' '+id)
    map.set(id,row)
  }
  return map
}
export function safeUrl(url:string){
  try {
    const u=new URL(url)
    return u.protocol==='https:' && !u.username && !u.password
  }catch{return false}
}
function sources(e:EvidenceFile){
  check(e.schemaVersion==='talap-evidence-1' && text(e.analysisKey) && equal(e.pending,[]),'evidence')
  const all=index<VacancyRecord|ReviewRecord>([...e.vacancies,...e.reviews],s=>s.id,'sourceId')
  for(const s of all.values()){
    check(text(s.text) && ['published','example'].includes(s.origin),s.id)
    index([...s.fragments],f=>f.id,s.id)
    for(const f of s.fragments) check(splitQuoteSegments(s.text,f.start,f.end,f.quote).valid && text(f.quote),f.id)
  }
  for(const v of e.vacancies){
    check(v.origin==='published' && [v.employer_id,v.employer,v.title,v.capturedOn,v.region,v.location].every(text)
      && safeUrl(v.sourceUrl) && ['active','archived','suspended'].includes(v.status)
      && (v.publishedOn===null||text(v.publishedOn)) && ['direct','agency','unknown'].includes(v.publisherRole)
      && (v.publisherRole==='direct'?v.verifiedEmployerId===v.employer_id:v.verifiedEmployerId===null)
      && e.vacancies.some(p=>p.id===v.primaryId && p.employer_id===v.employer_id),v.id)
  }
  const facts=index(e.evidence,x=>x.evidenceId,'evidenceId')
  for(const f of facts.values()){
    const s=all.get(f.sourceId)
    check(s && s.origin===f.origin && text(f.conceptId) && text(f.canonicalLabel) && text(f.quote)
      && typeof f.action==='string' && typeof f.object==='string' && strings(f.qualifiers)
      && ['accepted','review','rejected'].includes(f.decision) && ['mention','action'].includes(f.kind)
      && ['ru','en','kk','mixed','und'].includes(f.language)
      && splitQuoteSegments(s.text,f.start,f.end,f.quote).valid
      && s.fragments.some(x=>x.id===f.fragmentId && x.start<=f.start && x.end>=f.end),f.evidenceId)
    if('employer_id' in s) check(f.sourceType==='vacancy' && f.employer_id===s.employer_id &&
      f.status===s.status && f.publisherRole===s.publisherRole && f.primaryId===s.primaryId &&
      f.sourceUrl===s.sourceUrl && f.verifiedEmployerId===s.verifiedEmployerId,f.sourceId)
    else check(f.sourceType==='review',s.id)
  }
  return facts
}

function validateLinks(p:Pack){
  const {evidence:e,demand:d,curriculum:c,analysis:a,recommendation:r,meta:m}=p
  const facts=sources(e)
  check([m.profile.region,m.profile.industry,m.profile.specialtyCode,m.profile.qualificationCode,m.capturedOn].every(text),'profile')
  for(const part of [a,d,c]){
    check(part.complete===true && equal(part.pending,[]) && equal(part.profile,m.profile) &&
      part.analysisKey===m.analysisKey && part.factsKey===m.factsKey && part.capturedOn===m.capturedOn,part.schemaVersion)
  }
  check(d.schemaVersion==='talap-demand-1' && c.schemaVersion==='talap-match-1' &&
    a.schemaVersion==='talap-analysis-1' && r.meta.schemaVersion==='talap-recommendation-1','schemaVersion')
  check(e.analysisKey===m.analysisKey && d.demandKey===a.demandKey && c.resultKey===a.resultKey &&
    c.curriculumKey===a.curriculumKey && equal(r.meta.profile,m.profile),'keys')
  for(const k of ['analysisKey','factsKey','demandKey','curriculumKey','resultKey','capturedOn'] as const)
    check(text(m[k]) && a[k]===m[k] && r.meta[k]===m[k],k)
  check(equal(d.filters.roles,['agency','direct','unknown']) && equal(d.filters.statuses,['active','archived','suspended']),'filters')
  const modules=index(e.modules,x=>x.id,'module')
  for(const mod of modules.values()){
    check(text(mod.title) && mod.specialtyCode===m.profile.specialtyCode && mod.qualificationCode===m.profile.qualificationCode,mod.id)
    index([...mod.outcomes],x=>x.id,mod.id)
    for(const o of mod.outcomes) check([o.text,o.criterion,o.action,o.object].every(text),o.id)
  }
  const pairs=index(c.pairs,x=>x.id,'pair')
  const concepts=index(c.byConcept,x=>x.conceptId,'concept')
  const rows=index(d.rows,x=>x.conceptId,'demand')
  const skills=index(a.skills,x=>x.conceptId,'skills')
  const considered=index(r.selection.considered,x=>x.conceptId,'selection')
  const statuses=['covered','review','gap','partial']
  const outcomes=e.modules.reduce((n,mod)=>n+mod.outcomes.length,0)
  check(c.expected===c.completed && c.completed===pairs.size && pairs.size===outcomes*concepts.size &&
    equal(c.pendingSources,[]) && c.byModule.length===modules.size*concepts.size,'pairs')
  check(rows.size===skills.size && skills.size===considered.size &&
    skills.size===c.byConcept.filter(x=>x.market).length && d.summary.selected.concepts===skills.size,'skills')
  for(const pair of pairs.values()){
    const o=modules.get(pair.moduleId)?.outcomes.find(o=>o.id===pair.outcomeId)
    check(o && concepts.has(pair.conceptId) && statuses.includes(pair.status) && text(pair.reason)
      && pair.request.outcome===o.text && pair.request.criterion===o.criterion,pair.id)
  }
  index(c.pairs,x=>JSON.stringify([x.conceptId,x.moduleId,x.outcomeId]),'pairs')
  index(c.byModule,x=>JSON.stringify([x.conceptId,x.moduleId]),'byModule')
  for(const g of [...c.byConcept,...c.byModule]){
    const mod='moduleId' in g?modules.get(g.moduleId):undefined
    check((!('moduleId' in g)||mod) && statuses.includes(g.status) && new Set(g.pairIds).size===g.pairIds.length &&
      g.pairIds.length===(mod?.outcomes.length??outcomes) && g.pairIds.every(id=>{
        const pair=pairs.get(id)
        return pair?.conceptId===g.conceptId && (!mod||pair.moduleId===mod.id)
      }),g.conceptId)
  }
  for(const s of skills.values()){
    const row=rows.get(s.conceptId), group=concepts.get(s.conceptId), candidate=considered.get(s.conceptId)
    check(row && group?.market && candidate && candidate.rank===row.rank && s.rank===row.rank &&
      s.coverage===group.status && candidate.coverage===s.coverage && equal(group.pairIds,s.pairIds) &&
      equal(group.options,s.options) && equal(s.evidenceIds,row.evidenceIds) && equal(s.evidenceIds,group.evidenceIds) &&
      equal(row.counts,s.counts) && equal(s.holds,candidate.holds) && strings(s.holds) && text(s.label),s.conceptId)
    for(const k of ['verifiedEmployers','activeEmployers','publications','publishers','groups'] as const)
      check(row.counts[k]===new Set(row[k]).size && strings(row[k]),s.conceptId+' '+k)
    for(const id of row.evidenceIds){
      const f=facts.get(id),proof=d.proof[id]
      check(f && f.conceptId===s.conceptId && f.decision==='accepted' && f.kind==='action' && f.sourceType==='vacancy'
        && proof?.quote===f.quote && proof.sourceId===f.sourceId && proof.fragmentId===f.fragmentId,id)
    }
    for(const o of s.options) for(const b of o.basis){
      const pair=pairs.get(b.pairId)
      check(pair?.moduleId===o.moduleId && pair.conceptId===s.conceptId && pair.outcomeId===b.outcomeId,b.pairId)
    }
  }
  check((r.card?.conceptId??null)===r.selection.conceptId,'selection')
  check(!r.defense.card || r.defense.card.conceptId===r.defense.conceptId,'defense')
  function validateCard(card:Proposal, mode:'automatic'|'manual'|'defense'){
    const skill=skills.get(card.conceptId)
    check(skill && equal(card.evidence.counts,skill.counts) && text(card.label) && text(card.reason),mode)
    for(const q of [...card.evidence.quotes,...card.evidence.reviews]){
      const f=facts.get(q.evidenceId)
      check(f && f.quote===q.quote && f.sourceId===q.sourceId && q.sourceUrl===f.sourceUrl,q.evidenceId)
    }
    for(const b of [...card.place.before??[],...card.place.retained??[]]){
      check(pairs.get(b.pairId)?.conceptId===card.conceptId &&
        equal(b.outcome,modules.get(b.moduleId)?.outcomes.find(o=>o.id===b.outcome.id)),b.pairId)
    }
    if(card.status==='ready'){
      const key=r.teacher[mode], task=card.student
      check(task && key && key.variant===card.variant && key.version===card.version && strings(task.steps) &&
        strings(task.equipment) && [task.goal,task.initial,task.deliverable,task.pass,task.criterion,
          key.setup,key.solution,key.failure,key.pass,card.addition?.outcome,card.addition?.criterion].every(text) &&
        key.checks.every(c=>text(c.rule)) && card.evidenceId && skill.evidenceIds.includes(card.evidenceId) &&
        card.excerpt && facts.get(card.evidenceId)?.quote.includes(card.excerpt),mode)
    }
  }
  if(r.card) validateCard(r.card,'automatic')
  if(r.manual?.card) validateCard(r.manual.card,'manual')
  if(r.defense.card) validateCard(r.defense.card,'defense')
}

export async function decode(raw:string):Promise<{pack:Pack|null;evidence:EvidenceFile}> {
  const input=JSON.parse(raw)
  if(input?.schemaVersion==='talap-evidence-1'){
    sources(input)
    return {pack:null,evidence:input}
  }
  check(input?.schemaVersion==='talap-web-1','schemaVersion')
  const p:Pack=input
  validateLinks(p)
  const {snapshotKey,...meta}=p.meta
  const {recommendationKey,...recMeta}=p.recommendation.meta
  check(recommendationKey===meta.recommendationKey && recommendationKey===await digest({...p.recommendation,meta:recMeta}),'recommendationKey')
  check(snapshotKey===await digest({...p,meta}),'snapshotKey')
  return {pack:p,evidence:p.evidence}
}
