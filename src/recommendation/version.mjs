import {hash,compare} from '../analysis-input.mjs'

export const schemaVersion='talap-recommendation-1'
export const rulesVersion='1.0.0'

export function basisKey(ctx,{materials,keys}){
  const sorted=(rows,field)=>[...rows].sort((a,b)=>compare(a[field],b[field]) || a.version-b.version)
  return hash([schemaVersion,rulesVersion,ctx.analysis,ctx.market,ctx.program,
    sorted(ctx.input.modules,'id'),sorted(materials,'id'),sorted(keys,'variant')])
}

export function resultKey(report){
  const {recommendationKey,...meta}=report.meta
  return hash({...report,meta})
}
