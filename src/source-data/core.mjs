import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { validateEmployers } from './employers.mjs'
import { groupVacancies } from './groups.mjs'
import { validateModule } from './learning.mjs'
import { validateFragments } from './evidence.mjs'
import { check, fields, register, validateOrigin } from './validation.mjs'

async function readArray(directory, file, min, max = Infinity) {
  let rows
  try {
    const bytes = await readFile(join(directory, file))
    rows = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch (error) {
    throw new Error(file + ' — ' + error.message, { cause: error })
  }
  check(Array.isArray(rows), file, 'ожидается массив')
  check(rows.length >= min && rows.length <= max, file,
    'получено ' + rows.length + ', требуется ' + (max === Infinity ? 'от ' + min : min + '–' + max))
  return rows
}

export async function loadCore(directory, { analysis = false, supplements = [] } = {}) {
  const employers = await readArray(directory, 'employers.json', 1)
  const vacancies = await readArray(directory, 'vacancies.json', 20, 30)
  const modules = await readArray(directory, 'modules.json', 3, 5)
  const reviews = await readArray(directory, 'reviews.json', 3)
  const paused = new Set()
  for (const { publisher, vacancy } of supplements) {
    employers.push(publisher)
    vacancies.push(vacancy)
    paused.add(vacancy.id)
  }
  check(vacancies.length <= 30, 'vacancies.json', 'вместе с дополнениями больше 30')
  const ids = new Map()

  for (const [key, rows] of Object.entries({ vacancies, modules, reviews })) {
    for (const [index, row] of rows.entries()) {
      const path = key + '.json [' + (row?.id ?? index) + ']'
      fields(row, path, ['id', 'origin'])
      register(ids, row.id, path + '.id')
      validateOrigin(row, path, key === 'vacancies')
      if (analysis) {
        delete row.relevance
        if (Array.isArray(row.fragments)) {
          for (const part of row.fragments) if (part && typeof part === 'object') delete part.plcDiagnosisConfirmed
        }
      }
      if (key === 'modules') validateModule(row, path, ids)
      else validateFragments(row, path, ids, key === 'vacancies')
      if (key === 'vacancies') {
        fields(row, path, ['employer', 'employer_id', 'title', 'location'])
        if (!analysis) fields(row, path, ['relevance'])
        check(row.region === 'Атырауская область', path + '.region')
        check(['active', 'archived'].includes(row.status) || (paused.has(row.id) && row.status === 'suspended'), path + '.status')
      }
    }
  }
  validateEmployers(employers, vacancies, ids)
  const vacancyGroups = groupVacancies(vacancies)
  return { employers, vacancies, modules, reviews, vacancyGroups }
}
