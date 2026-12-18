import type { CurriculumModule, LearningOutcome, ReviewRecord, SkillEvidenceRecord, VacancyRecord } from './talap'

export type Status = 'gap'|'partial'|'review'|'covered'
export type Mode = 'automatic'|'manual'|'defense'
export interface EvidenceFile {
  schemaVersion:string
  analysisKey:string
  pending:string[]
  vacancies:VacancyRecord[]
  reviews:ReviewRecord[]
  evidence:SkillEvidenceRecord[]
  modules:CurriculumModule[]
}
interface Profile {region:string; industry:string; specialtyCode:string; qualificationCode:string}
interface Common {
  schemaVersion:string; profile:Profile; capturedOn:string; analysisKey:string; factsKey:string
  pending:string[]; complete:boolean
}
interface Counts {publications:number; groups:number; publishers:number; verifiedEmployers:number; activeEmployers:number}
interface Item {conceptId:string; label:string; rank:number|null; counts:Counts}
export interface DemandRow extends Item {
  evidenceIds:string[]; publications:string[]; groups:string[]; publishers:string[]
  verifiedEmployers:string[]; activeEmployers:string[]
}
export interface Option {moduleId:string; basis:{pairId:string;outcomeId:string;reason:string}[]}
export interface Selection extends Item {coverage:Status; holds:string[]; reasons:string[];eligible:boolean}
interface Skill extends Item {coverage:Status; holds:string[]; pairIds:string[];evidenceIds:string[];options:Option[]}
interface Comparison {conceptId:string; status:Status; pairIds:string[]}
export interface Pair {
  id:string; conceptId:string; moduleId:string; outcomeId:string; status:Status; reason:string
  demonstrated:string|null; checkedBy:string|null; missing:string|null
  request:{outcome:string;criterion:string}
}
export interface Student {
  goal:string; initial:string; equipment:string[]; steps:string[]; deliverable:string; criterion:string; pass:string
}
export interface Teacher {
  variant:string; version:number; setup:string; solution:string; failure:string; pass:string
  checks:{field:string;rule:string}[]
}
interface Before {title:string;moduleId:string;outcome:LearningOutcome;pairId:string;reason:string;missing:string|null}
export interface Proposal {
  conceptId:string; label:string; status:'ready'|'review'|'covered'|'choose-module'
  evidence:DemandRow & {quotes:SkillEvidenceRecord[];reviews:SkillEvidenceRecord[]}
  place:{moduleId?:string;before?:Before[];retained?:Before[];options?:Option[]}
  limitation:string|null;reason:string;excerpt?:string;evidenceId?:string
  addition?:{outcome:string;criterion:string};student?:Student;variant?:string;version?:number
}
interface Keys {demandKey:string;curriculumKey:string;resultKey:string}
interface Edition extends Keys {analysisKey:string;factsKey:string;profile:Profile;capturedOn:string;recommendationKey:string}
interface Decision {author:string; reason:string;date:string;moduleId:string;conceptId:string;basisKey:string}
export interface Recommendation {
  meta: Edition & {schemaVersion:string;basisKey:string}
  selection:{conceptId:string|null;considered:Selection[];reason:string;status:string}
  card:Proposal|null
  manual:{status:string;card?:Proposal;decision?:Decision;reason?:string;conflicts?:Decision[]}|null
  defense:{status:'absent'|'active'|'historical'|'insufficient';conceptId:string;reason:string;card?:Proposal}
  teacher:Partial<Record<Mode,Teacher>>
}
export interface Pack {
  schemaVersion:'talap-web-1'
  meta:Edition & {snapshotKey:string}
  evidence:EvidenceFile
  analysis:Common & Keys & {skills:Skill[]}
  demand:Common & {demandKey:string;rows:DemandRow[];proof:Record<string,SkillEvidenceRecord>
    filters:{roles:string[];statuses:string[]}
    summary:{all:{publications:number;groups:number;publishers:number;direct:number;byStatus:Record<string,number>};selected:Counts & {concepts:number}}}
  curriculum:Common & {curriculumKey:string;resultKey:string;expected:number;completed:number;pendingSources:string[]
    pairs:Pair[];byModule:(Comparison & {moduleId:string})[]
    byConcept:(Comparison & {market:boolean;label:string;options:Option[];evidenceIds:string[];reviewIds:string[]})[]}
  recommendation:Recommendation
}
