import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture, writeFixture, runCheck } from './fixtures.mjs'
import { loadSourceData } from '../src/source-data/index.mjs'

test('Копия, другая должность, одинаковое описание у разных организаций', async t => {
  const data = fixture()
  const v = data.vacancies
  v[3].duplicateOf = v[0].id
  v[3].sourceUrl = v[0].sourceUrl + '&utm_source=news'
  v[6].title = 'Инженер'
  v[2].text = v[5].text
  v[4].text = v[5].text
  const result = await loadSourceData(await writeFixture(t, data))
  const report = runCheck(await writeFixture(t, data))
  assert.match(report.stdout, /Сверить похожие публикации: v2, v5/)
  assert.doesNotMatch(report.stdout, /Сверить похожие публикации: .*v4/)
  assert.equal(result.vacancyGroups.length, 19)
  assert.deepEqual(result.vacancies, v)
  assert.deepEqual(result.vacancyGroups.find(g => g.primaryId === 'v0'),
    { primaryId: 'v0', publicationIds: ['v0', 'v3'], employer_id: 'org-А' })
  assert.equal(new Set(result.vacancyGroups.flatMap(g => g.publicationIds)).size, 20)
  v.reverse()
  const reversed = await loadSourceData(await writeFixture(t, data))
  assert.deepEqual(reversed.vacancyGroups, result.vacancyGroups)
})

test('Ошибки группировки блокируют загрузку', async t => {
  for (const mutate of [
    v => v[0].duplicateOf = 'v0',
    v => v[0].duplicateOf = 'unknown',
    v => v[0].duplicateOf = 'v1',
    v => { v[0].duplicateOf = 'v3'; v[3].duplicateOf = 'v0' },
    v => { v[0].duplicateOf = 'v3'; v[3].duplicateOf = 'v6' },
    v => v[3].sourceUrl = v[0].sourceUrl + '&utm_content=1',
    v => v[1].sourceUrl = v[0].sourceUrl
  ]) {
    const data = fixture()
    mutate(data.vacancies)
    await assert.rejects(loadSourceData(await writeFixture(t, data)), /vacancies.json.*(duplicateOf|sourceUrl)/)
  }
})
