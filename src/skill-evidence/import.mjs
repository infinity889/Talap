import { mkdir } from 'node:fs/promises'
import { json, validate, currentVersion, model } from './cache.mjs'
import { analyze } from './report.mjs'
import { sources, documents, save } from './export.mjs'

const data = 'data/skill-evidence/'
export const cache = data + 'cache/'
export const output = 'output/skill-evidence/'

export async function buildReport(raw, strict = true) {
  const db = await sources()
  const { ready, pending } = validate(raw, documents(db), { strict })
  const report = analyze(db, ready, json(data + 'roles.json'), json(data + 'decisions.json'))
  return { ...report, model, version: currentVersion, pending }
}

export async function publish(report) {
  await mkdir(output, { recursive: true })
  await save(output + 'review.json', report.evidence.filter(e => e.decision === 'review'))
  await save(output + 'rejected.json', report.evidence.filter(e => e.decision === 'rejected'))
  await save('skill-evidence.json', report)
  console.log(report.stats)
}

if (import.meta.main) {
  const raw = json(data + 'partial.json')
  const report = await buildReport(raw)
  const controls = json(data + 'partial-control.json')
  validate(controls, json(data + 'control-inputs.json'))
  await mkdir(cache, { recursive: true })
  await save(cache + 'responses.json', raw)
  await save(cache + 'control-results.json', controls)
  await publish(report)
}
