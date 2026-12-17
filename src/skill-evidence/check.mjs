import { existsSync } from 'node:fs'
import { buildReport, cache, publish } from './import.mjs'
import { json } from './cache.mjs'
import { sources, documents } from './export.mjs'

const path = cache + 'responses.json'
const pending = rows => {
  console.log('Ожидают обработки:', rows.join(', '))
  if (process.argv.includes('--strict')) process.exitCode = 1
}
if (!existsSync(path)) {
  pending(documents(await sources()).map(r => r.id))
} else {
  const report = await buildReport(json(path), false)
  if (report.pending.length) pending(report.pending)
  else {
    await publish(report)
    for (const row of report.skills) console.log(row.label, '—', row.publications.join(', '))
  }
}
