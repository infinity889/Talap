import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createResumeAiServer,
  detectProvider,
  sanitizeMethodologistChatPayloadForRemoteAi,
  sanitizeResumeForRemoteAi,
  sanitizeStudentChatPayloadForRemoteAi
} from '../../scripts/resume-ai-server.mjs'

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

test('sanitizeStudentChatPayloadForRemoteAi strips PII from chat message/history and drops extra fields', () => {
  const clean = sanitizeStudentChatPayloadForRemoteAi({
    locale: 'ru',
    message: 'Объясни калибровку датчика, мой тел +7 701 555 12 34 и почта student@test.kz',
    history: [
      { role: 'user', text: 'Привет, мой ИИН 040101500123 @user_handle' },
      { role: 'assistant', text: 'Начнём с проверки нуля на стенде.' }
    ],
    context: {
      specialty: '07140100 Автоматизация',
      targetGoal: 'practice',
      completedSteps: 1,
      totalSteps: 4,
      secretTeacherKey: 'DO_NOT_LEAK',
      standTasks: [
        {
          label: 'Калибровка датчика',
          goal: 'Проверить точность',
          equipment: ['Манометр'],
          steps: ['Подключить питание'],
          deliverable: 'Протокол',
          teacherKey: 'SECRET_ANSWER'
        }
      ]
    }
  })

  assert.equal(clean.mode, 'chat')
  assert.ok(clean.message.includes('калибровку датчика'))
  assert.equal(clean.message.includes('555 12 34'), false)
  assert.equal(clean.message.includes('student@test.kz'), false)
  assert.equal(clean.history[0].text.includes('040101500123'), false)
  assert.equal(clean.history[0].text.includes('@user_handle'), false)
  assert.equal('secretTeacherKey' in clean.context, false)
  assert.equal('teacherKey' in clean.context.standTasks[0], false)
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

test('sanitizeMethodologistChatPayloadForRemoteAi strips PII and drops teacher keys', () => {
  const clean = sanitizeMethodologistChatPayloadForRemoteAi({
    locale: 'ru',
    message: 'Сделай записку для комиссии, почта dean@college.kz, тел +7 777 555 12 34',
    history: [{ role: 'user', text: 'Мой ИИН 900101300123 @methodist_atyrau' }],
    context: {
      specialty: '07140100 Автоматизация',
      capturedOn: '2026-12-17',
      summary: { covered: 2, partial: 0, gap: 33, review: 5, total: 40 },
      teacherKey: 'SECRET_ANSWER',
      priority: {
        label: 'Регулировка приборов',
        moduleTitle: 'Измерения',
        verifiedEmployers: 1,
        activeEmployers: 0,
        groups: 1,
        limitation: 'Только в архиве',
        additionOutcome: 'Корректировать показания'
      }
    }
  })

  assert.equal(clean.mode, 'methodologist_chat')
  assert.ok(clean.message.includes('записку для комиссии'))
  assert.equal(clean.message.includes('dean@college.kz'), false)
  assert.equal(clean.message.includes('555 12 34'), false)
  assert.equal(clean.history[0].text.includes('900101300123'), false)
  assert.equal(clean.history[0].text.includes('@methodist_atyrau'), false)
  assert.equal('teacherKey' in clean.context, false)
})

test('GET /api/health advertises chatSupported: true and POST /api/methodologist-chat validates message', async () => {
  const prevBase = process.env.TALAP_AI_BASE_URL
  const prevGemini = process.env.GEMINI_API_KEY
  delete process.env.TALAP_AI_BASE_URL
  delete process.env.GEMINI_API_KEY
  const server = createResumeAiServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const addr = server.address()
    const res = await fetch(`http://127.0.0.1:${addr.port}/api/health`)
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.ok, true)
    assert.equal(body.kind, 'lightning-ssh')
    assert.equal(body.chatSupported, true)

    const badChat = await fetch(`http://127.0.0.1:${addr.port}/api/methodologist-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ' })
    })
    assert.equal(badChat.status, 400)
  } finally {
    await new Promise((resolve) => server.close(resolve))
    if (prevBase !== undefined) process.env.TALAP_AI_BASE_URL = prevBase
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini
  }
})
