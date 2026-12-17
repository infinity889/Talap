import { mkdir } from 'node:fs/promises'
import { hash, loadInput } from '../analysis-input.mjs'
import { json } from '../skill-evidence/cache.mjs'
import { save } from '../skill-evidence/export.mjs'
import { pairs, pairKey, version } from './pairs.mjs'

export const work='data/curriculum-match/work/'
export const cache='data/curriculum-match/cache/'
export const control='test/curriculum-match/control/'
export const output='output/curriculum-match/'
export function controls() {
  return json(control+'inputs.json').map(({id,request})=>{
    const token=hash(['control',id])
    return {id:token,key:pairKey(token,request),request}
  })
}
export function pilot(rows) {
  return json(control+'pilot.json').map(([skill,goal])=>{
    const item=rows.find(p=>p.conceptId===skill && p.outcomeId===goal)
    if (!item || item.manual) throw Error('Unavailable pilot pair '+skill)
    return item
  })
}
export function payload(rows) {
  const ids=new Set()
  return rows.filter(p=>!p.manual).map(({id,key,request})=>{
    const {skill,sources,qualifiers,module,outcome,action,object,criterion}=request
    const safe={skill,sources,qualifiers,module,outcome,action,object,criterion}
    const strings=[skill,...sources,...qualifiers,module,outcome,action,object,criterion]
    if (ids.has(id) || !/^[a-f0-9]{64}$/.test(id) || key!==pairKey(id,safe) ||
      !sources.length || strings.some(x=>typeof x!=='string'||!x.trim()||
      /https?:|@|(?:\+7|8)(?:[ ()-]*\d){10}|PRIVATE KEY|<\|im_/iu.test(x))) throw Error('Unsafe input '+id)
    ids.add(id)
    return {id,key,request:safe}
  })
}
export async function batch(mode) {
  const input=await loadInput()
  if(!input.meta.complete || input.modules.some(m=>m.origin!=='example') ||
    input.report.reviews.some(r=>r.origin!=='example')) throw Error('Unsupported data for transfer')
  const rows=pairs(input)
  const items=payload(mode==='pilot'?pilot(rows):[...rows,...controls()])
  return {batchId:hash([mode,version,items.map(r=>r.key)]),mode,version,items}
}
if(import.meta.main){
  const data=await batch(process.argv.includes('--pilot')?'pilot':'full')
  await mkdir(work,{recursive:true})
  await save(work+'match-inputs.json',data)
  console.log(data.batchId,data.items.length)
}
