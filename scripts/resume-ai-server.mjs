import { spawn } from 'node:child_process'
import http from 'node:http'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.TALAP_AI_PORT || 8787)
const HOST = process.env.TALAP_AI_HOST || '127.0.0.1'
const MAX_BODY_BYTES = 64 * 1024

const STUDIO_BASE = '/teamspace/studios/this_studio'
const STUDIO_RESUME_DIR = `${STUDIO_BASE}/talap-resume`
const STUDIO_SCRIPT = `${STUDIO_RESUME_DIR}/resume_plan_qwen.py`
const STUDIO_PYTHON = `${STUDIO_BASE}/.talap-cpu/venv/bin/python`
const SSH_ALIAS = process.env.TALAP_SSH_ALIAS || 'lightning'
const SSH_FLAGS = [
  '-o',
  'BatchMode=yes',
  '-o',
  'StrictHostKeyChecking=yes',
  '-o',
  'ConnectTimeout=20',
  '-o',
  'ServerAliveInterval=15',
  '-o',
  'ServerAliveCountMax=3'
]

const LOCAL_QWEN_SCRIPT = fileURLToPath(new URL('./resume_plan_qwen.py', import.meta.url))
let lightningSynced = false
let inferenceInFlight = false

export function sanitizeResumeForRemoteAi(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .filter(
      (line) =>
        !/^\s*(фио|имя|фамилия|аты-жөні|телефон|тел|phone|email|e-mail|почта|адрес|мекенжай|дата рождения|туған күні|иин|жсн)\s*[:\-]/i.test(
          line
        )
    )
    .map((line) =>
      line
        .replace(/[\w.-]+@[\w.-]+\.\w+/g, '[email]')
        .replace(/https?:\/\/\S+/gi, '[link]')
        .replace(/\b(?:t\.me|linkedin\.com|github\.com)\/\S+/gi, '[link]')
        .replace(/(?:^|\s)@[\w.-]{3,}/g, ' [handle]')
        .replace(/(?:\+?\d[\d\s()\-]{7,}\d)/g, '[phone]')
        .replace(/\b\d{12}\b/g, '[id]')
    )
  return lines.join('\n').trim().slice(0, 2400)
}

export function detectProvider() {
  if (process.env.TALAP_AI_BASE_URL) {
    return {
      kind: 'openai-compatible',
      provider: process.env.TALAP_AI_PROVIDER || 'Qwen / OpenAI-compatible',
      baseUrl: process.env.TALAP_AI_BASE_URL.replace(/\/+$/, ''),
      model: process.env.TALAP_AI_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
      apiKey: process.env.TALAP_AI_API_KEY || ''
    }
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      kind: 'gemini',
      provider: 'Gemini',
      model: process.env.TALAP_GEMINI_MODEL || 'gemini-2.5-flash',
      apiKey: process.env.GEMINI_API_KEY
    }
  }
  return {
    kind: 'lightning-ssh',
    provider: 'Lightning AI',
    model: 'Qwen3-4B-Instruct-2507'
  }
}

function runCommand(bin, args, input, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { windowsHide: true })
    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error(`${bin} timed out after ${timeoutMs}ms`))
    }, timeoutMs)

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8')
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8')
    })
    child.on('error', (err) => {
      clearTimeout(timer)
      reject(err)
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0) {
        reject(new Error(`${bin} exited with ${code}: ${(stderr || stdout).trim().slice(0, 400)}`))
        return
      }
      resolve(stdout.trim())
    })
    if (input !== undefined) {
      child.stdin.write(input)
      child.stdin.end()
    }
  })
}

async function ensureLightningScriptSynced() {
  if (lightningSynced) return
  await runCommand('ssh', [...SSH_FLAGS, SSH_ALIAS, `mkdir -p ${STUDIO_RESUME_DIR}`], undefined, 30000)
  const localPath = LOCAL_QWEN_SCRIPT.replace(/\\/g, '/')
  await runCommand(
    'sftp',
    [...SSH_FLAGS, '-b', '-', SSH_ALIAS],
    `cd ${STUDIO_RESUME_DIR}\nput "${localPath}" resume_plan_qwen.py.upload\n`,
    30000
  )
  await runCommand(
    'ssh',
    [
      ...SSH_FLAGS,
      SSH_ALIAS,
      `mv ${STUDIO_RESUME_DIR}/resume_plan_qwen.py.upload ${STUDIO_SCRIPT}`
    ],
    undefined,
    30000
  )
  lightningSynced = true
}

async function callLightningQwen(payload) {
  if (inferenceInFlight) {
    throw new Error('LIGHTNING_BUSY')
  }
  inferenceInFlight = true
  try {
    await ensureLightningScriptSynced()
    const safePayload = {
      locale: payload.locale === 'kk' ? 'kk' : 'ru',
      targetGoal: payload.targetGoal === 'internship' ? 'internship' : 'practice',
      specialty: payload.specialty,
      modules: Array.isArray(payload.modules) ? payload.modules : [],
      skills: Array.isArray(payload.skills) ? payload.skills : [],
      resumeText: sanitizeResumeForRemoteAi(payload.resumeText)
    }

    // Respect single-inference lock across talap-batch and talap-match without modifying them
    const remoteCmd = [
      `mkdir -p ${STUDIO_BASE}/talap-batch ${STUDIO_RESUME_DIR}`,
      `if test -e ${STUDIO_BASE}/talap-match/match.lock && ! flock -n ${STUDIO_BASE}/talap-match/match.lock true; then echo "LOCKED_MATCH" >&2; exit 2; fi`,
      `flock -n ${STUDIO_BASE}/talap-batch/batch.lock timeout 150 ${STUDIO_PYTHON} -u ${STUDIO_SCRIPT}`
    ].join(' && ')

    const stdout = await runCommand(
      'ssh',
      [...SSH_FLAGS, SSH_ALIAS, remoteCmd],
      JSON.stringify(safePayload),
      165000
    )
    return extractJson(stdout)
  } finally {
    inferenceInFlight = false
  }
}

function setCors(req, res) {
  const origin = req.headers.origin || ''
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}

function sendJson(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

function extractJson(text) {
  const trimmed = String(text || '').trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  return JSON.parse(fenced ? fenced[1].trim() : trimmed)
}

function buildPrompts(payload) {
  const lang = payload.locale === 'kk' ? 'Kazakh (kk)' : 'Russian (ru)'
  const goalDesc =
    payload.targetGoal === 'practice'
      ? 'college industrial practice (производственная практика)'
      : 'internship or first junior technician job (стажировка или первая работа)'

  const systemPrompt = [
    'You are Talap Career & Practice Advisor for current college students in Kazakhstan.',
    `Respond STRICTLY in ${lang} and return ONLY valid JSON with no extra text.`,
    'You MUST ground every skill and step ONLY in the provided conceptId and moduleId lists.',
    'NEVER invent conceptIds, NEVER fabricate employer counts, and NEVER include teacher answer keys.',
    'JSON schema:',
    '{',
    '  "summary": "2-3 concise sentences summarizing what the student already has and what to focus on before practice/internship",',
    '  "matchedConceptIds": ["conceptId1", "conceptId2"],',
    '  "steps": [',
    '    {',
    '      "conceptId": "exact conceptId from skills list",',
    '      "moduleId": "exact moduleId from modules list or empty string",',
    '      "title": "short actionable step title",',
    '      "rationale": "why this skill matters for their goal based on the provided counts",',
    '      "actionHint": "concrete practical preparation tip for a college student"',
    '    }',
    '  ]',
    '}',
    'Provide 3 to 4 prioritized steps for missing skills (excluding matchedConceptIds).'
  ].join('\n')

  const userPrompt = JSON.stringify({
    specialty: payload.specialty,
    targetGoal: goalDesc,
    modules: payload.modules,
    skills: payload.skills,
    studentResume: sanitizeResumeForRemoteAi(payload.resumeText)
  })

  return { systemPrompt, userPrompt }
}

function buildStudentChatPrompts(payload) {
  const lang = payload.locale === 'kk' ? 'Kazakh (kk)' : 'Russian (ru)'
  const systemPrompt = [
    'You are Talap AI Study Tutor for a vocational college student in Kazakhstan.',
    `Respond concisely and clearly in ${lang}.`,
    'Ground your advice strictly in the provided specialty, learning plan steps, module outcomes, and student stand tasks.',
    'NEVER invent fake employer counts and NEVER reveal teacher answer keys or grading secrets.',
    'Give actionable study explanations, short numbered steps, or self-check questions.'
  ].join('\n')

  const historyLines = Array.isArray(payload.history)
    ? payload.history.slice(-6).map((m) => `${m.role === 'assistant' ? 'Tutor' : 'Student'}: ${String(m.text || '')}`)
    : []

  const userPrompt = JSON.stringify({
    context: payload.context || {},
    recentHistory: historyLines,
    studentQuestion: String(payload.message || '').slice(0, 1500)
  })
  return { systemPrompt, userPrompt }
}

async function callStudentChatProvider(provider, payload) {
  const { systemPrompt, userPrompt } = buildStudentChatPrompts(payload)
  if (provider.kind === 'openai-compatible') {
    const headers = { 'Content-Type': 'application/json' }
    if (provider.apiKey) headers.Authorization = `Bearer ${provider.apiKey}`
    const response = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: provider.model,
        temperature: 0.35,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    })
    if (!response.ok) throw new Error(`Upstream AI HTTP ${response.status}`)
    const data = await response.json()
    return String(data?.choices?.[0]?.message?.content || '').trim()
  }

  if (provider.kind === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(provider.model)}:generateContent?key=${encodeURIComponent(provider.apiKey)}`
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.35 }
      })
    })
    if (!response.ok) throw new Error(`Gemini API HTTP ${response.status}`)
    const data = await response.json()
    return String(data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim()
  }

  throw new Error('CHAT_LOCAL_FALLBACK')
}

async function callProvider(provider, payload) {
  if (provider.kind === 'lightning-ssh') {
    return callLightningQwen(payload)
  }

  const { systemPrompt, userPrompt } = buildPrompts(payload)

  if (provider.kind === 'openai-compatible') {
    const headers = { 'Content-Type': 'application/json' }
    if (provider.apiKey) headers.Authorization = `Bearer ${provider.apiKey}`
    const response = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: provider.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    })
    if (!response.ok) {
      throw new Error(`Upstream AI HTTP ${response.status}`)
    }
    const data = await response.json()
    const content = data?.choices?.[0]?.message?.content
    return extractJson(content)
  }

  // Gemini API
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(provider.model)}:generateContent?key=${encodeURIComponent(provider.apiKey)}`
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json'
      }
    })
  })
  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`)
  }
  const data = await response.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  return extractJson(text)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

export function createResumeAiServer() {
  return http.createServer(async (req, res) => {
    setCors(req, res)
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    const provider = detectProvider()
    if (req.method === 'GET' && req.url === '/api/health') {
      sendJson(res, 200, { ok: true, provider: provider.provider, model: provider.model, kind: provider.kind })
      return
    }

    if (req.method === 'POST' && req.url === '/api/resume-plan') {
      try {
        const raw = await readBody(req)
        const payload = JSON.parse(raw)
        if (!payload || typeof payload.resumeText !== 'string' || !payload.resumeText.trim()) {
          sendJson(res, 400, { error: 'resumeText is required' })
          return
        }
        const aiResult = await callProvider(provider, payload)
        sendJson(res, 200, {
          provider: provider.provider,
          model: provider.model,
          summary: typeof aiResult.summary === 'string' ? aiResult.summary : '',
          matchedConceptIds: Array.isArray(aiResult.matchedConceptIds)
            ? aiResult.matchedConceptIds
            : [],
          steps: Array.isArray(aiResult.steps) ? aiResult.steps : []
        })
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'AI request failed'
        const code = msg === 'PAYLOAD_TOO_LARGE' ? 413 : msg === 'LIGHTNING_BUSY' ? 429 : 502
        sendJson(res, code, { error: msg })
      }
      return
    }

    if (req.method === 'POST' && req.url === '/api/student-chat') {
      try {
        const raw = await readBody(req)
        const payload = JSON.parse(raw)
        if (!payload || typeof payload.message !== 'string' || !payload.message.trim()) {
          sendJson(res, 400, { error: 'message is required' })
          return
        }
        const reply = await callStudentChatProvider(provider, payload)
        sendJson(res, 200, {
          provider: provider.provider,
          model: provider.model,
          reply
        })
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Chat AI request failed'
        const code = msg === 'PAYLOAD_TOO_LARGE' ? 413 : 502
        sendJson(res, code, { error: msg })
      }
      return
    }

    sendJson(res, 404, { error: 'Not found' })
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const provider = detectProvider()
  const server = createResumeAiServer()
  server.listen(PORT, HOST, () => {
    console.log(
      `Talap Resume AI proxy listening on http://${HOST}:${PORT} · ${provider.provider} (${provider.model})`
    )
  })
}
