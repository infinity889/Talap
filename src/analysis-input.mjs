import { existsSync } from 'node:fs'
import { buildReport, cache } from './skill-evidence/import.mjs'
import { sources } from './skill-evidence/export.mjs'
import { json, canonical, digest } from './skill-evidence/cache.mjs'

export const hash = value => digest(canonical(value))
export const distinct = list => [...new Set(list)].sort()
export const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0
export const profile = {region:'Атырауская область', industry:'Нефтегазовая промышленность',
  specialtyCode:'07140100', qualificationCode:'4S07140102'}

function verifyRows(name, saved, current, key) {
  const index = new Map(saved.map(row=>[row[key], row]))
  if (index.size !== current.length || index.size !== saved.length) throw Error(name+' count')
  for (const row of current) {
    const id = row[key]
    if (canonical(index.get(id)) !== canonical(row)) throw Error(name+' mismatch '+id)
  }
}

export function curriculumKey(modules) {
  const sorted = rows => [...rows].sort((a,b)=>compare(a.id,b.id))
  return hash(sorted(modules).map(m=>({...m, outcomes:sorted(m.outcomes)})))
}

export async function loadInput({raw,report}={}) {
  const db = await sources()
  const path = cache+'responses.json'
  if (!raw && !existsSync(path)) {
    return inputOf({...db, pending:[...db.vacancies,...db.reviews].map(s=>s.id), evidence:[], analysisKey:null}, db)
  }
  const fresh = await buildReport(raw ?? json(path), false)
  const saved = report ?? (existsSync('skill-evidence.json') ? json('skill-evidence.json') : null)
  if (!fresh.pending.length) {
    if (!saved) throw Error('Missing skill-evidence.json')
    if (saved.schemaVersion !== fresh.schemaVersion || saved.analysisKey !== fresh.analysisKey ||
      saved.pending.length || saved.dictionaryVersion !== fresh.dictionaryVersion) throw Error('Stale skill-evidence snapshot')
    for (const [field,key] of [['vacancies','id'],['reviews','id'],['employers','employer_id'],
      ['evidence','evidenceId'],['coverage','id'],['skills','conceptId']]) {
      verifyRows(field,saved[field],fresh[field],key)
    }
  }
  const input = inputOf(fresh,db)
  input.programChanged = saved ? curriculumKey(fresh.modules) !== curriculumKey(saved.modules) : null
  return input
}

export function inputOf(report,db) {
  const accepted = report.evidence.filter(e=>e.kind==='action' && e.decision==='accepted')
  const market = accepted.filter(e=>e.sourceType==='vacancy' && e.origin==='published')
  const pedagogy = accepted.filter(e=>e.sourceType==='review')
  const facts = report.evidence.map(e=>hash(e)).sort()
  const groups = db.vacancyGroups.map(g=>hash({...g,publicationIds:distinct(g.publicationIds)})).sort()
  const meta = { profile, analysisKey:report.analysisKey, factsKey:hash([facts,groups]),
    capturedOn:distinct(db.vacancies.map(v=>v.capturedOn)).at(-1),
    pending:distinct(report.pending), complete:!report.pending.length }
  return {meta,market,pedagogy,report,modules:db.modules,groups:db.vacancyGroups,
    roles:json('data/skill-evidence/roles.json')}
}
