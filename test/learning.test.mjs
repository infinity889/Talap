import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture, writeFixture } from './fixtures.mjs'
import { loadSourceData } from '../src/source-data/index.mjs'

test('Результат обучения должен быть полным и относиться к программе', async t => {
  for (const change of [
    m => m.title = null, m => m.specialtyCode = 7140100, m => m.qualificationCode = 'другое',
    m => m.outcomes = [], m => m.outcomes[0].id = 'r1',
    ...['action', 'object', 'criterion', 'text'].map(key => m => { m.outcomes[0][key] = ' ' })
  ]) {
    const data = fixture()
    change(data.modules[0])
    await assert.rejects(loadSourceData(await writeFixture(t, data)), /modules.json/)
  }
})

test('Происхождение публикаций и учебных примеров', async t => {
  const data = fixture()
  const review = data.reviews[0]
  review.sourceUrl = 'https://test.invalid/review'
  await assert.rejects(loadSourceData(await writeFixture(t, data)), /sourceUrl/)
  Object.assign(review, { origin: 'published', capturedOn: '2026-12-17', publishedOn: null })
  const result = await loadSourceData(await writeFixture(t, data))
  assert.deepEqual(result.reviews, data.reviews)
  delete review.origin
  await assert.rejects(loadSourceData(await writeFixture(t, data)), /origin/)
})
