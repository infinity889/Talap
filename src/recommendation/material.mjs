import {isDeepStrictEqual} from 'node:util'

const text=value=>typeof value==='string' && value.trim().length>0
const review=reason=>({status:'review',reason})

// Only for testing the rubric on control examples, never for grading real students.
export function checkExample(key,work){
  return key.checks.filter(({field,expected,toleranceTenths})=>{
    const received=work[field]
    if(toleranceTenths===undefined) return !isDeepStrictEqual(expected,received)
    return !Array.isArray(received) || received.length!==expected.length ||
      expected.some((v,i)=>!Number.isSafeInteger(received[i]*10) || typeof received[i]!=='number' ||
        Math.abs(received[i]*10-v*10)>toleranceTenths)
  }).map(c=>c.rule)
}

export function exercise(skill,place,evidence,materials,keys){
  const matches=materials.filter(m=>m.conceptId===skill.conceptId && m.coverage===skill.coverage &&
    m.moduleId===place.moduleId)
  if(matches.length!==1) return review(matches.length?'Неоднозначное задание':'Нет проверенного задания для этого пробела')
  const m=matches[0]
  for(const field of ['id','variant','sourceAction','sourceObject','excerpt','action','object','conditions',
    'criterion','initial','deliverable']){
    if(!text(m[field])) return review('Отсутствует поле '+field)
  }
  for(const field of ['equipment','steps'])
    if(!Array.isArray(m[field]) || !m[field].length || !m[field].every(text)) return review('Проверьте '+field)
  const e=evidence.quotes.find(q=>q.action===m.sourceAction && q.object===m.sourceObject &&
    isDeepStrictEqual(q.qualifiers,m.qualifiers??[]) &&
    q.quote.includes(m.excerpt) && q.status!=='suspended' &&
    (!evidence.counts.verifiedEmployers || (!q.exclusion && q.verifiedEmployerId)))
  if(!e || /^(ознаком|знать|изуч|поним)/iu.test(m.action))
    return review('Сверить действие и объект с цитатой и заданием')
  if(skill.coverage==='partial' && (!place.retained.length || !text(m.remaining) ||
    !place.retained.every(r=>r.checkedBy && r.demonstrated && r.missing===m.remaining)))
    return review('Уточнить недостающую часть операции')
  const variants=keys.filter(k=>k.variant===m.variant && k.version===m.version)
  const key=variants[0]
  if(variants.length!==1 || !Number.isInteger(m.version) || ![key.setup,key.solution,key.failure].every(text) ||
    !key.checks?.length || !key.checks.every(c=>text(c.field) && text(c.rule) && c.expected!==undefined))
    return review('Нужен однозначный контрольный вариант с ключом и критериями')
  if(key.operation!==m.action+' '+m.object || key.criterion!==m.criterion)
    return review('Операция или критерий расходятся с ключом преподавателя')
  const outcome=key.operation+' '+m.conditions+'.'
  const student={goal:outcome,equipment:m.equipment,initial:m.initial,steps:m.steps,
    deliverable:m.deliverable,criterion:m.criterion,pass:'Зачёт требует выполнения всех шагов и соблюдения критерия.'}
  return {status:'ready',materialId:m.id,version:m.version,variant:m.variant,evidenceId:e.evidenceId,
    excerpt:m.excerpt,addition:{outcome,criterion:m.criterion},student,
    origin:'Учебное предложение. Параметры и оснащение заданы для упражнения.',
    teacher:{...key,pass:'Все критерии обязательны. Проверить таблицу и обоснование.'}}
}
