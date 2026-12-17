import { distinct,hash, curriculumKey } from '../analysis-input.mjs'
import { json } from '../skill-evidence/cache.mjs'
import { classify } from './validate.mjs'
import { resolve,validationVersion } from './review.mjs'
import { version } from './pairs.mjs'

const dictionary=json(new URL('../../data/skill-evidence/dictionary.json',import.meta.url))
const matches=(rule,text)=>!!rule && new RegExp(rule[1],'iu').test(text)
const actionSynonyms={diagnose:/локализ\p{L}* .{0,24}(?:отказ|неисправ)|(?:isolate|locate) (?:a |the )?fault/iu}
export const rulesVersion='1.0.0'

export function rollup(items){
  const has=status=>items.some(r=>r.status===status)
  if(!items.length || has('pending')) return 'pending'
  if(items.some(r=>r.conflict)) return 'review'
  if(has('covered')) return 'covered'
  if(has('review')) return 'review'
  return has('partial')?'partial':'gap'
}

function comparePair(pair,row,decisions) {
  const {request:q,conceptId}=pair
  const [verb,noun]=conceptId.split('/')
  const body=q.outcome+' '+q.action+' '+q.object
  const objectMatch=matches(dictionary.objects[noun],body)
  const actionMatch=matches(dictionary.actions[verb],body) || Boolean(actionSynonyms[verb]?.test(body))
  const response=row?.answer
  let automatic=pair.manual?'review':response?classify(response):'pending'
  // A positive model verdict alone cannot prove that an operation was assessed.
  const theoryOnly=/^(?:назвать|перечислить|описать|знать|name |list |describe )/iu.test(q.action+' ')
  if(automatic==='covered' && (theoryOnly || !objectMatch || !actionMatch || q.qualifiers.some(x=>
    !body.toLowerCase().includes(x.toLowerCase())))) automatic='review'
  if(automatic==='gap' && objectMatch && actionMatch) automatic='review'
  const final=resolve(pair,automatic,row,decisions)
  const {status}=final
  const support='«'+q.outcome+'»'
  const reasons={
    pending:'Ожидается действительный ответ по этой паре.',
    covered:'Операция «'+q.skill+'» входит в результат '+support+' и проверяется действующим критерием.',
    gap:'Требуется «'+q.skill+'». Проверяется '+support+'. '+(objectMatch?
      'Объект совпадает, требуемая операция не проверяется.':'В результате отсутствует проверка этой операции на требуемом объекте.'),
    partial:'Проверена часть операции «'+q.skill+'» в рамках '+support+'. '+(response?.reason==='limited_test'?
      'Критерий охватывает лишь часть требуемых условий.':'Остаётся проверить выполнение всей операции.'),
    review:'Нужно уточнить, проверяет ли критерий действие «'+q.skill+'» в указанных условиях.'
  }
  const reason=final.conflict?'Конфликт решений методистов':final.decision?.reason ?? pair.manual ?? reasons[status]
  return {...pair,...final,comparison:response??null,objectMatch,actionMatch,reason,
    demonstrated:['covered','partial'].includes(status)?q.outcome:null,
    checkedBy:['covered','partial'].includes(status)?q.criterion:null,
    missing:status==='gap'?q.skill:status==='partial'?
      'За пределами проверки «'+q.criterion+'» требуется подтвердить всю операцию «'+q.skill+'» по исходному требованию.':null}
}

function summary(items,key) {
  const status=rollup(items)
  return {...key,status,conflict:items.some(x=>x.conflict),
    expected:items.length,completed:items.filter(x=>x.status!=='pending').length,
    pairIds:items.map(x=>x.id),basis:items.filter(x=>x.status===status).map(x=>x.id)}
}

export function aggregate(input,pairs,ready,decisions=[]) {
  const comparisons=pairs.map(pair=>comparePair(pair,ready.get(pair.id),decisions))
  const byModule=[],byConcept=[]
  for(const conceptId of distinct(comparisons.map(r=>r.conceptId))) {
    const items=comparisons.filter(r=>r.conceptId===conceptId)
    const modules=distinct(items.map(i=>i.moduleId)).map(moduleId=>
      summary(items.filter(r=>r.moduleId===moduleId),{conceptId,moduleId}))
    byModule.push(...modules)
    const total=summary(items,{conceptId})
    const status=rollup(modules)
    const options=[]
    if(['partial','gap'].includes(status)){
      for(const m of modules){
        const supports=items.filter(p=>p.moduleId===m.moduleId && (p.objectMatch || p.status==='partial'))
        if(supports.length) options.push({moduleId:m.moduleId,
          basis:supports.map(p=>({outcomeId:p.outcomeId,pairId:p.id,
            reason:(p.objectMatch?'Общий объект в результате обучения — ':'Уже проверяется часть операции — ')+p.request.outcome}))})
      }
    }
    const first=items[0]
    byConcept.push({...total,status,market:first.market,label:first.request.skill,
      evidenceIds:first.evidenceIds,reviewIds:first.reviewIds,options,
      note:!options.length && ['gap','partial'].includes(status)?'Целевой модуль не определён':null})
  }
  const pending=comparisons.filter(p=>p.status==='pending').map(p=>p.id)
  const review=comparisons.filter(p=>p.status==='review').map(p=>p.id)
  const program=curriculumKey(input.modules)
  const complete=input.meta.complete && !pending.length
  return {...input.meta,complete,schemaVersion:'talap-match-1',version,rulesVersion,validationVersion,
    curriculumKey:program,programChanged:input.programChanged,
    resultKey:hash([input.meta,program,version,rulesVersion,validationVersion,decisions,
      comparisons.map(p=>[p.id,p.reviewKey,p.status])]),
    expected:comparisons.length,completed:comparisons.length-pending.length,
    pendingSources:input.meta.pending,pending,review,
    proof:Object.fromEntries([...input.market,...input.pedagogy].map(e=>[e.evidenceId,e])),
    pairs:comparisons,byModule,byConcept}
}
