import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFixture, fixture } from '../fixtures.mjs'
import { loadSourceData, loadAnalysisSources } from '../../src/source-data/index.mjs'
import { documents, sources } from '../../src/skill-evidence/export.mjs'

test('export preserves only 24 distinct id/text pairs including paused QSamruk', async () => {
  const db = await sources()
  const rows = documents(db)
  assert.equal(db.vacancies.length, 21)
  assert.equal(new Set(rows.map(r => r.id)).size, 24)
  assert.equal(db.vacancies.at(-1).status, 'suspended')
  assert.deepEqual(rows, [...db.vacancies, ...db.reviews].map(({ id, text }) => ({ id, text })))
  assert.ok(!JSON.stringify(db).includes('plcDiagnosisConfirmed'))
  assert.throws(() => documents({ vacancies: rows, reviews: rows }), /ID/)
})

test('No dependency on demonstration labels', async t => {
  const data = fixture()
  for (const row of data.vacancies) delete row.fragments[0].plcDiagnosisConfirmed
  const dir = await writeFixture(t, data)
  await assert.rejects(loadSourceData(dir), /ПЛК/)
  assert.equal((await loadAnalysisSources(dir)).vacancies.length, 20)
})
