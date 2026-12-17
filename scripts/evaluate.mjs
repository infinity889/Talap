import { mkdir } from 'node:fs/promises'
import { cache, output } from '../src/skill-evidence/import.mjs'
import { json, validate, canonical, digest, currentVersion } from '../src/skill-evidence/cache.mjs'
import { analyze } from '../src/skill-evidence/report.mjs'
import { score } from '../src/skill-evidence/metrics.mjs'
import { interpret, dictionaryVersion } from '../src/skill-evidence/meaning.mjs'
import { sources, save, documents } from '../src/skill-evidence/export.mjs'

const dir = 'test/skill-evidence/control/'
const inputs = json(dir + 'inputs.json')
const db = await sources()
const originalsInput = documents(db)
const real = validate(json(cache + 'responses.json'), originalsInput).ready
const control = validate(json(cache + 'control-results.json'), inputs).ready
const artificial = {
  vacancies: [], employers: [], vacancyGroups: [], modules: [],
  reviews: inputs.map(row => ({ ...row, fragments: [{ id: row.id, start: 0, end: row.text.length }] }))
}
function predict(database, results) {
  const { evidence } = analyze(database, results, [], [])
  return results.map(({ id }) => {
    const proof = evidence.filter(r => r.sourceId === id && r.kind === 'action' && r.decision === 'accepted')
      .map(({ conceptId, fragmentId, quote, start, end, originals }) => ({ conceptId, fragmentId, quote, start, end, originals }))
    return { id, predicted: [...new Set(proof.map(r => r.conceptId))].sort(), proof }
  })
}
const predictions = { real: predict(db, real), synthetic: predict(artificial, control) }
await mkdir(output, { recursive: true })
await save(output + 'predictions.json', predictions)

// Labels are only read once the outputs are frozen. No manual decisions in this evaluation.
const labels = json(dir + 'labels.json')
const checks = json(dir + 'source-checks.json')
if (new Set(labels.cases.map(c => c.id)).size !== inputs.length || labels.cases.length !== inputs.length ||
    new Set(checks.cases.map(c => c.sourceId)).size !== checks.cases.length) throw Error('Invalid control IDs')
function compare(row, expected, language, fragmentId, context) {
  const { id, predicted, proof } = row
  const wrongContext = predicted.filter(key => expected.includes(key) && !proof.some(p => {
    if (p.conceptId !== key || p.fragmentId !== fragmentId) return false
    if (context.includes(p.quote)) return true
    return p.quote.includes(context) && p.originals.some(pair =>
      interpret({ ...pair, quote: context }).some(r => r.decision === 'accept' && r.conceptId === key))
  }))
  return { id, language, expected, predicted, wrongContext }
}
const synthetic = inputs.map(({ id, language, text }) => {
  const label = labels.cases.find(r => r.id === id)
  if (!label || !text.includes(label.context)) throw Error('Control mismatch: ' + id)
  return compare(predictions.synthetic.find(r => r.id === id),
    label.expectedActions.map(({ action, object }) => action + '/' + object), language, id, label.context)
})
const originals = checks.cases.map(({sourceId: id, language, fragmentId, expectedConcepts: expected}) => {
  const source = db.vacancies.find(r => r.id === id)
  const fragment = source.fragments.find(f => f.id === fragmentId)
  if (!fragment) throw Error('Missing control fragment: ' + id)
  return compare(predictions.real.find(r => r.id === id), expected, language, fragmentId, fragment.quote)
})

function measure(rows) {
  return { ru: score(rows.filter(r => r.language === 'ru')), en: score(rows.filter(r => r.language === 'en')),
    micro: score(rows), mismatches: rows.filter(r => score([r]).fp || score([r]).fn) }
}

function duration(rows) {
  const seconds = rows.reduce((s, r) => s + r.seconds, 0)
  return { documents: rows.length, seconds: +seconds.toFixed(3), averageSeconds: +(seconds/rows.length).toFixed(3) }
}
const metrics = {
  dictionaryVersion, inputHash: digest(canonical([originalsInput, inputs])),
  responseHash: digest(canonical([real, control])),
  timing: { primary: duration(real), control: duration(control), total: duration([...real, ...control]) },
  version: currentVersion, labelStatus: labels.reviewStatus, realLabelStatus: checks.reviewStatus,
  referenceHash: digest(canonical([labels,checks,inputs])), predictionsHash: digest(canonical(predictions)),
  real: measure(originals), synthetic: measure(synthetic)
}
await save(output + 'metrics.json', metrics)
console.table({ real: metrics.real.micro, synthetic: metrics.synthetic.micro,
  ru: metrics.synthetic.ru, en: metrics.synthetic.en })
