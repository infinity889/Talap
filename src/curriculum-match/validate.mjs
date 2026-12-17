import { hash } from '../analysis-input.mjs'
import { config, pairKey } from './pairs.mjs'

const props=config.schema.properties
export function validateAnswer(pair,row){
  const a=row.answer
  if(row.id!==pair.id || row.key!==pair.key || pair.key!==pairKey(pair.id,pair.request) ||
    row.status!=='ok' || !Number.isFinite(row.seconds) || row.seconds<0 ||
    ![1,2].includes(row.attempts) || !a || Object.keys(a).length!==Object.keys(props).length ||
    !Object.entries(props).every(([key,field])=>field.enum.includes(a[key])) ||
    !Object.values(config.verdicts).some(verdict=>hash(verdict)===hash(a)) ||
    row.checksum!==hash([row.key,a])) throw Error('Invalid match '+pair.id)
  return a
}

export function classify({action,object,test,reason}) {
  if([action,object,test].includes('unclear') || reason==='ambiguous') return 'review'
  if(action==='same' && object==='same' && test==='full' && reason==='verified') return 'covered'
  if((action==='none'||object==='other') && test==='none' &&
     ['different_task','different_object'].includes(reason)) return 'gap'
  if(['same','part'].includes(action) && ['related','same'].includes(object) &&
    ['part','full'].includes(test) && ['component','limited_test'].includes(reason) &&
    (test==='part'||action==='part'||object==='related')) return 'partial'
  return 'review'
}
