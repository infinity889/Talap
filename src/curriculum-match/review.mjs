import { hash } from '../analysis-input.mjs'
export const validationVersion='1.0.0'
export function resolve(pair,automatic,row,decisions){
  const reviewKey=hash([pair.key,automatic,pair.manual??null,row?.checksum??null,validationVersion])
  const matches=decisions.filter(d=>d.reviewKey===reviewKey)
  const base={reviewKey,automatic,status:automatic}
  if(!matches.length || automatic==='pending') return base
  if(matches.length>1) return {...base,status:'review',conflict:true}
  const decision=matches[0]
  if(!decision.reviewer?.trim() || !decision.reason?.trim() || !Number.isFinite(Date.parse(decision.reviewedAt)) ||
    !['covered','partial','gap','review'].includes(decision.status)) throw Error('Invalid review '+reviewKey)
  return {...base,status:decision.status,decision}
}
