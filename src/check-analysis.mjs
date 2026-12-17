import { mkdir } from 'node:fs/promises'
import { hash, loadInput, curriculumKey, distinct } from './analysis-input.mjs'
import { json } from './skill-evidence/cache.mjs'
import { save } from './skill-evidence/export.mjs'
import { demand,output as demandDir } from './employer-demand/check.mjs'
import { local } from './curriculum-match/check.mjs'
import { pairs,version } from './curriculum-match/pairs.mjs'
import { output as matchDir } from './curriculum-match/export.mjs'

function requireSame(actual,expected,label) {
  if(actual===undefined || expected===undefined || hash(actual)!==hash(expected))
    throw Error('Несовместимый результат — '+label)
}

export function join(input,market,program) {
  if(!input.meta.complete || !market.complete || !program.complete) throw Error('Неполные данные')
  for(const report of [market,program]) {
    for(const key of ['analysisKey','factsKey','profile','capturedOn']) requireSame(report[key],input.meta[key],key)
    requireSame(report.pending,[],'pending')
  }
  requireSame(market,demand(input),'спрос, фильтры или основания')
  requireSame(program.schemaVersion,'talap-match-1','schemaVersion')
  requireSame(program.curriculumKey,curriculumKey(input.modules),'curriculumKey')
  requireSame(program.version,version,'модель или запрос')
  const expected=pairs(input)
  requireSame(program.pairs.length,expected.length,'число пар')
  const index=new Map(program.pairs.map(p=>[p.id,p]))
  for(const pair of expected){
    const saved=index.get(pair.id)
    if(!saved || !['covered','partial','review','gap'].includes(saved.status)) throw Error('Неполная пара '+pair.id)
    for(const k of Object.keys(pair)) requireSame(saved[k],pair[k],pair.id+' '+k)
  }
  for(const e of [...input.market,...input.pedagogy]) requireSame(program.proof[e.evidenceId],e,e.evidenceId)
  const main=program.byConcept.filter(c=>c.market)
  requireSame(main.map(c=>c.conceptId).sort(),distinct(market.rows.map(c=>c.conceptId)),'conceptId')
  const skills=market.rows.map(row=>{
    const coverage=main.find(c=>c.conceptId===row.conceptId)
    requireSame(coverage.evidenceIds,row.evidenceIds,row.conceptId+' evidenceIds')
    const holds=[]
    if(!row.rank) holds.push('Нет активных или архивных оснований')
    if(!row.counts.verifiedEmployers) holds.push('Нет подтверждённого прямого нанимателя')
    if(coverage.status==='review') holds.push('Нужна проверка методиста')
    if(coverage.status==='covered') holds.push('Покрыто программой')
    if(!coverage.options.length && ['gap','partial'].includes(coverage.status)) holds.push('Нет обоснованного модуля')
    return {conceptId:row.conceptId,label:row.label,rank:row.rank,counts:row.counts,
      evidenceIds:row.evidenceIds,coverage:coverage.status,pairIds:coverage.pairIds,
      options:coverage.options,holds}
  })
  return {...input.meta,schemaVersion:'talap-analysis-1',demandKey:market.demandKey,
    curriculumKey:program.curriculumKey,resultKey:program.resultKey,skills}
}

export async function check(){
  const input=await loadInput()
  const d=json(demandDir+'report.json'), c=json(matchDir+'report.json')
  requireSame(c,local(input),'изменения кеша, программы или решений')
  const report=join(input,d,c)
  await mkdir('output',{recursive:true})
  await save('output/analysis.json',report)
  console.log('Совместимые рыночные понятия',report.skills.length,'Пары',c.completed)
}
if(import.meta.main) await check()
