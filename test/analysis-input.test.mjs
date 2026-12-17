import test from 'node:test'
import assert from 'node:assert/strict'
import { loadInput } from '../src/analysis-input.mjs'
import { json } from '../src/skill-evidence/cache.mjs'
test('S1. Проверенный вход отделяет действия рынка и отзывы', async () => {
  const data = await loadInput()
  assert.equal(new Set(data.market.map(e=>e.conceptId)).size,40)
  assert.equal(data.pedagogy.length,1)
  for(const key of ['quote','primaryId','sourceId','publisherRole']){
    const report=json('skill-evidence.json')
    report.evidence[0][key]='fake'
    await assert.rejects(loadInput({report}),/evidence/)
  }
  const raw=json('data/skill-evidence/cache/responses.json')
  const missing=raw.results.pop()
  assert.deepEqual((await loadInput({raw})).meta.pending,[missing.id])
})
