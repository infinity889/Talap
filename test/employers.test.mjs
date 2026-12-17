import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture, writeFixture } from './fixtures.mjs'
import { loadSourceData } from '../src/source-data/index.mjs'

test('Названия, кавычки, регистр, пробелы, проверенные варианты и исходник', async t => {
  const data = fixture()
  data.employers[0].aliases.push('Өндіріс')
  data.vacancies[0].employer = 'ТОО  "тест А" '
  data.vacancies[3].employer = 'ӨНДІРІС'
  data.employers.reverse()
  const result = await loadSourceData(await writeFixture(t, data))
  assert.deepEqual(result.vacancies, data.vacancies)
})

test('Конфликт работодателя требует сверки', async t => {
  for (const change of [
    d => d.employers[0].aliases.push(d.employers[1].name),
    d => d.employers[1].employer_id = d.employers[0].employer_id,
    d => d.vacancies[0].employer_id = 'unknown',
    d => d.vacancies[0].employer_id = d.employers[1].employer_id,
    d => d.vacancies[0].employer = 'АО «Тест А»',
    d => d.employers[0].aliases = [null]
  ]) {
    const data = fixture()
    change(data)
    await assert.rejects(loadSourceData(await writeFixture(t, data)), /employer/)
  }
})
