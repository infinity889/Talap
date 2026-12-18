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
let lightningSyncPromise = null
let inferenceInFlight = false
let activeWarmupPromise = null
let lightningWorker = null
let lightningWorkerStartPromise = null
let workerReqSeq = 0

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

export function sanitizeChatTextForRemoteAi(text, maxLen = 1000) {
  return String(text || '')
    .replace(/[\w.-]+@[\w.-]+\.\w+/g, '[email]')
    .replace(/https?:\/\/\S+/gi, '[link]')
    .replace(/\b(?:t\.me|linkedin\.com|github\.com)\/\S+/gi, '[link]')
    .replace(/(?:^|\s)@[\w.-]{3,}/g, ' [handle]')
    .replace(/(?:\+?\d[\d\s()\-]{7,}\d)/g, '[phone]')
    .replace(/\b\d{12}\b/g, '[id]')
    .trim()
    .slice(0, maxLen)
}

export function sanitizeStudentChatPayloadForRemoteAi(payload) {
  const ctx = payload?.context && typeof payload.context === 'object' ? payload.context : {}
  const activeMod =
    ctx.activeModule && typeof ctx.activeModule === 'object'
      ? {
          id: String(ctx.activeModule.id || '').slice(0, 64),
          title: String(ctx.activeModule.title || '').slice(0, 140),
          outcomes: Array.isArray(ctx.activeModule.outcomes)
            ? ctx.activeModule.outcomes.slice(0, 6).map((o) => String(o || '').slice(0, 160))
            : []
        }
      : null
  const steps = Array.isArray(ctx.steps)
    ? ctx.steps.slice(0, 6).map((s) => ({
        title: String(s?.title || '').slice(0, 120),
        moduleTitle: String(s?.moduleTitle || '').slice(0, 100),
        done: Boolean(s?.done),
        rationale: String(s?.rationale || '').slice(0, 160),
        actionHint: String(s?.actionHint || '').slice(0, 160)
      }))
    : []
  const standTasks = Array.isArray(ctx.standTasks)
    ? ctx.standTasks.slice(0, 3).map((st) => ({
        label: String(st?.label || '').slice(0, 100),
        goal: String(st?.goal || '').slice(0, 160),
        equipment: Array.isArray(st?.equipment)
          ? st.equipment.slice(0, 5).map((e) => String(e || '').slice(0, 60))
          : [],
        steps: Array.isArray(st?.steps)
          ? st.steps.slice(0, 6).map((step) => String(step || '').slice(0, 140))
          : [],
        deliverable: String(st?.deliverable || '').slice(0, 140)
      }))
    : []
  const history = Array.isArray(payload?.history)
    ? payload.history.slice(-8).map((m) => ({
        role: m?.role === 'assistant' ? 'assistant' : 'user',
        text: sanitizeChatTextForRemoteAi(m?.text, 500)
      }))
    : []

  return {
    mode: 'chat',
    locale: payload?.locale === 'kk' ? 'kk' : 'ru',
    message: sanitizeChatTextForRemoteAi(payload?.message, 1000),
    history,
    context: {
      specialty: String(ctx.specialty || '').slice(0, 160),
      targetGoal: ctx.targetGoal === 'internship' ? 'internship' : 'practice',
      completedSteps: Number.isFinite(Number(ctx.completedSteps)) ? Number(ctx.completedSteps) : 0,
      totalSteps: Number.isFinite(Number(ctx.totalSteps)) ? Number(ctx.totalSteps) : 0,
      activeModule: activeMod,
      steps,
      standTasks
    }
  }
}

export function sanitizeMethodologistChatPayloadForRemoteAi(payload) {
  const ctx = payload?.context && typeof payload.context === 'object' ? payload.context : {}
  const activeMod =
    ctx.activeModule && typeof ctx.activeModule === 'object'
      ? {
          id: String(ctx.activeModule.id || '').slice(0, 64),
          title: String(ctx.activeModule.title || '').slice(0, 140),
          outcomes: Array.isArray(ctx.activeModule.outcomes)
            ? ctx.activeModule.outcomes.slice(0, 5).map((o) => String(o || '').slice(0, 160))
            : []
        }
      : null
  const reviewSkills = Array.isArray(ctx.reviewSkills)
    ? ctx.reviewSkills.slice(0, 5).map((r) => ({
        label: String(r?.label || '').slice(0, 100),
        rank: Number.isFinite(Number(r?.rank)) ? Number(r.rank) : null,
        vacancies: Number.isFinite(Number(r?.vacancies)) ? Number(r.vacancies) : 0,
        directEmployers: Number.isFinite(Number(r?.directEmployers)) ? Number(r.directEmployers) : 0
      }))
    : []
  const priority =
    ctx.priority && typeof ctx.priority === 'object'
      ? {
          label: String(ctx.priority.label || '').slice(0, 100),
          moduleTitle: String(ctx.priority.moduleTitle || '').slice(0, 120),
          verifiedEmployers: Number.isFinite(Number(ctx.priority.verifiedEmployers))
            ? Number(ctx.priority.verifiedEmployers)
            : 0,
          activeEmployers: Number.isFinite(Number(ctx.priority.activeEmployers))
            ? Number(ctx.priority.activeEmployers)
            : 0,
          groups: Number.isFinite(Number(ctx.priority.groups)) ? Number(ctx.priority.groups) : 0,
          limitation: String(ctx.priority.limitation || '').slice(0, 160),
          additionOutcome: String(ctx.priority.additionOutcome || '').slice(0, 200)
        }
      : null
  const defense =
    ctx.defense && typeof ctx.defense === 'object'
      ? {
          label: String(ctx.defense.label || '').slice(0, 100),
          verifiedEmployers: Number.isFinite(Number(ctx.defense.verifiedEmployers))
            ? Number(ctx.defense.verifiedEmployers)
            : 0,
          activeEmployers: Number.isFinite(Number(ctx.defense.activeEmployers))
            ? Number(ctx.defense.activeEmployers)
            : 0,
          groups: Number.isFinite(Number(ctx.defense.groups)) ? Number(ctx.defense.groups) : 0,
          status: String(ctx.defense.status || '').slice(0, 140)
        }
      : null
  const summary =
    ctx.summary && typeof ctx.summary === 'object'
      ? {
          covered: Number.isFinite(Number(ctx.summary.covered)) ? Number(ctx.summary.covered) : 0,
          partial: Number.isFinite(Number(ctx.summary.partial)) ? Number(ctx.summary.partial) : 0,
          gap: Number.isFinite(Number(ctx.summary.gap)) ? Number(ctx.summary.gap) : 0,
          review: Number.isFinite(Number(ctx.summary.review)) ? Number(ctx.summary.review) : 0,
          total: Number.isFinite(Number(ctx.summary.total)) ? Number(ctx.summary.total) : 0
        }
      : null
  const history = Array.isArray(payload?.history)
    ? payload.history.slice(-8).map((m) => ({
        role: m?.role === 'assistant' ? 'assistant' : 'user',
        text: sanitizeChatTextForRemoteAi(m?.text, 500)
      }))
    : []

  return {
    mode: 'methodologist_chat',
    locale: payload?.locale === 'kk' ? 'kk' : 'ru',
    message: sanitizeChatTextForRemoteAi(payload?.message, 1000),
    history,
    context: {
      specialty: String(ctx.specialty || '').slice(0, 160),
      capturedOn: String(ctx.capturedOn || '').slice(0, 32),
      summary,
      activeModule: activeMod,
      priority,
      defense,
      reviewSkills
    }
  }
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
  if (lightningSyncPromise) return lightningSyncPromise
  lightningSyncPromise = (async () => {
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
  })()
  try {
    await lightningSyncPromise
  } finally {
    lightningSyncPromise = null
  }
}

function resetLightningWorker(worker, reason) {
  if (!worker) return
  if (lightningWorker === worker) {
    lightningWorker = null
  }
  if (worker.activeReq) {
    const req = worker.activeReq
    worker.activeReq = null
    clearTimeout(req.timer)
    req.reject(new Error(reason || 'Lightning worker closed'))
  }
  try {
    worker.child.stdin.end()
  } catch {
    // ignore
  }
  try {
    worker.child.kill()
  } catch {
    // ignore
  }
}

export function shutdownLightningWorker() {
  if (lightningWorker) {
    resetLightningWorker(lightningWorker, 'Server shutting down')
  }
}

async function ensureLightningWorker() {
  if (lightningWorker?.ready) {
    return lightningWorker
  }
  if (lightningWorkerStartPromise) {
    return lightningWorkerStartPromise
  }

  lightningWorkerStartPromise = (async () => {
    await ensureLightningScriptSynced()

    // Respect single-inference lock across talap-batch and talap-match without modifying them.
    // The worker keeps Qwen3-4B warm in RAM between turns and auto-exits after 3 min idle.
    const remoteCmd = [
      `mkdir -p ${STUDIO_BASE}/talap-batch ${STUDIO_RESUME_DIR}`,
      `if test -e ${STUDIO_BASE}/talap-match/match.lock && ! flock -n ${STUDIO_BASE}/talap-match/match.lock true; then echo "LOCKED_MATCH" >&2; exit 2; fi`,
      `flock -n ${STUDIO_BASE}/talap-batch/batch.lock ${STUDIO_PYTHON} -u ${STUDIO_SCRIPT} --serve`
    ].join(' && ')

    return await new Promise((resolve, reject) => {
      const child = spawn('ssh', [...SSH_FLAGS, SSH_ALIAS, remoteCmd], { windowsHide: true })
      const worker = {
        child,
        ready: false,
        buffer: '',
        stderrTail: '',
        activeReq: null
      }
      lightningWorker = worker

      let settled = false
      const startTimer = setTimeout(() => {
        if (settled) return
        settled = true
        resetLightningWorker(worker, 'Lightning worker startup timed out')
        reject(new Error('Lightning worker startup timed out'))
      }, 45000)

      function failStart(err) {
        if (settled) return
        settled = true
        clearTimeout(startTimer)
        resetLightningWorker(worker, err.message)
        reject(err)
      }

      child.stdout.on('data', (chunk) => {
        worker.buffer += chunk.toString('utf8')
        let nlIdx = worker.buffer.indexOf('\n')
        while (nlIdx !== -1) {
          const line = worker.buffer.slice(0, nlIdx).trim()
          worker.buffer = worker.buffer.slice(nlIdx + 1)
          nlIdx = worker.buffer.indexOf('\n')
          if (!line) continue
          let msg
          try {
            msg = JSON.parse(line)
          } catch {
            continue
          }
          if (msg.ready === true && !settled) {
            settled = true
            clearTimeout(startTimer)
            worker.ready = true
            resolve(worker)
            continue
          }
          const req = worker.activeReq
          if (!req || (msg.id && msg.id !== req.id)) continue
          if (msg.event === 'delta' && typeof msg.delta === 'string') {
            req.onDelta?.(msg.delta)
          } else if (msg.event === 'done') {
            worker.activeReq = null
            clearTimeout(req.timer)
            req.resolve(msg.result)
          } else if (msg.event === 'error') {
            worker.activeReq = null
            clearTimeout(req.timer)
            req.reject(new Error(msg.error || 'Lightning worker error'))
          }
        }
      })

      child.stderr.on('data', (chunk) => {
        worker.stderrTail = (worker.stderrTail + chunk.toString('utf8')).slice(-600)
      })

      child.on('error', (err) => {
        if (!settled) {
          failStart(err)
        } else {
          resetLightningWorker(worker, err.message)
        }
      })

      child.on('close', (code) => {
        const detail = worker.stderrTail.trim()
        const msg = detail
          ? `Lightning worker exited (${code}): ${detail.slice(0, 300)}`
          : `Lightning worker exited (${code})`
        if (!settled) {
          failStart(new Error(msg))
        } else {
          resetLightningWorker(worker, msg)
        }
      })
    })
  })()

  try {
    return await lightningWorkerStartPromise
  } finally {
    lightningWorkerStartPromise = null
  }
}

function prewarmLightningWorker() {
  if (lightningWorker?.ready || lightningWorkerStartPromise || inferenceInFlight) return
  void ensureLightningWorker().catch(() => {
    // Best-effort prewarm; real request surfaces errors if Studio is unreachable.
  })
}

async function runLightningQwen(safePayload, options = {}) {
  if (activeWarmupPromise && safePayload.mode !== 'warmup') {
    await activeWarmupPromise.catch(() => {})
  }
  if (inferenceInFlight) {
    throw new Error('LIGHTNING_BUSY')
  }
  inferenceInFlight = true
  try {
    const worker = await ensureLightningWorker()
    const reqId = String(++workerReqSeq)
    const onDelta = typeof options.onDelta === 'function' ? options.onDelta : null

    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        resetLightningWorker(worker, 'Lightning inference timed out')
      }, 150000)

      worker.activeReq = {
        id: reqId,
        onDelta,
        resolve,
        reject,
        timer
      }

      try {
        worker.child.stdin.write(
          JSON.stringify({ ...safePayload, id: reqId, stream: Boolean(onDelta) }) + '\n'
        )
      } catch (err) {
        resetLightningWorker(worker, err instanceof Error ? err.message : 'Worker write failed')
      }
    })
  } finally {
    inferenceInFlight = false
  }
}

function triggerLightningContextWarmup(payload) {
  if (inferenceInFlight || activeWarmupPromise) return false
  const target = payload?.target === 'methodologist_chat' ? 'methodologist_chat' : 'chat'
  const safe =
    target === 'methodologist_chat'
      ? sanitizeMethodologistChatPayloadForRemoteAi({ ...payload, message: '.', history: [] })
      : sanitizeStudentChatPayloadForRemoteAi({ ...payload, message: '.', history: [] })
  const warmupPayload = { ...safe, mode: 'warmup', target }

  activeWarmupPromise = runLightningQwen(warmupPayload)
    .catch(() => {
      // Best-effort KV-cache warmup; real requests handle errors cleanly.
    })
    .finally(() => {
      activeWarmupPromise = null
    })
  return true
}

async function callLightningQwen(payload) {
  const safePayload = {
    mode: 'resume',
    locale: payload.locale === 'kk' ? 'kk' : 'ru',
    targetGoal: payload.targetGoal === 'internship' ? 'internship' : 'practice',
    specialty: payload.specialty,
    modules: Array.isArray(payload.modules) ? payload.modules : [],
    skills: Array.isArray(payload.skills) ? payload.skills : [],
    resumeText: sanitizeResumeForRemoteAi(payload.resumeText)
  }
  return runLightningQwen(safePayload)
}

async function callLightningStudentChat(payload, options) {
  const safePayload = sanitizeStudentChatPayloadForRemoteAi(payload)
  return runLightningQwen(safePayload, options)
}

async function callLightningMethodologistChat(payload, options) {
  const safePayload = sanitizeMethodologistChatPayloadForRemoteAi(payload)
  return runLightningQwen(safePayload, options)
}

function setCors(req, res) {
  const origin = req.headers.origin || ''
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept')
}

function sendJson(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

function writeSseEvent(res, event, data) {
  if (res.writableEnded) return
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

function startSse(res) {
  res.statusCode = 200
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders?.()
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

async function callStudentChatProvider(provider, payload, options = {}) {
  if (provider.kind === 'lightning-ssh') {
    const result = await callLightningStudentChat(payload, options)
    const reply = String(result?.reply || '').trim()
    if (!reply) throw new Error('EMPTY_LIGHTNING_REPLY')
    return reply
  }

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

function buildMethodologistChatPrompts(payload) {
  const lang = payload.locale === 'kk' ? 'Kazakh (kk)' : 'Russian (ru)'
  const safe = sanitizeMethodologistChatPayloadForRemoteAi(payload)
  const systemPrompt = [
    'You are Talap Curriculum Methodologist Assistant for vocational colleges in Kazakhstan.',
    `Respond concisely and clearly in ${lang} (short bullet points or 3-6 focused sentences).`,
    'Ground EVERY number, employer count, status, and module reference STRICTLY in the provided snapshot context.',
    'NEVER invent employers, percentages, or active demand; always keep archive/evidence caveats intact.',
    'When drafting a committee memo, learning outcome, or employer question, explicitly label it as a draft for methodologist review.',
    'NEVER include teacher answer keys or grading secrets.'
  ].join('\n')

  const historyLines = safe.history.map(
    (m) => `${m.role === 'assistant' ? 'Assistant' : 'Methodologist'}: ${m.text}`
  )

  const userPrompt = JSON.stringify({
    context: safe.context,
    recentHistory: historyLines,
    methodologistQuestion: safe.message
  })
  return { systemPrompt, userPrompt }
}

async function callMethodologistChatProvider(provider, payload, options = {}) {
  if (provider.kind === 'lightning-ssh') {
    const result = await callLightningMethodologistChat(payload, options)
    const reply = String(result?.reply || '').trim()
    if (!reply) throw new Error('EMPTY_LIGHTNING_REPLY')
    return reply
  }

  const { systemPrompt, userPrompt } = buildMethodologistChatPrompts(payload)
  if (provider.kind === 'openai-compatible') {
    const headers = { 'Content-Type': 'application/json' }
    if (provider.apiKey) headers.Authorization = `Bearer ${provider.apiKey}`
    const response = await fetch(`${provider.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: provider.model,
        temperature: 0.25,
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
        generationConfig: { temperature: 0.25 }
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

export function createResumeAiServer(options = {}) {
  const autoPrewarm = Boolean(options.autoPrewarm)
  return http.createServer(async (req, res) => {
    setCors(req, res)
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    const provider = detectProvider()
    if (req.method === 'GET' && req.url === '/api/health') {
      if (autoPrewarm && provider.kind === 'lightning-ssh') {
        prewarmLightningWorker()
      }
      sendJson(res, 200, {
        ok: true,
        provider: provider.provider,
        model: provider.model,
        kind: provider.kind,
        chatSupported: true,
        streamingSupported: true,
        workerReady: Boolean(lightningWorker?.ready)
      })
      return
    }

    if (req.method === 'POST' && req.url === '/api/warmup') {
      try {
        const raw = await readBody(req)
        const payload = raw.trim() ? JSON.parse(raw) : {}
        let started = false
        if (autoPrewarm && provider.kind === 'lightning-ssh') {
          started = triggerLightningContextWarmup(payload)
        }
        sendJson(res, 202, { ok: true, started, workerReady: Boolean(lightningWorker?.ready) })
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Warmup failed'
        sendJson(res, msg === 'PAYLOAD_TOO_LARGE' ? 413 : 400, { error: msg })
      }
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

    if (req.method === 'POST' && (req.url === '/api/student-chat' || req.url === '/api/methodologist-chat')) {
      const isMethodologist = req.url === '/api/methodologist-chat'
      const wantsSseHeader = String(req.headers.accept || '').includes('text/event-stream')
      let sseStarted = false
      try {
        const raw = await readBody(req)
        const payload = JSON.parse(raw)
        if (!payload || typeof payload.message !== 'string' || !payload.message.trim()) {
          sendJson(res, 400, { error: 'message is required' })
          return
        }
        const wantsStream = Boolean(payload.stream) || wantsSseHeader
        const callFn = isMethodologist ? callMethodologistChatProvider : callStudentChatProvider

        if (wantsStream) {
          startSse(res)
          sseStarted = true
          writeSseEvent(res, 'meta', {
            provider: provider.provider,
            model: provider.model
          })
          let emittedAny = false
          const reply = await callFn(provider, payload, {
            onDelta: (delta) => {
              emittedAny = true
              writeSseEvent(res, 'delta', { delta })
            }
          })
          if (!emittedAny && reply) {
            writeSseEvent(res, 'delta', { delta: reply })
          }
          writeSseEvent(res, 'done', {
            provider: provider.provider,
            model: provider.model,
            reply
          })
          res.end()
          return
        }

        const reply = await callFn(provider, payload)
        sendJson(res, 200, {
          provider: provider.provider,
          model: provider.model,
          reply
        })
      } catch (error) {
        const msg =
          error instanceof Error
            ? error.message
            : isMethodologist
              ? 'Methodologist AI request failed'
              : 'Chat AI request failed'
        if (sseStarted) {
          writeSseEvent(res, 'error', { error: msg })
          res.end()
        } else {
          const code = msg === 'PAYLOAD_TOO_LARGE' ? 413 : msg === 'LIGHTNING_BUSY' ? 429 : 502
          sendJson(res, code, { error: msg })
        }
      }
      return
    }

    sendJson(res, 404, { error: 'Not found' })
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const provider = detectProvider()
  const server = createResumeAiServer({ autoPrewarm: true })
  const handleStop = () => {
    shutdownLightningWorker()
    server.close(() => process.exit(0))
  }
  process.on('SIGINT', handleStop)
  process.on('SIGTERM', handleStop)
  server.listen(PORT, HOST, () => {
    console.log(
      `Talap Resume AI proxy listening on http://${HOST}:${PORT} · ${provider.provider} (${provider.model})`
    )
    if (provider.kind === 'lightning-ssh') {
      prewarmLightningWorker()
    }
  })
}
