import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture, runCheck, writeFixture } from './fixtures.mjs'
import { loadSourceData } from '../src/source-data/index.mjs'

test('Точные цитаты и уникальные ID фрагментов', async t => {
  for (const patch of [{ start: -1 }, { start: 1.2 }, { end: 200 }, { end: 1 }, { quote: 'ПЛК' },
    { id: 'f1' }, { plcDiagnosisConfirmed: 'true' }]) {
    const data = fixture()
    Object.assign(data.vacancies[0].fragments[0], patch)
    await assert.rejects(loadSourceData(await writeFixture(t, data)), /vacancies.json.*fragments/)
  }
  const data = fixture()
  data.reviews[0].fragments[0].plcDiagnosisConfirmed = true
  await assert.rejects(loadSourceData(await writeFixture(t, data)), /reviews.json.*fragments/)
  data.reviews[0].fragments = []
  await assert.rejects(loadSourceData(await writeFixture(t, data)), /reviews.json.*fragments/)
})

test('Одиночное упоминание ПЛК не доказывает диагностику даже при ошибке разметки', async t => {
  const data = fixture()
  Object.assign(data.vacancies[0].fragments[0], { quote: 'ПЛК', start: 0, end: 3 })
  data.vacancies[0].text = 'ПЛК'
  await assert.rejects(loadSourceData(await writeFixture(t, data)), /plcDiagnosisConfirmed/)
})

test('Одного работодателя с несколькими объявлениями недостаточно', async t => {
  const data = fixture()
  const rows = data.vacancies
  rows[1].fragments[0].plcDiagnosisConfirmed = false
  rows[3].text = rows[0].text
  rows[3].fragments = [{ ...rows[0].fragments[0], id: 'f3' }]
  for (const duplicate of [false, true]) {
    if (duplicate) rows[3].duplicateOf = 'v0'
    const dir = await writeFixture(t, data)
    await assert.rejects(loadSourceData(dir), /ПЛК.*1.*2/)
    const cli = runCheck(dir)
    assert.equal(cli.status, 1)
    assert.equal(cli.stdout, '')
  }
})

test('Подтверждение только в копии сохраняет ссылку на копию', async t => {
  const data = fixture()
  data.vacancies[0].duplicateOf = 'v3'
  const cli = runCheck(await writeFixture(t, data))
  assert.equal(cli.status, 0, cli.stderr)
  assert.match(cli.stdout, /Диагностика ПЛК.*2/)
  assert.ok(cli.stdout.includes(data.vacancies[0].sourceUrl))
  assert.match(cli.stdout, /Уникальные вакансии: 19/)
})
