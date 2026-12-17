import assert from 'node:assert/strict'
import test from 'node:test'
import { score } from '../../src/skill-evidence/metrics.mjs'

test('TP, FP, FN, F1, повторы и неверный объект', () => {
  const metrics = score([{ expected: ['a','b','c'], predicted: ['a','b','b','d'] }, { expected: [], predicted: ['z'] }])
  assert.deepEqual([metrics.tp,metrics.fp,metrics.fn], [2,2,1])
  assert.equal(metrics.precision, 0.5)
  assert.equal(metrics.recall, 2/3)
  assert.equal(metrics.f1, 4/7)
  assert.equal(score([]).f1, null)
  assert.equal(score([{ expected:['a'], predicted:[] }]).pass, false)
  const misplaced = score([{ expected: ['a'], predicted: ['a'], wrongContext: ['a'] }])
  assert.deepEqual([misplaced.tp, misplaced.fp, misplaced.fn], [0,1,1])
})
