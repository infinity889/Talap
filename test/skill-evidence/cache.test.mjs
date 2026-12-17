import test from 'node:test'
import assert from 'node:assert/strict'
import { canonical, digest, validate, currentVersion, model } from '../../src/skill-evidence/cache.mjs'

const doc = { id: 'x', text: '🔧 Калибровка датчиков' }
function snapshot(overrides = {}) {
  const skills = [{ a: 'Калибровка', o: 'датчиков', start: 3, end: doc.text.length, quote: doc.text.slice(3), ...overrides }]
  return { version: currentVersion, model, total: 1, offsetUnit: 'UTF-16', results: [{
    id: doc.id, status: 'ok', seconds: 1, skills, checksum: digest(canonical(skills)),
    key: digest(currentVersion + ':' + digest(doc.text))
  }] }
}
test('Проверка кода документа и UTF-16', () => {
  assert.equal(validate(snapshot(), [doc]).ready.length, 1)
  for (const overrides of [{ start: 2 }, { end: 9999 }, { quote: 'текст' }, { start: 1 }, { a: 5 }]) {
    assert.throws(() => validate(snapshot(overrides), [doc]))
  }
  const damaged = snapshot()
  damaged.results[0].skills[0].a = 'подмена'
  assert.throws(() => validate(damaged, [doc]), /checksum/)
  assert.throws(() => validate(snapshot(), [{ ...doc, id: 'other' }]))
  assert.throws(() => validate(snapshot(), [{ ...doc, text: 'Изменение' }]))
  assert.throws(() => validate({ ...snapshot(), version: 'old' }, [doc]))
  const dup = snapshot()
  dup.results.push(dup.results[0])
  assert.throws(() => validate(dup, [doc]))
})

test('Новый документ ждёт инференса, строгий импорт отклоняет неполный снимок', () => {
  const rows = [doc, { id: 'новый', text: 'Текст' }]
  const result = validate(snapshot(), rows, { strict: false })
  assert.deepEqual(result.pending, ['новый'])
  assert.equal(result.ready.length, 1)
  assert.throws(() => validate(snapshot(), rows))
})
