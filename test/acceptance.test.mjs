import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { runCheck } from './fixtures.mjs'
import { loadSourceData } from '../src/source-data/index.mjs'
import { duplicateCandidates } from '../src/source-data/groups.mjs'

const directory = fileURLToPath(new URL('../data/atyrau/', import.meta.url))

test('Атырау — сверка локального снимка с ручным подсчётом', async () => {
  const result = await loadSourceData(directory)
  assert.deepEqual(await loadSourceData(directory), result)
  const { vacancies, vacancyGroups, modules, reviews } = result
  assert.equal(vacancies.length, 20)
  assert.equal(vacancyGroups.length, 20)
  assert.equal(new Set(vacancies.map(row => row.employer_id)).size, 12)
  assert.equal(vacancies.filter(row => row.status === 'archived').length, 15)
  assert.equal(vacancies.filter(row => row.publishedOn === null).length, 5)
  assert.deepEqual(duplicateCandidates(vacancies), [])
  const confirmed = vacancies.filter(row => row.fragments.some(part => part.plcDiagnosisConfirmed))
  assert.deepEqual(confirmed.map(row => row.employer_id), ['emp-iq', 'emp-bol'])
  assert.ok(confirmed.every(row => row.status === 'archived'))
  assert.ok([...modules, ...reviews].every(row => row.origin === 'example'))
  const report = runCheck(directory)
  assert.equal(report.status, 0, report.stderr)
  assert.match(report.stdout, /Работодатели: 12/)
  assert.match(report.stdout, /Диагностика ПЛК — работодателей: 2/)
  assert.match(report.stdout, /Только архивные/)
  assert.ok(report.stdout.includes('Подбор ведёт Bolashak'))
  assert.ok(report.stdout.includes('2026-08-18'))
  for (const row of confirmed) {
    assert.ok(report.stdout.includes(row.sourceUrl))
    assert.ok(report.stdout.includes(row.fragments[0].quote))
  }
})
