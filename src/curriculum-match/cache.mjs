import { hash } from '../analysis-input.mjs'
import { version } from './pairs.mjs'
import { validateAnswer } from './validate.mjs'

export function verified(data,rows,{strict=false,batchId}={}) {
  const index=new Map(rows.map(p=>[p.id,p]))
  const ready=new Map(), seen=new Set()
  if(!data && !strict) return ready
  if(!data || !Array.isArray(data.results) || (batchId && data.batchId!==batchId) ||
     (strict && (data.total!==rows.length || data.version!==version))) throw Error('Invalid comparison batch')
  for(const item of data.results){
    if(seen.has(item.id)) throw Error('Duplicate pair '+item.id)
    seen.add(item.id)
    const pair=index.get(item.id)
    if(!pair || pair.key!==item.key || item.status!=='ok' || data.version!==version){
      if(strict) throw Error('Missing or stale comparison '+item.id)
      continue
    }
    validateAnswer(pair,item)
    ready.set(item.id,item)
  }
  if(strict && ready.size!==index.size) throw Error('Missing pair '+rows.find(p=>!ready.has(p.id)).id)
  return ready
}
export function snapshot(items,ready){
  const results=items.map(p=>ready.get(p.id))
  return {version,total:items.length,batchId:hash(items.map(p=>p.key)),results}
}
