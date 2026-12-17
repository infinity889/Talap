import { pairs, version, config } from '../src/curriculum-match/pairs.mjs'
import { hash } from '../src/analysis-input.mjs'

// In-memory test responses only. Never write to the operational cache.
export function simulated(input,select=()=> 'unrelated') {
  const items=pairs(input).filter(p=>!p.manual)
  return {version,total:items.length,results:items.map(p=>{
    const answer=config.verdicts[select(p)]
    return {id:p.id,key:p.key,answer,status:'ok',seconds:1,attempts:1,checksum:hash([p.key,answer])}
  })}
}
