import assert from 'node:assert/strict'
import test from 'node:test'
import { detectProvider, sanitizeResumeForRemoteAi } from '../../scripts/resume-ai-server.mjs'

test('sanitizeResumeForRemoteAi strips PII while preserving technical college skills', () => {
  const raw = [
    'ФИО: Иванов Иван Иванович',
    'Телефон: +7 (701) 555-12-34',
    'Email: student@example.kz',
    'ИИН: 040101500123',
    'Telegram @student_kz https://t.me/student_kz',
    'Студент 3 курса, монтаж схем соединений, расчёт погрешности, работа с манометром',
    'Связаться по 8 777 123 45 67 или mail@test.ru'
  ].join('\n')

  const clean = sanitizeResumeForRemoteAi(raw)
  assert.ok(clean.includes('монтаж схем соединений'))
  assert.ok(clean.includes('расчёт погрешности'))
  assert.equal(clean.includes('Иванов'), false)
  assert.equal(clean.includes('555-12-34'), false)
  assert.equal(clean.includes('123 45 67'), false)
  assert.equal(clean.includes('student@example.kz'), false)
  assert.equal(clean.includes('mail@test.ru'), false)
  assert.equal(clean.includes('040101500123'), false)
  assert.equal(clean.includes('@student_kz'), false)
  assert.equal(clean.includes('https://t.me'), false)
})

test('detectProvider defaults to Lightning AI Studio Qwen3-4B when no HTTP/Gemini env is set', () => {
  const prevBase = process.env.TALAP_AI_BASE_URL
  const prevGemini = process.env.GEMINI_API_KEY
  delete process.env.TALAP_AI_BASE_URL
  delete process.env.GEMINI_API_KEY
  try {
    const provider = detectProvider()
    assert.equal(provider.kind, 'lightning-ssh')
    assert.equal(provider.provider, 'Lightning AI')
    assert.equal(provider.model, 'Qwen3-4B-Instruct-2507')
  } finally {
    if (prevBase !== undefined) process.env.TALAP_AI_BASE_URL = prevBase
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini
  }
})
