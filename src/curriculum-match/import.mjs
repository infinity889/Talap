import { mkdir } from 'node:fs/promises'
import { json } from '../skill-evidence/cache.mjs'
import { save } from '../skill-evidence/export.mjs'
import { classify } from './validate.mjs'
import { verified,snapshot } from './cache.mjs'
import { batch,work,cache,controls } from './export.mjs'

const raw=json(work+'match-results.json')
const mode=json(work+'match-inputs.json').mode
const expected=await batch(mode)
const ready=verified(raw,expected.items,{strict:true,batchId:expected.batchId})
await mkdir(cache,{recursive:true})
if(mode==='pilot'){
  await save(cache+'pilot.json',raw)
  for(const {id,request} of expected.items){
    const {answer,seconds}=ready.get(id)
    console.log(request.skill,request.outcome,answer,classify(answer),seconds)
  }
}else{
  const extra=controls()
  const main=expected.items.slice(0,-extra.length)
  await save(cache+'control-results.json',snapshot(extra,ready))
  await save(cache+'responses.json',snapshot(main,ready))
  console.log('Verified',main.length,'comparisons and',extra.length,'controls')
}
