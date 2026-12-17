import {isDeepStrictEqual} from 'node:util'
import {loadInput} from '../analysis-input.mjs'
import {json} from '../skill-evidence/cache.mjs'
import {local} from '../curriculum-match/check.mjs'
import {demand} from '../employer-demand/check.mjs'
import {join} from '../check-analysis.mjs'

export async function readSnapshot(){
  return {input:await loadInput(),market:json('output/employer-demand/report.json'),
    program:json('output/curriculum-match/report.json'),analysis:json('output/analysis.json')}
}

// Find the first changed field even when a stored hash was left intact.
function same(actual,expected,path){
  if(isDeepStrictEqual(actual,expected)) return
  if(expected && actual && typeof expected==='object' && typeof actual==='object'){
    const id=expected.id ?? expected.conceptId ?? expected.evidenceId
    for(const key of new Set([...Object.keys(expected),...Object.keys(actual)]))
      same(actual[key],expected[key],path+(id?' '+id:'')+'.'+key)
  }
  throw Error('Несовместимые данные — '+path)
}

export function verify(snapshot){
  const {input,market,program,analysis}=snapshot
  if(!input.meta.complete) throw Error('Неполный вход '+input.meta.pending.join(', '))
  same(program,local(input),'curriculum-match')
  let expected
  try { expected=join(input,market,program) }
  catch(error){
    same(market,demand(input),'employer-demand')
    throw error
  }
  same(analysis,expected,'analysis')
  const concepts=new Map(analysis.skills.map(s=>[s.conceptId,s]))
  const rows=new Map(market.rows.map(r=>[r.conceptId,r]))
  const pairs=new Map(program.pairs.map(p=>[p.id,p]))
  const modules=new Map(input.modules.map(m=>[m.id,m]))
  const sources=new Map([...input.report.vacancies,...input.report.reviews].map(s=>[s.id,s]))
  for(const skill of concepts.values()){
    for(const id of skill.pairIds)
      if(pairs.get(id)?.conceptId!==skill.conceptId) throw Error('Пара '+id)
    for(const opt of skill.options) for(const {pairId,outcomeId} of opt.basis){
      const p=pairs.get(pairId)
      if(p?.conceptId!==skill.conceptId || p.moduleId!==opt.moduleId || p.outcomeId!==outcomeId ||
        !modules.get(opt.moduleId)?.outcomes.some(o=>o.id===outcomeId)) throw Error('Основание '+pairId)
    }
  }
  return {...snapshot,concepts,rows,pairs,modules,sources}
}
