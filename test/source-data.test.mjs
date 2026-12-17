import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { fixture, runCheck, writeFixture } from './fixtures.mjs'
import { loadSourceData } from '../src/source-data/index.mjs'

test('Границы объёмов, сохранность строк, CLI', async t => {
  for (const data of [fixture(), fixture(30, 5)]) {
    data.vacancies[0].publishedOn = '2024-02-29'
    const dir = await writeFixture(t, data)
    const result = await loadSourceData(dir)
    for (const key of Object.keys(data)) assert.deepEqual(result[key], data[key])
    const cli = runCheck(dir)
    assert.equal(cli.status, 0, cli.stderr)
    assert.match(cli.stdout, new RegExp('Публикации: ' + data.vacancies.length))
  }
})

test('Отказ при повреждении и отсутствии файла без частичных итогов', async t => {
  const dir = await writeFixture(t)
  const path = join(dir, 'reviews.json')
  await writeFile(path, '[')
  await assert.rejects(loadSourceData(dir), /reviews.json/)
  await unlink(path)
  const cli = runCheck(dir)
  assert.equal(cli.status, 1)
  assert.match(cli.stderr, /reviews.json/)
  assert.equal(cli.stdout, '')
})

test('Объёмы и формат коллекций', async t => {
  for (const [key, value] of [
    ['vacancies', fixture(19).vacancies], ['vacancies', fixture(31).vacancies],
    ['modules', fixture(20, 2).modules], ['modules', fixture(20, 6).modules],
    ['reviews', [null, null]], ['vacancies', {}], ['reviews', [1, 2, 3]]
  ]) {
    const dir = await writeFixture(t, { ...fixture(), [key]: value })
    await assert.rejects(loadSourceData(dir), new RegExp(key + '.json'))
  }
})

test('Повреждённые байты UTF-8 нельзя молча заменять в тексте', async t => {
  const dir = await writeFixture(t)
  const bytes = Buffer.from(JSON.stringify(fixture().vacancies))
  bytes[bytes.indexOf('Техник')] = 255
  await writeFile(join(dir, 'vacancies.json'), bytes)
  await assert.rejects(loadSourceData(dir), /vacancies.json/)
})

test('Ошибки называют запись и поле', async t => {
  for (const [key, value] of Object.entries({
    region: 'Другая', sourceUrl: 'file:///bad', status: 'other', origin: 'example',
    id: 'v1', publishedOn: '2026-12-18', capturedOn: '2025-02-29', text: ' ', title: 1
  })) {
    const data = fixture()
    data.vacancies[0][key] = value
    await assert.rejects(loadSourceData(await writeFixture(t, data)), new RegExp('vacancies.json.*' + key))
  }
})
