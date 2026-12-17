import { mkdir } from 'node:fs/promises'
import { loadInput,hash } from '../src/analysis-input.mjs'
import { json } from '../src/skill-evidence/cache.mjs'
import { save } from '../src/skill-evidence/export.mjs'
import { pairs,version } from '../src/curriculum-match/pairs.mjs'
import { verified } from '../src/curriculum-match/cache.mjs'
import { classify } from '../src/curriculum-match/validate.mjs'
import { cache,control,controls,output } from '../src/curriculum-match/export.mjs'

const states=['covered','partial','gap','review']
const ratio=(a,b)=>b?a/b:null

export function metrics(rows) {
  const matrix=Object.fromEntries(states.map(key=>[key,Object.fromEntries([...states,'pending'].map(s=>[s,0]))]))
  for (const {expected,predicted} of rows) {
    if(!states.includes(expected) || ![...states,'pending'].includes(predicted)) throw Error('Unknown label')
    matrix[expected][predicted]++
  }
  const classes={}
  for(const k of states){
    const tp=matrix[k][k]
    const actual=Object.values(matrix[k]).reduce((a,b)=>a+b,0)
    const predicted=states.reduce((a,s)=>a+matrix[s][k],0)
    classes[k]={actual,predicted,precision:ratio(tp,predicted),recall:ratio(tp,actual),f1:ratio(2*tp,actual+predicted)}
  }
  return {count:rows.length,classes,matrix,reviewShare:ratio(classes.review.predicted,rows.length),
    pending:rows.filter(r=>r.predicted==='pending').length,
    accuracy:ratio(rows.filter(r=>r.expected===r.predicted).length,rows.length),
    mismatches:rows.filter(r=>r.expected!==r.predicted)}
}

export async function evaluate(){
  const input=await loadInput()
  if(!input.meta.complete) throw Error('Incomplete input')
  const main=pairs(input).filter(p=>!p.manual), extra=controls()
  const primary=json(cache+'responses.json'), synthetic=json(cache+'control-results.json')
  const predict=(rows,snapshot)=>{
    const ready=verified(snapshot,rows)
    return rows.map(p=>({id:p.id,key:p.key,predicted:ready.has(p.id)?classify(ready.get(p.id).answer):'pending'}))
  }
  const predictions={real:predict(main,primary),synthetic:predict(extra,synthetic)}
  await mkdir(output,{recursive:true})
  await save(output+'predictions.json',predictions)

  // Freeze model-only predictions before opening any references or operator decisions.
  const ref=json(control+'labels.json')
  const examples=json(control+'inputs.json')
  const rows=ref.cases.map(label=>{
    if(label.sourceId){
      const i=main.findIndex(p=>p.conceptId===label.conceptId && p.outcomeId===label.outcomeId)
      const proof=input.market.find(e=>e.conceptId===label.conceptId && e.sourceId===label.sourceId)
      if(!proof || !main[i]?.evidenceIds.includes(proof.evidenceId)) throw Error('Invalid control '+label.sourceId)
      return {...label,origin:'real',predicted:predictions.real[i].predicted}
    }
    const index=examples.findIndex(e=>e.id===label.id)
    if(index<0) throw Error('Missing example '+label.id)
    return {...label,origin:'synthetic',language:examples[index].language,predicted:predictions.synthetic[index].predicted}
  })
  const split=kind=>{
    const group=rows.filter(r=>r.origin===kind)
    return {all:metrics(group),ru:metrics(group.filter(r=>r.language==='ru')),en:metrics(group.filter(r=>r.language==='en'))}
  }
  const timing=snapshot=>{
    const total=snapshot.results.reduce((s,r)=>s+r.seconds,0)
    return {pairs:snapshot.results.length,seconds:+total.toFixed(3),averageSeconds:snapshot.results.length?+(total/snapshot.results.length).toFixed(3):null}
  }
  const report={version,analysisKey:input.meta.analysisKey,referenceStatus:ref.reviewStatus,
    referenceHash:hash([examples,ref]),predictionHash:hash(predictions),timing:{main:timing(primary),control:timing(synthetic)},
    real:split('real'),synthetic:split('synthetic')}
  await save(output+'metrics.json',report)
  console.log(report.timing, 'Accuracy',report.real.all.accuracy,report.synthetic.all.accuracy)
  if(rows.some(r=>r.predicted==='pending')) process.exitCode=1
  return report
}
if(import.meta.main) await evaluate()
