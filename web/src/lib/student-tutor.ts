import type { Student } from '../types/analysis'
import type { TalapSnapshot, UiLocale } from '../types/talap'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from './demand'
import { buildOfflineResumePlan, type ResumePlanResult, type StudentTargetGoal } from './resume-plan'

export const DEFAULT_CHAT_ENDPOINT = 'http://127.0.0.1:8787/api/student-chat'

export function resolveHealthEndpoint(chatEndpoint?: string): string {
  const target = chatEndpoint?.trim() ?? ''
  if (!target) return ''
  try {
    const parsed = new URL(target)
    parsed.pathname = '/api/health'
    parsed.search = ''
    parsed.hash = ''
    return parsed.toString()
  } catch {
    return ''
  }
}

export function resolveWarmupEndpoint(chatEndpoint?: string): string {
  const target = chatEndpoint?.trim() ?? ''
  if (!target) return ''
  try {
    const parsed = new URL(target)
    parsed.pathname = '/api/warmup'
    parsed.search = ''
    parsed.hash = ''
    return parsed.toString()
  } catch {
    return ''
  }
}

export async function readChatStreamResponse(
  response: Response,
  onDelta?: (partialText: string, providerLabel?: string) => void
): Promise<{ readonly reply: string; readonly providerLabel: string }> {
  const contentType = response.headers?.get?.('content-type') ?? ''
  if (contentType.includes('text/event-stream') && response.body?.getReader) {
    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''
    let accumulated = ''
    let providerLabel = 'Talap AI'
    let finalReply = ''

    const processFrame = (frame: string) => {
      let eventName = 'message'
      const dataLines: string[] = []
      for (const rawLine of frame.split(/\r?\n/)) {
        if (rawLine.startsWith('event:')) {
          eventName = rawLine.slice(6).trim()
        } else if (rawLine.startsWith('data:')) {
          dataLines.push(rawLine.slice(5).trim())
        }
      }
      if (!dataLines.length) return
      let parsed: Record<string, unknown>
      try {
        parsed = JSON.parse(dataLines.join('\n')) as Record<string, unknown>
      } catch {
        return
      }
      if (eventName === 'meta') {
        const label = [parsed.provider, parsed.model].filter(Boolean).join(' · ')
        if (label) providerLabel = label
      } else if (eventName === 'delta' && typeof parsed.delta === 'string') {
        accumulated += parsed.delta
        onDelta?.(accumulated, providerLabel)
      } else if (eventName === 'done') {
        const label = [parsed.provider, parsed.model].filter(Boolean).join(' · ')
        if (label) providerLabel = label
        if (typeof parsed.reply === 'string' && parsed.reply.trim()) {
          finalReply = parsed.reply.trim()
        }
      } else if (eventName === 'error') {
        throw new Error(typeof parsed.error === 'string' ? parsed.error : 'AI stream error')
      }
    }

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const frames = buffer.split(/\r?\n\r?\n/)
      buffer = frames.pop() ?? ''
      for (const frame of frames) {
        if (frame.trim()) processFrame(frame)
      }
    }
    buffer += decoder.decode()
    if (buffer.trim()) processFrame(buffer)

    return {
      reply: (finalReply || accumulated).trim(),
      providerLabel
    }
  }

  const data = (await response.json()) as {
    readonly reply?: string
    readonly provider?: string
    readonly model?: string
  }
  const reply = typeof data?.reply === 'string' ? data.reply.trim() : ''
  const providerLabel = [data?.provider, data?.model].filter(Boolean).join(' · ') || 'Talap AI'
  return { reply, providerLabel }
}

export async function checkStudentTutorHealth(
  endpoint?: string
): Promise<{ readonly available: boolean; readonly providerLabel?: string }> {
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'
  const healthUrl = resolveHealthEndpoint(endpoint)
  if (isFileProtocol || !healthUrl) {
    return { available: false }
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 2500)
  try {
    const response = await fetch(healthUrl, { method: 'GET', signal: controller.signal })
    if (!response.ok) return { available: false }
    const data = (await response.json()) as {
      readonly ok?: boolean
      readonly chatSupported?: boolean
      readonly provider?: string
      readonly model?: string
    }
    if (!data?.ok || data.chatSupported === false) {
      return { available: false }
    }
    const providerLabel = [data.provider, data.model].filter(Boolean).join(' · ') || 'Talap AI'
    return { available: true, providerLabel }
  } catch {
    return { available: false }
  } finally {
    clearTimeout(timeoutId)
  }
}

export interface StudentStandTaskItem {
  readonly conceptId: string
  readonly label: string
  readonly moduleId?: string
  readonly moduleTitle?: string
  readonly isDefense: boolean
  readonly task: Student
}

export interface StudyCalendarEvent {
  readonly id: string
  readonly date: string // YYYY-MM-DD (local date)
  readonly time?: string
  readonly title: string
  readonly kind: 'plan' | 'stand' | 'custom'
  readonly stepId?: string
  readonly conceptId?: string
  readonly moduleId?: string
  readonly moduleTitle?: string
  readonly customDone?: boolean
}

export interface TutorMessage {
  readonly id: string
  readonly role: 'user' | 'assistant'
  readonly text: string
  readonly timestamp: string
  readonly mode?: 'ai' | 'local'
  readonly providerLabel?: string
  readonly relatedConceptId?: string
}

export function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(base: Date, days: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  next.setDate(next.getDate() + days)
  return next
}

/**
 * Extracts strictly student-facing stand tasks (never reads teacher answer keys).
 */
export function getStudentStandTasks(
  snapshot: TalapSnapshot,
  locale: UiLocale
): StudentStandTaskItem[] {
  const pack = snapshot.analysis?.pack
  if (!pack) return []
  const rec = pack.recommendation
  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const labelById = new Map(
    demandRows.map((row) => [
      row.concept.conceptId,
      locale === 'kk' ? row.concept.labelKk : row.concept.canonicalLabel
    ])
  )
  const seen = new Set<string>()
  const items: StudentStandTaskItem[] = []

  const candidates = [
    { card: rec.card, isDefense: false },
    { card: rec.defense.card, isDefense: true },
    { card: rec.manual?.card, isDefense: false }
  ]

  for (const { card, isDefense } of candidates) {
    if (!card?.student || seen.has(card.conceptId)) continue
    seen.add(card.conceptId)
    const mod = card.place.moduleId
      ? snapshot.modules.find((m) => m.id === card.place.moduleId)
      : undefined
    // Copy only public Student fields explicitly so teacher keys can never slip through
    const safeTask: Student = {
      goal: card.student.goal,
      initial: card.student.initial,
      equipment: [...card.student.equipment],
      steps: [...card.student.steps],
      deliverable: card.student.deliverable,
      criterion: card.student.criterion,
      pass: card.student.pass
    }
    items.push({
      conceptId: card.conceptId,
      label: labelById.get(card.conceptId) ?? card.label,
      moduleId: mod?.id ?? card.place.moduleId,
      moduleTitle: mod?.title,
      isDefense,
      task: safeTask
    })
  }

  return items
}

/**
 * Builds a clean baseline learning plan when the student opens Learning before uploading a resume.
 */
export function buildDefaultStudentPlan(
  snapshot: TalapSnapshot,
  locale: UiLocale,
  targetGoal: StudentTargetGoal = 'practice'
): ResumePlanResult {
  return buildOfflineResumePlan(snapshot, '', locale, targetGoal, false)
}

/**
 * Generates an initial spaced study schedule on the calendar from the active learning plan.
 */
export function buildInitialStudySchedule(
  plan: ResumePlanResult,
  standTasks: readonly StudentStandTaskItem[],
  locale: UiLocale,
  baseDate: Date = new Date()
): StudyCalendarEvent[] {
  const events: StudyCalendarEvent[] = []
  const offsets = [0, 2, 4, 7, 9]
  const defaultTimes = ['15:00', '16:30', '15:00', '17:00', '16:00']

  plan.steps.forEach((step, idx) => {
    const dayOffset = offsets[idx] ?? idx * 2
    events.push({
      id: `cal-plan-${step.id}`,
      date: toLocalIsoDate(addDays(baseDate, dayOffset)),
      time: defaultTimes[idx] ?? '16:00',
      title: step.title,
      kind: 'plan',
      stepId: step.id,
      conceptId: step.conceptId,
      moduleId: step.moduleId,
      moduleTitle: step.moduleTitle
    })
  })

  const primaryStand = standTasks[0]
  if (primaryStand) {
    const standOffset = Math.max(3, plan.steps.length * 2 + 1)
    events.push({
      id: `cal-stand-${primaryStand.conceptId}`,
      date: toLocalIsoDate(addDays(baseDate, standOffset)),
      time: '14:00',
      title:
        locale === 'kk'
          ? `Стенд практикумы: ${primaryStand.label}`
          : `Практикум на стенде: ${primaryStand.label}`,
      kind: 'stand',
      conceptId: primaryStand.conceptId,
      moduleId: primaryStand.moduleId,
      moduleTitle: primaryStand.moduleTitle
    })
  }

  return events
}

function normalize(value: string): string {
  return value.toLowerCase().replaceAll('ё', 'е').trim()
}

export function buildLocalTutorReply({
  question,
  snapshot,
  plan,
  doneIds,
  locale,
  contextModuleId
}: {
  readonly question: string
  readonly snapshot: TalapSnapshot
  readonly plan: ResumePlanResult
  readonly doneIds: readonly string[]
  readonly locale: UiLocale
  readonly contextModuleId: string | null
}): { text: string; relatedConceptId?: string } {
  const q = normalize(question)
  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const demandById = new Map(demandRows.map((row) => [row.concept.conceptId, row]))
  const standTasks = getStudentStandTasks(snapshot, locale)
  const doneSet = new Set(doneIds)
  const remainingSteps = plan.steps.filter((s) => !doneSet.has(s.id))
  const nextStep = remainingSteps[0] ?? plan.steps[0]
  const activeModule = contextModuleId
    ? snapshot.modules.find((m) => m.id === contextModuleId)
    : nextStep?.moduleId
      ? snapshot.modules.find((m) => m.id === nextStep.moduleId)
      : snapshot.modules[0]

  // 1. Check if question mentions a specific plan step or market skill
  const matchedStep = plan.steps.find((step) => {
    const row = demandById.get(step.conceptId)
    const names = [step.title, row?.concept.canonicalLabel ?? '', row?.concept.labelKk ?? '']
      .map(normalize)
      .filter((s) => s.length >= 4)
    return names.some((n) => q.includes(n) || n.split(/\s+/).filter((w) => w.length >= 5).some((w) => q.includes(w)))
  })

  // 2. Weekly schedule / calendar intent
  if (/(расписан|недел|календар|график|кесте|апта|план на)/.test(q)) {
    const list = remainingSteps.length > 0 ? remainingSteps : plan.steps
    const daysRu = ['День 1 (сегодня)', 'День 3', 'День 5', 'День 7']
    const daysKk = ['1-күн (бүгін)', '3-күн', '5-күн', '7-күн']
    const lines = list.slice(0, 4).map((step, i) => {
      const dayLabel = locale === 'kk' ? (daysKk[i] ?? `${i * 2 + 1}-күн`) : (daysRu[i] ?? `День ${i * 2 + 1}`)
      const mod = step.moduleTitle ? ` (${step.moduleTitle})` : ''
      return `• ${dayLabel}: ${step.title}${mod} — 45–60 мин.${step.actionHint ? ` ${step.actionHint}` : ''}`
    })
    const header =
      locale === 'kk'
        ? `Жоспарыңыздағы ${list.length} басым қадам бойынша апталық оқу кестесі:`
        : `Вот ориентировочное расписание на неделю по ${list.length} приоритетным шагам вашего плана:`
    const footer =
      locale === 'kk'
        ? 'Кеңес: күнтізбеде кез келген күнді таңдап, осы қадамдарды өзіңізге ыңғайлы уақытқа ауыстыра аласыз.'
        : 'Совет: вы можете отметить выполнение шагов прямо в календаре обучения или перенести занятие на удобный день.'
    return {
      text: [header, '', ...lines, '', footer].join('\n'),
      relatedConceptId: list[0]?.conceptId
    }
  }

  // 3. Quiz / self-check intent
  if (/(тест|провер|квиз|вопрос|экзамен|сұрақ|тексер|білім)/.test(q)) {
    const mod = activeModule ?? snapshot.modules[0]
    const outcomes = mod?.outcomes.slice(0, 3) ?? []
    const header =
      locale === 'kk'
        ? `«${mod?.title ?? 'Оқу модулі'}» модулі бойынша өзін-өзі тексеру сұрақтары:`
        : `Мини-проверка знаний по модулю «${mod?.title ?? 'Учебный модуль'}»:`
    const questions = outcomes.map((o, idx) =>
      locale === 'kk'
        ? `${idx + 1}. «${o.text}» нәтижесі бойынша қандай негізгі әрекет (${o.action}) орындалады және тексеру критерийі қандай?`
        : `${idx + 1}. Как вы выполните действие «${o.action}» применительно к «${o.object}» и по какому критерию проверите результат?`
    )
    const fallbackQ =
      questions.length > 0
        ? questions
        : [
            locale === 'kk'
              ? '1. Өлшеу аспабының қателігін тексеру ретін атаңыз.'
              : '1. Назовите порядок проверки показаний измерительного прибора в рабочих условиях.',
            locale === 'kk'
              ? '2. Стендте жұмыс бастамас бұрын қандай қауіпсіздік және бастапқы күй тексеріледі?'
              : '2. Что нужно проверить до начала настройки оборудования на учебном стенде?'
          ]
    const outro =
      locale === 'kk'
        ? 'Жауабыңызды осында жазыңыз — мен оны модуль критерийлерімен салыстырып, толықтыруға көмектесемін.'
        : 'Напишите ваш ответ здесь — я сверю его с критериями модуля и подскажу, что усилить перед практикой.'
    return {
      text: [header, '', ...fallbackQ, '', outro].join('\n'),
      relatedConceptId: nextStep?.conceptId
    }
  }

  // 4. Stand task / practice preparation intent
  if (/(стенд|практик|лаб|защит|задани|оборуд|плк|plc|тәжіриб|жабдық)/.test(q)) {
    const targetStand =
      (q.includes('плк') || q.includes('plc') || q.includes('защит') || q.includes('қорғау')
        ? standTasks.find((s) => s.isDefense)
        : undefined) ??
      (contextModuleId ? standTasks.find((s) => s.moduleId === contextModuleId) : undefined) ??
      standTasks[0]

    if (targetStand) {
      const equip = targetStand.task.equipment.slice(0, 4).join(', ')
      const stepsPreview = targetStand.task.steps
        .slice(0, 4)
        .map((s, i) => `${i + 1}. ${s}`)
      return {
        text:
          locale === 'kk'
            ? [
                `Стендтегі практикумға дайындық: «${targetStand.label}»`,
                `Мақсат: ${targetStand.task.goal}`,
                `Жабдықтар: ${equip}`,
                '',
                'Негізгі орындау қадамдары:',
                ...stepsPreview,
                '',
                `Күтілетін нәтиже: ${targetStand.task.deliverable}`,
                `Сынақ критерийі: ${targetStand.task.pass}`
              ].join('\n')
            : [
                `Подготовка к заданию на учебном стенде: «${targetStand.label}»`,
                `Цель: ${targetStand.task.goal}`,
                `Оборудование: ${equip}`,
                '',
                'Порядок действий на стенде:',
                ...stepsPreview,
                '',
                `Что сдать в итоге: ${targetStand.task.deliverable}`,
                `Условие зачёта: ${targetStand.task.pass}`
              ].join('\n'),
        relatedConceptId: targetStand.conceptId
      }
    }
  }

  // 5. Specific skill / main gap explanation
  const focusStep = matchedStep ?? nextStep
  if (focusStep) {
    const row = demandById.get(focusStep.conceptId)
    const sampleQuote = row?.acceptedVacancyEvidence[0]?.quote
    const targetMod = focusStep.moduleId
      ? snapshot.modules.find((m) => m.id === focusStep.moduleId)
      : activeModule
    const outcomeLine = targetMod?.outcomes[0]?.text

    if (locale === 'kk') {
      return {
        text: [
          `Қазіргі басым бағыт: «${focusStep.title}»`,
          focusStep.rationale,
          row
            ? `Нарық дерегі: ${row.directCount} тікелей жұмыс беруші · ${row.uniqueVacancies.length} бірегей вакансия.`
            : '',
          sampleQuote ? `Вакансиядан мысал: «${sampleQuote}»` : '',
          targetMod ? `Байланысты модуль: ${targetMod.title}` : '',
          outcomeLine ? `Модуль нәтижесі: ${outcomeLine}` : '',
          focusStep.actionHint ? `Келесі әрекет: ${focusStep.actionHint}` : ''
        ]
          .filter(Boolean)
          .join('\n'),
        relatedConceptId: focusStep.conceptId
      }
    }

    return {
      text: [
        `Фокусный шаг для изучения: «${focusStep.title}»`,
        focusStep.rationale,
        row
          ? `Подтверждение рынка: ${row.directCount} прям. нанимателей · ${row.uniqueVacancies.length} уник. вакансий.`
          : '',
        sampleQuote ? `Пример формулировки из вакансии: «${sampleQuote}»` : '',
        targetMod ? `Связанный модуль: ${targetMod.title}` : '',
        outcomeLine ? `Опорный результат модуля: ${outcomeLine}` : '',
        focusStep.actionHint ? `Что сделать сейчас: ${focusStep.actionHint}` : ''
      ]
        .filter(Boolean)
        .join('\n'),
      relatedConceptId: focusStep.conceptId
    }
  }

  return {
    text:
      locale === 'kk'
        ? `Сізде ${plan.steps.length} қадамның ${doneIds.length}-і орындалды. Нақты дағды, модуль немесе стенд тапсырмасы туралы сұрақ қойыңыз.`
        : `У вас выполнено ${doneIds.length} из ${plan.steps.length} шагов плана. Спросите про конкретный навык, учебный модуль, расписание или подготовку к стенду.`
  }
}

function buildStudentChatContext({
  snapshot,
  plan,
  doneIds,
  locale,
  contextModuleId
}: {
  readonly snapshot: TalapSnapshot
  readonly plan: ResumePlanResult
  readonly doneIds: readonly string[]
  readonly locale: UiLocale
  readonly contextModuleId: string | null
}) {
  const standTasks = getStudentStandTasks(snapshot, locale)
  const selectedMod = contextModuleId
    ? snapshot.modules.find((m) => m.id === contextModuleId)
    : undefined
  return {
    specialty: `${snapshot.profile.specialtyCode} ${snapshot.profile.specialtyName[locale]}`,
    targetGoal: plan.targetGoal,
    completedSteps: doneIds.length,
    totalSteps: plan.steps.length,
    activeModule: selectedMod
      ? {
          id: selectedMod.id,
          title: selectedMod.title,
          outcomes: selectedMod.outcomes.map((o) => o.text)
        }
      : null,
    steps: plan.steps.map((s) => ({
      title: s.title,
      moduleTitle: s.moduleTitle,
      done: doneIds.includes(s.id),
      rationale: s.rationale,
      actionHint: s.actionHint
    })),
    standTasks: standTasks.map((s) => ({
      label: s.label,
      goal: s.task.goal,
      equipment: s.task.equipment,
      steps: s.task.steps,
      deliverable: s.task.deliverable
    }))
  }
}

export async function warmupStudentTutorAi({
  snapshot,
  plan,
  doneIds,
  locale,
  contextModuleId,
  endpoint
}: {
  readonly snapshot: TalapSnapshot
  readonly plan: ResumePlanResult
  readonly doneIds: readonly string[]
  readonly locale: UiLocale
  readonly contextModuleId: string | null
  readonly endpoint?: string
}): Promise<void> {
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'
  const warmupUrl = resolveWarmupEndpoint(endpoint)
  if (isFileProtocol || !warmupUrl) return
  try {
    await fetch(warmupUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'chat',
        locale,
        context: buildStudentChatContext({ snapshot, plan, doneIds, locale, contextModuleId })
      })
    })
  } catch {
    // Best-effort KV-cache warmup
  }
}

export async function askStudentTutor({
  question,
  history,
  snapshot,
  plan,
  doneIds,
  locale,
  contextModuleId,
  endpoint,
  onDelta
}: {
  readonly question: string
  readonly history: readonly TutorMessage[]
  readonly snapshot: TalapSnapshot
  readonly plan: ResumePlanResult
  readonly doneIds: readonly string[]
  readonly locale: UiLocale
  readonly contextModuleId: string | null
  readonly endpoint?: string
  readonly onDelta?: (partialText: string, providerLabel?: string) => void
}): Promise<{
  readonly text: string
  readonly mode: 'ai' | 'local'
  readonly providerLabel?: string
  readonly relatedConceptId?: string
}> {
  const local = buildLocalTutorReply({
    question,
    snapshot,
    plan,
    doneIds,
    locale,
    contextModuleId
  })

  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'
  const targetUrl = endpoint?.trim() ?? ''
  if (isFileProtocol || !targetUrl) {
    return { ...local, mode: 'local' }
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 170000)

  try {
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(onDelta ? { Accept: 'text/event-stream, application/json' } : {})
      },
      signal: controller.signal,
      body: JSON.stringify({
        locale,
        stream: Boolean(onDelta),
        message: question.slice(0, 1500),
        history: history.slice(-8).map((m) => ({ role: m.role, text: m.text.slice(0, 800) })),
        context: buildStudentChatContext({ snapshot, plan, doneIds, locale, contextModuleId })
      })
    })
    if (!response.ok) {
      return { ...local, mode: 'local' }
    }
    const { reply, providerLabel } = await readChatStreamResponse(response, onDelta)
    if (reply) {
      return {
        text: reply,
        mode: 'ai',
        providerLabel,
        relatedConceptId: local.relatedConceptId
      }
    }
    return { ...local, mode: 'local' }
  } catch {
    return { ...local, mode: 'local' }
  } finally {
    clearTimeout(timeoutId)
  }
}
