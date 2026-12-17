import test from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import { buildReport, cache } from '../../src/skill-evidence/import.mjs'
import { json } from '../../src/skill-evidence/cache.mjs'

test('Воспроизведение реального пакета без сети и без зависимости от порядка', async t => {
  const offline = () => assert.fail('Попытка сетевого обращения')
  const fetch = t.mock.method(globalThis, 'fetch', offline)
  const connect = t.mock.method(net.Socket.prototype, 'connect', offline)
  const raw = json(cache + 'responses.json')
  const first = await buildReport(raw)
  raw.results.reverse()
  const second = await buildReport(raw)
  assert.deepEqual(second, first)
  assert.equal(first.stats.processed, 24)
  assert.equal(first.stats.demoReviewsInMarket, 0)
  assert.equal(first.stats.checkedQuotes, first.stats.accepted)
  assert.ok(first.skills.every(s => s.publications.every(id => first.vacancies.some(v => v.id === id))))
  assert.equal(fetch.mock.callCount() + connect.mock.callCount(), 0)
})

test('Отсутствующий, испорченный и устаревший ответы не подменяют готовые результаты', async () => {
  const raw = json(cache + 'responses.json')
  const row = raw.results.pop()
  await assert.rejects(buildReport(raw), new RegExp(row.id))
  assert.deepEqual((await buildReport(raw, false)).pending, [row.id])
  raw.results.push({ ...row, recipe: 'invalid' })
  await assert.rejects(buildReport(raw), /recipe/)
  raw.results.pop()
  raw.results.push({ ...row, key: 'invalid' })
  assert.deepEqual((await buildReport(raw, false)).pending, [row.id])
})
