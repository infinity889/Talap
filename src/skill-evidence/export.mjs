import { readFile, writeFile, rename } from 'node:fs/promises'
import { loadAnalysisSources } from '../source-data/index.mjs'

export async function sources() {
  const card = JSON.parse(await readFile('data/skill-evidence/supplement/qsamruk-95374.json', 'utf8'))
  return loadAnalysisSources('data/atyrau', [card])
}

export function documents({ vacancies, reviews }) {
  const ids = new Set()
  return [...vacancies, ...reviews].map(({ id, text }) => {
    if (!id?.trim() || ids.has(id)) throw Error('ID: ' + id)
    if (!text?.trim() || /[\w.-]+@[\w.-]+|(?:\+7|8)(?:[ ()-]*\d){10}/.test(text)) throw Error('Проверьте текст ' + id)
    ids.add(id)
    return { id, text }
  })
}

export async function save(path, data) {
  const tmp = path + '.' + process.pid + '.tmp'
  await writeFile(tmp, JSON.stringify(data, null, 2) + '\n')
  await rename(tmp, path)
}

if (import.meta.main) {
  const db = await sources()
  if (db.vacancies.length !== 21 || db.reviews.length !== 3) throw Error('Ожидается 21 + 3')
  if (!db.vacancies.some(v => v.id === 'vac-021') || db.vacancies.some(v => v.origin !== 'published') ||
      db.reviews.some(r => r.origin !== 'example')) throw Error('Проверьте состав пакета перед передачей')
  const rows = documents(db)
  const inputs = JSON.parse(await readFile('test/skill-evidence/control/inputs.json', 'utf8'))
  const controls = documents({ vacancies: inputs, reviews: [] })
  if (controls.length !== 40) throw Error('Контроль: ожидается 40')
  await save('fragments.json', rows)
  await save('data/skill-evidence/control-inputs.json', controls)
  console.log('Экспортировано', rows.length, 'документа и', controls.length, 'контрольных примеров')
}
