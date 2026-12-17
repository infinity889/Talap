import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

export function json(path) {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path)))
}

export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}'
}

export const digest = text => createHash('sha256').update(text).digest('hex')
const { recovery, ...config } = json(new URL('../../scripts/inference.json', import.meta.url))
export const currentVersion = digest(canonical(config))
const recoveryVersion = digest(currentVersion + ':' + canonical(recovery))
export const model = config.model

function requireValid(test, id, field) {
  if (!test) throw Error('Недействительный снимок: ' + id + ' ' + field)
}

export function validate(snapshot, docs, { strict = true } = {}) {
  const inputs = new Map(docs.map(doc => [doc.id, doc]))
  requireValid(inputs.size === docs.length, 'inputs', 'duplicate')
  requireValid(snapshot.model === model && snapshot.offsetUnit === 'UTF-16' &&
    Array.isArray(snapshot.results), 'snapshot', 'format')
  if (strict) requireValid(snapshot.total === docs.length && snapshot.version === currentVersion, 'snapshot', 'total/version')
  const seen = new Set()
  const ready = []
  for (const item of snapshot.results) {
    const { id, key, status, skills, checksum, seconds } = item
    const doc = inputs.get(id)
    requireValid(typeof id === 'string' && !seen.has(id), id, 'duplicate')
    seen.add(id)
    requireValid(item.recipe === undefined || item.recipe === 'recovery', id, 'recipe')
    const version = item.recipe === 'recovery' ? recoveryVersion : currentVersion
    if (!doc || snapshot.version !== currentVersion || key !== digest(version + ':' + digest(doc.text)) ||
        !['ok', 'review'].includes(status)) {
      if (strict) throw Error(id + ': неизвестный, устаревший или ошибочный ответ')
      continue
    }
    requireValid(Number.isFinite(seconds) && seconds >= 0, id, 'seconds')
    requireValid(Array.isArray(skills) && checksum === digest(canonical(skills)), id, 'checksum')
    requireValid(status !== 'review' || !skills.length, id, 'review')
    for (const candidate of skills) {
      const { a, o, quote, start, end } = candidate
      requireValid(typeof a === 'string' && typeof o === 'string' && o.trim() &&
        Object.keys(candidate).sort().join() === 'a,end,o,quote,start', id, 'pair')
      requireValid(Number.isInteger(start) && Number.isInteger(end) && start >= 0 &&
        end <= doc.text.length && start < end && typeof quote === 'string' && quote.trim() &&
        doc.text.slice(start, end) === quote && quote.isWellFormed(), id, 'quote/UTF-16')
    }
    ready.push({ id, key, status, seconds, skills, checksum })
  }
  const available = new Set(ready.map(row => row.id))
  const pending = docs.filter(doc => !available.has(doc.id)).map(doc => doc.id)
  if (strict && pending.length) throw Error('Ожидают обработки: ' + pending.join(', '))
  return { ready, pending }
}
