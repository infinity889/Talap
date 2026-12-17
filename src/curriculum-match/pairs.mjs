import { hash, distinct, compare } from '../analysis-input.mjs'
import { validateModule } from '../source-data/learning.mjs'
import { json } from '../skill-evidence/cache.mjs'

export const config = json(new URL('../../scripts/match-inference.json',import.meta.url))
export const version = hash(config)
export const pairKey = (id,request,recipe=version)=>hash([recipe,id,request])

export function pairs({market,pedagogy,modules}) {
  const result=[], ids=new Map()
  for (const mod of modules) {
    if (!mod.id || ids.has(mod.id)) throw Error('module '+mod.id)
    ids.set(mod.id,mod.id)
    validateModule(mod,mod.id,ids)
  }
  for (const conceptId of distinct([...market,...pedagogy].map(e=>e.conceptId))) {
    const jobs=market.filter(e=>e.conceptId===conceptId)
    const reviews=pedagogy.filter(e=>e.conceptId===conceptId)
    const rows=jobs.length ? jobs : reviews
    const labels=distinct(rows.map(e=>e.canonicalLabel))
    const conditions=distinct(rows.map(e=>JSON.stringify(distinct(e.qualifiers))))
    const conflict=labels.length!==1 || conditions.length!==1
    for (const mod of modules) for (const outcome of mod.outcomes) {
      const id=hash([conceptId,mod.id,outcome.id])
      const request={skill:labels[0],qualifiers:distinct(rows.flatMap(e=>e.qualifiers)),
        sources:distinct(rows.map(e=>e.quote)),module:mod.title,outcome:outcome.text,
        action:outcome.action,object:outcome.object,criterion:outcome.criterion}
      const unsupported=rows.some(e=>['kk','und'].includes(e.language)) ||
        /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/u.test(outcome.text+outcome.criterion)
      const manual=conflict?'Несогласованные условия требования':unsupported?'Требуется проверка языка':null
      result.push({id,key:pairKey(id,request),conceptId,moduleId:mod.id,outcomeId:outcome.id,
        origin:mod.origin,market:!!jobs.length,manual,request,
        evidenceIds:distinct(jobs.map(e=>e.evidenceId)),reviewIds:distinct(reviews.map(e=>e.evidenceId))})
    }
  }
  return result.sort((a,b)=>compare(a.id,b.id))
}
