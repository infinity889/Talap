import type {Pack} from '../types/analysis'
import type {TalapSnapshot, SkillConcept} from '../types/talap'
import {decode} from './validate-snapshot'

export function indexes(pack:Pack){
  return {pack,
    rows:new Map(pack.demand.rows.map(r=>[r.conceptId,r])),
    pairs:new Map(pack.curriculum.pairs.map(p=>[p.id,p])),
    skills:new Map(pack.curriculum.byConcept.map(s=>[s.conceptId,s])),
    facts:new Map(pack.evidence.evidence.map(f=>[f.evidenceId,f])),
    sources:new Map([...pack.evidence.vacancies,...pack.evidence.reviews].map(s=>[s.id,s])),
    groups:new Map(pack.evidence.vacancies.map(v=>[v.id,v.primaryId])),
    modules:new Map(pack.evidence.modules.map(m=>[m.id,m])),
    outcomes:new Map(pack.evidence.modules.flatMap(m=>m.outcomes.map(o=>[JSON.stringify([m.id,o.id]),o] as const)))
  }
}
export type AnalysisIndex=ReturnType<typeof indexes>
const original=(ru:string)=>({ru,kk:'RU · '+ru})

export async function loadSnapshot(raw:string,name?:string):Promise<TalapSnapshot>{
  const {pack,evidence:e}=await decode(raw)
  const analysis=pack?indexes(pack):undefined
  const profile=pack?.meta.profile
  const concepts=new Map<string,SkillConcept>()
  for(const ev of e.evidence){
    const conceptId=ev.conceptId
    const item=analysis?.skills.get(conceptId)
    const label=item?.label??ev.canonicalLabel
    const reason=pack?.analysis.skills.find(s=>s.conceptId===conceptId)?.holds.join(' · ')
    concepts.set(conceptId,{conceptId,canonicalLabel:label,labelKk:'RU · '+label,
      category:{ru:conceptId,kk:conceptId},summary:original(reason||label),dictionaryVersion:ev.dictionaryVersion})
  }
  const specialtyCode=profile?.specialtyCode??''
  const qualificationCode=profile?.qualificationCode??''
  return {schemaVersion:pack?.schemaVersion??e.schemaVersion,analysis,
    profile:{region:original(profile?.region??e.vacancies[0]?.region??'—'),industry:original(profile?.industry??'—'),
      specialtyCode,qualificationCode,
      specialtyName:specialtyCode==='07140100'?{ru:'Автоматизация и управление технологическими процессами (по профилю)',kk:'Технологиялық процестерді автоматтандыру және басқару (бейіні бойынша)'}:original(specialtyCode),
      qualificationName:qualificationCode==='4S07140102'?{ru:'Техник-электромеханик',kk:'Техник-электромеханик'}:original(qualificationCode),
      capturedOn:pack?.meta.capturedOn??'',sourceMode:name?'uploaded':'demo',sourceLabel:name??'Talap'},
    employers:[...new Map(e.vacancies.map(v=>[v.employer_id,{employer_id:v.employer_id,name:v.employer,aliases:[],defaultRole:v.publisherRole}])).values()],
    vacancies:e.vacancies.map(v=>({...v,relevance:v.title+' · '+v.location})),reviews:e.reviews,
    evidence:e.evidence,concepts:[...concepts.values()],modules:pack?e.modules:[],
    matches:pack?.curriculum.byModule.filter(m=>analysis?.skills.get(m.conceptId)?.market).map(m=>{
      const pair=analysis?.pairs.get(m.pairIds[0]!)
      return {...m,matchedOutcomeId:pair?.outcomeId??null,note:original(pair?.reason??'')}
    })??[],recommendations:[],excludedCases:[]}
}
