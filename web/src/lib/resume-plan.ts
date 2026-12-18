import type { TranslationDictionary } from '../i18n/ru'
import type { ComputedSkillDemand, TalapSnapshot, UiLocale } from '../types/talap'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from './demand'

export type StudentTargetGoal = 'practice' | 'internship'

export interface MatchedResumeSkill {
  readonly conceptId: string
  readonly label: string
  readonly rank: number | null
  readonly directCount: number
  readonly vacancyCount: number
  readonly matchedSnippet: string
}

export interface GapResumeSkill {
  readonly conceptId: string
  readonly label: string
  readonly rank: number | null
  readonly directCount: number
  readonly vacancyCount: number
  readonly moduleId?: string
  readonly moduleTitle?: string
  readonly hasStandTask: boolean
}

export interface ResumePlanStep {
  readonly id: string
  readonly title: string
  readonly rationale: string
  readonly actionHint: string
  readonly conceptId: string
  readonly moduleId?: string
  readonly moduleTitle?: string
  readonly hasStandTask: boolean
}

export interface ResumePlanResult {
  readonly mode: 'ai' | 'offline'
  readonly providerLabel?: string
  readonly fallbackFromAi: boolean
  readonly targetGoal: StudentTargetGoal
  readonly totalMarketSkills: number
  readonly summary: string
  readonly matched: readonly MatchedResumeSkill[]
  readonly gaps: readonly GapResumeSkill[]
  readonly steps: readonly ResumePlanStep[]
}

export const DEFAULT_AI_ENDPOINT = 'http://127.0.0.1:8787/api/resume-plan'
const MAX_RESUME_BYTES = 2 * 1024 * 1024

export const SAMPLE_STUDENT_RESUME: Record<UiLocale, string> = {
  ru: [
    'Студент 3 курса, Атырауский политехнический колледж',
    'Специальность: 07140100 — Автоматизация и управление технологическими процессами (Техник-электромеханик)',
    'Цель: прохождение производственной практики и стажировки по направлению КИПиА',
    '',
    'Учебные и практические навыки:',
    '- Выполнение монтажа схем соединений на лабораторных стендах',
    '- Расчёт абсолютной погрешности и расчёт относительной погрешности измерительных приборов',
    '- Базовая проверка средств автоматики и чтение принципиальных электрических схем',
    '- Работа с мультиметром, манометрами и датчиками давления на учебных занятиях',
    '- Уверенный пользователь ПК (Excel, оформление лабораторных отчётов)'
  ].join('\n'),
  kk: [
    '3-курс студенті, Атырау политехникалық колледжі',
    'Мамандығы: 07140100 — Технологиялық процестерді автоматтандыру және басқару (Техник-электромеханик)',
    'Мақсаты: КИПиА бағыты бойынша өндірістік практика мен тағылымдамадан өту',
    '',
    'Оқу және практикалық дағдылар:',
    '- Зертханалық стендтерде қосу схемаларын монтаждау (монтаж схем соединений)',
    '- Өлшеу аспаптарының абсолютті және салыстырмалы қателігін есептеу',
    '- Автоматика құралдарын базалық тексеру және электр схемаларын оқу',
    '- Оқу сабақтарында мультиметр, манометр және қысым датчиктерімен жұмыс істеу',
    '- ДК еркін қолданушысы (Excel, зертханалық есептерді рәсімдеу)'
  ].join('\n')
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function stemWord(word: string): string {
  if (word.length <= 4) return word
  return word.slice(0, Math.max(4, word.length - 2))
}

const STOP_WORDS = new Set([
  'и',
  'в',
  'на',
  'по',
  'с',
  'для',
  'из',
  'к',
  'от',
  'до',
  'или',
  'the',
  'and',
  'for',
  'of',
  'to',
  'with',
  'және',
  'мен',
  'бен',
  'пен',
  'бойынша'
])

function tokenize(value: string): string[] {
  return normalizeText(value)
    .split(' ')
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token))
}

function findResumeSnippet(rawText: string, needle: string): string {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const normNeedle = normalizeText(needle)
  for (const line of lines) {
    if (normalizeText(line).includes(normNeedle)) {
      return line.length > 110 ? `${line.slice(0, 107)}…` : line
    }
  }
  return needle
}

function matchSkillInResume(
  rawText: string,
  normResume: string,
  resumeStems: Set<string>,
  row: ComputedSkillDemand
): string | null {
  const candidates = [
    row.concept.canonicalLabel,
    row.concept.labelKk,
    row.concept.summary.ru,
    row.concept.summary.kk,
    ...row.acceptedVacancyEvidence
      .map((ev) => [ev.action, ev.object].filter(Boolean).join(' '))
      .filter((phrase) => phrase.length >= 6)
  ]

  // 1. Direct normalized phrase inclusion
  for (const phrase of candidates) {
    const norm = normalizeText(phrase)
    if (norm.length >= 5 && normResume.includes(norm)) {
      return findResumeSnippet(rawText, phrase)
    }
  }

  // 2. Multi-token stem overlap (requires >= 2 distinct meaningful stems for phrases with 2+ words)
  for (const phrase of candidates) {
    const tokens = tokenize(phrase)
    if (tokens.length < 2) continue
    const stems = tokens.map(stemWord)
    const hitCount = stems.filter((stem) => resumeStems.has(stem)).length
    if (hitCount === stems.length || (stems.length >= 3 && hitCount >= stems.length - 1 && hitCount >= 2)) {
      const matchedLine = rawText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => {
          const lineStems = new Set(tokenize(line).map(stemWord))
          return stems.filter((s) => lineStems.has(s)).length >= 2
        })
      return matchedLine
        ? matchedLine.length > 110
          ? `${matchedLine.slice(0, 107)}…`
          : matchedLine
        : phrase
    }
  }

  return null
}

function resolveSkillModule(
  snapshot: TalapSnapshot,
  conceptId: string
): { moduleId?: string; moduleTitle?: string; hasStandTask: boolean } {
  const pack = snapshot.analysis?.pack
  if (!pack) return { hasStandTask: false }

  const rec = pack.recommendation
  const hasStandTask = Boolean(
    (rec.card?.conceptId === conceptId && rec.card.student) ||
      (rec.defense.card?.conceptId === conceptId && rec.defense.card.student) ||
      (rec.manual?.card?.conceptId === conceptId && rec.manual.card.student)
  )

  const recModuleId =
    rec.card?.conceptId === conceptId
      ? rec.card.place.moduleId
      : rec.defense.card?.conceptId === conceptId
        ? rec.defense.card.place.moduleId
        : rec.manual?.card?.conceptId === conceptId
          ? rec.manual.card.place.moduleId
          : undefined

  if (recModuleId) {
    const mod = snapshot.modules.find((m) => m.id === recModuleId)
    return { moduleId: recModuleId, moduleTitle: mod?.title, hasStandTask }
  }

  const byMod = pack.curriculum.byModule.find(
    (row) => row.conceptId === conceptId && row.status !== 'covered'
  ) ?? pack.curriculum.byModule.find((row) => row.conceptId === conceptId)
  if (byMod) {
    const mod = snapshot.modules.find((m) => m.id === byMod.moduleId)
    return { moduleId: byMod.moduleId, moduleTitle: mod?.title, hasStandTask }
  }

  return { hasStandTask }
}

function decodePdfTextRuns(bytes: Uint8Array): string {
  const latin = new TextDecoder('latin1').decode(bytes)
  const parts: string[] = []
  const literalRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g
  let match: RegExpExecArray | null
  while ((match = literalRegex.exec(latin)) !== null) {
    const decoded = (match[1] ?? '')
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, ' ')
      .replace(/\\t/g, ' ')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\')
    if (decoded.trim()) parts.push(decoded)
  }

  const arrayRegex = /\[([^\]]+)\]\s*TJ/g
  while ((match = arrayRegex.exec(latin)) !== null) {
    const inner = match[1] ?? ''
    const segs = inner.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g)
    if (segs) {
      const joined = segs
        .map((s) =>
          s
            .slice(1, -1)
            .replace(/\\\(/g, '(')
            .replace(/\\\)/g, ')')
            .replace(/\\\\/g, '\\')
        )
        .join('')
      if (joined.trim()) parts.push(joined)
    }
  }

  if (parts.length > 0) {
    return parts.join('\n').trim()
  }

  // Fallback for uncompressed UTF-8 text streams
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  const readableLines = utf8
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length >= 6 &&
        /^[\p{L}\p{N}\s.,:;()\-–—/+%№«»"']+$/u.test(line) &&
        !/^(obj|endobj|stream|endstream|xref|trailer|startxref)$/i.test(line)
    )
  return readableLines.join('\n').trim()
}

export async function extractResumeText(file: File): Promise<string> {
  if (file.size > MAX_RESUME_BYTES) {
    throw new Error('FILE_TOO_LARGE')
  }
  const lowerName = file.name.toLowerCase()
  const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf'
  if (isPdf) {
    const buffer =
      typeof file.arrayBuffer === 'function'
        ? await file.arrayBuffer()
        : new TextEncoder().encode(await file.text()).buffer
    const extracted = decodePdfTextRuns(new Uint8Array(buffer))
    if (extracted.replace(/\s+/g, '').length < 20) {
      throw new Error('PDF_UNREADABLE')
    }
    return extracted
  }
  const text = (await file.text()).trim()
  if (!text) throw new Error('EMPTY_RESUME')
  return text
}

function skillLabelFor(row: ComputedSkillDemand, locale: UiLocale): string {
  return locale === 'kk' ? row.concept.labelKk : row.concept.canonicalLabel
}

export function buildOfflineResumePlan(
  snapshot: TalapSnapshot,
  resumeText: string,
  locale: UiLocale,
  targetGoal: StudentTargetGoal,
  fallbackFromAi = false
): ResumePlanResult {
  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const normResume = normalizeText(resumeText)
  const resumeStems = new Set(tokenize(resumeText).map(stemWord))

  const matched: MatchedResumeSkill[] = []
  const gaps: GapResumeSkill[] = []

  for (const row of demandRows) {
    const label = skillLabelFor(row, locale)
    const snippet = matchSkillInResume(resumeText, normResume, resumeStems, row)
    if (snippet) {
      matched.push({
        conceptId: row.concept.conceptId,
        label,
        rank: row.rank,
        directCount: row.directCount,
        vacancyCount: row.uniqueVacancies.length,
        matchedSnippet: snippet
      })
    } else {
      const mod = resolveSkillModule(snapshot, row.concept.conceptId)
      gaps.push({
        conceptId: row.concept.conceptId,
        label,
        rank: row.rank,
        directCount: row.directCount,
        vacancyCount: row.uniqueVacancies.length,
        moduleId: mod.moduleId,
        moduleTitle: mod.moduleTitle,
        hasStandTask: mod.hasStandTask
      })
    }
  }

  // Prioritize skills with direct employers, stand practice, and higher demand rank
  const prioritizedGaps = [...gaps].sort((a, b) => {
    const aScore = (a.hasStandTask ? 3 : 0) + a.directCount * 2 + a.vacancyCount
    const bScore = (b.hasStandTask ? 3 : 0) + b.directCount * 2 + b.vacancyCount
    if (bScore !== aScore) return bScore - aScore
    return (a.rank ?? 999) - (b.rank ?? 999)
  })

  const topStepsSource = prioritizedGaps.slice(0, 4)
  const steps: ResumePlanStep[] = topStepsSource.map((gap, index) => {
    const goalPhraseRu =
      targetGoal === 'practice'
        ? 'для выхода на производственную практику'
        : 'для отбора на стажировку и первую работу'
    const goalPhraseKk =
      targetGoal === 'practice'
        ? 'өндірістік практикаға шығу үшін'
        : 'тағылымдама мен алғашқы жұмысқа іріктеу үшін'

    return {
      id: `resume-step-${index + 1}-${gap.conceptId}`,
      title: locale === 'kk' ? `Меңгеру: ${gap.label}` : `Освоить навык: ${gap.label}`,
      rationale:
        locale === 'kk'
          ? `Жұмыс берушілер сұранысы (${gap.vacancyCount} бірегей вакансия, ${gap.directCount} тікелей жұмыс беруші) — ${goalPhraseKk} түйіндемеде әлі көрсетілмеген.`
          : `Востребовано у работодателей (${gap.vacancyCount} уник. вак., ${gap.directCount} прям. нанимат.), но пока отсутствует в вашем резюме ${goalPhraseRu}.`,
      actionHint: gap.hasStandTask
        ? locale === 'kk'
          ? `«${gap.moduleTitle ?? 'Оқу стенді'}» модулінде стенд тапсырмасын орындап, нәтижені түйіндемеге қосыңыз.`
          : `Отработайте практическое задание на учебном стенде по модулю «${gap.moduleTitle ?? 'профильный модуль'}» и добавьте конкретный результат в резюме.`
        : locale === 'kk'
          ? `Вакансия дәйексөздерін қарап, «${gap.moduleTitle ?? 'Бағдарлама'}» модуліндегі зертханалық тәжірибемен бекітіңіз.`
          : `Изучите требования из вакансий и закрепите навык на лабораторной практике в модуле «${gap.moduleTitle ?? 'учебной программы'}».`,
      conceptId: gap.conceptId,
      moduleId: gap.moduleId,
      moduleTitle: gap.moduleTitle,
      hasStandTask: gap.hasStandTask
    }
  })

  const focusModules = Array.from(
    new Set(topStepsSource.map((g) => g.moduleTitle).filter((m): m is string => Boolean(m)))
  )
  const goalTitle =
    locale === 'kk'
      ? targetGoal === 'practice'
        ? 'өндірістік практикаға'
        : 'тағылымдама мен алғашқы жұмысқа'
      : targetGoal === 'practice'
        ? 'производственной практике'
        : 'стажировке и первой работе'

  const summary =
    locale === 'kk'
      ? `Түйіндемеңізде нарықтағы ${demandRows.length} дағдының ${matched.length}-і расталды. ${goalTitle} дайындалу үшін алдымен ${topStepsSource.length} негізгі олқылықты жабу ұсынылады${focusModules.length ? ` (басым модульдер: ${focusModules.join(', ')})` : ''}.`
      : `В вашем резюме подтверждено ${matched.length} из ${demandRows.length} востребованных навыков рынка. Для подготовки к ${goalTitle} рекомендуем закрыть ${topStepsSource.length} приоритетных пробела${focusModules.length ? ` (ключевые модули: ${focusModules.join(', ')})` : ''}.`

  return {
    mode: 'offline',
    fallbackFromAi,
    targetGoal,
    totalMarketSkills: demandRows.length,
    summary,
    matched,
    gaps: prioritizedGaps,
    steps
  }
}

interface RemoteAiPayload {
  readonly provider?: string
  readonly model?: string
  readonly summary?: string
  readonly matchedConceptIds?: readonly string[]
  readonly steps?: readonly {
    readonly title?: string
    readonly rationale?: string
    readonly actionHint?: string
    readonly conceptId?: string
    readonly moduleId?: string
  }[]
}

export async function generateResumePlan(
  snapshot: TalapSnapshot,
  resumeText: string,
  locale: UiLocale,
  targetGoal: StudentTargetGoal,
  options?: {
    readonly endpoint?: string
    readonly signal?: AbortSignal
  }
): Promise<ResumePlanResult> {
  const offline = buildOfflineResumePlan(snapshot, resumeText, locale, targetGoal, false)
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'
  const endpoint = options?.endpoint?.trim() ?? ''

  if (isFileProtocol || !endpoint) {
    return offline
  }

  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const demandById = new Map(demandRows.map((row) => [row.concept.conceptId, row]))

  const requestBody = {
    resumeText: resumeText.slice(0, 12000),
    locale,
    targetGoal,
    specialty: {
      code: snapshot.profile.specialtyCode,
      name: snapshot.profile.specialtyName[locale]
    },
    modules: snapshot.modules.map((m) => ({ id: m.id, title: m.title })),
    skills: demandRows.map((row) => {
      const mod = resolveSkillModule(snapshot, row.concept.conceptId)
      return {
        conceptId: row.concept.conceptId,
        label: skillLabelFor(row, locale),
        rank: row.rank,
        directCount: row.directCount,
        vacancyCount: row.uniqueVacancies.length,
        moduleId: mod.moduleId,
        hasStandTask: mod.hasStandTask
      }
    })
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 170000)
  const onExternalAbort = () => controller.abort()
  options?.signal?.addEventListener('abort', onExternalAbort, { once: true })

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal: controller.signal
    })
    if (!response.ok) {
      return { ...offline, fallbackFromAi: true }
    }
    const remote = (await response.json()) as RemoteAiPayload
    if (!remote || typeof remote !== 'object') {
      return { ...offline, fallbackFromAi: true }
    }

    // Ground AI-matched conceptIds strictly against real snapshot demandRows
    const aiMatchedSet = new Set(
      (remote.matchedConceptIds ?? []).filter((id) => typeof id === 'string' && demandById.has(id))
    )
    const offlineMatchedById = new Map(offline.matched.map((m) => [m.conceptId, m]))
    const mergedMatched: MatchedResumeSkill[] = []
    for (const row of demandRows) {
      const id = row.concept.conceptId
      const existing = offlineMatchedById.get(id)
      if (existing) {
        mergedMatched.push(existing)
      } else if (aiMatchedSet.has(id)) {
        mergedMatched.push({
          conceptId: id,
          label: skillLabelFor(row, locale),
          rank: row.rank,
          directCount: row.directCount,
          vacancyCount: row.uniqueVacancies.length,
          matchedSnippet: locale === 'kk' ? 'ЖИ түйіндеме мәтінінен анықтады' : 'Определено ИИ по тексту резюме'
        })
      }
    }
    const matchedIds = new Set(mergedMatched.map((m) => m.conceptId))
    const mergedGaps = offline.gaps.filter((g) => !matchedIds.has(g.conceptId))

    const validAiSteps: ResumePlanStep[] = (remote.steps ?? [])
      .filter((s) => s && typeof s.conceptId === 'string' && demandById.has(s.conceptId))
      .slice(0, 5)
      .map((s, idx) => {
        const conceptId = s.conceptId!
        const row = demandById.get(conceptId)!
        const mod = resolveSkillModule(snapshot, conceptId)
        const chosenModule =
          s.moduleId && snapshot.modules.find((m) => m.id === s.moduleId)
            ? snapshot.modules.find((m) => m.id === s.moduleId)
            : mod.moduleId
              ? snapshot.modules.find((m) => m.id === mod.moduleId)
              : undefined
        return {
          id: `ai-step-${idx + 1}-${conceptId}`,
          title:
            typeof s.title === 'string' && s.title.trim()
              ? s.title.trim()
              : skillLabelFor(row, locale),
          rationale:
            typeof s.rationale === 'string' && s.rationale.trim() && !/^\d+\s*\/\s*\d+$/.test(s.rationale.trim())
              ? s.rationale.trim()
              : locale === 'kk'
                ? `${row.uniqueVacancies.length} бірегей вакансия · ${row.directCount} тікелей жұмыс беруші`
                : `${row.uniqueVacancies.length} уник. вак. · ${row.directCount} прям. нанимат.`,
          actionHint:
            typeof s.actionHint === 'string' && s.actionHint.trim()
              ? s.actionHint.trim()
              : '',
          conceptId,
          moduleId: chosenModule?.id ?? mod.moduleId,
          moduleTitle: chosenModule?.title ?? mod.moduleTitle,
          hasStandTask: mod.hasStandTask
        }
      })

    const providerLabel = [remote.provider, remote.model].filter(Boolean).join(' · ') || 'AI'
    return {
      mode: 'ai',
      providerLabel,
      fallbackFromAi: false,
      targetGoal,
      totalMarketSkills: demandRows.length,
      summary:
        typeof remote.summary === 'string' && remote.summary.trim()
          ? remote.summary.trim()
          : offline.summary,
      matched: mergedMatched,
      gaps: mergedGaps,
      steps: validAiSteps.length > 0 ? validAiSteps : offline.steps
    }
  } catch {
    return { ...offline, fallbackFromAi: true }
  } finally {
    clearTimeout(timeoutId)
    options?.signal?.removeEventListener('abort', onExternalAbort)
  }
}

export function exportResumePlanMarkdown(
  plan: ResumePlanResult,
  snapshot: TalapSnapshot,
  doneStepIds: readonly string[],
  locale: UiLocale,
  t: TranslationDictionary
): string {
  const goalLabel =
    plan.targetGoal === 'practice' ? t.resumePlan.targetPractice : t.resumePlan.targetInternship
  const lines = [
    `# ${t.resumePlan.title}`,
    `${snapshot.profile.specialtyCode} · ${snapshot.profile.specialtyName[locale]} · ${goalLabel}`,
    plan.summary,
    '',
    `## ${t.resumePlan.stepsTitle} (${doneStepIds.length}/${plan.steps.length})`,
    ...plan.steps.map((step, idx) => {
      const checked = doneStepIds.includes(step.id) ? 'x' : ' '
      const mod = step.moduleTitle ? ` (${step.moduleTitle})` : ''
      return `- [${checked}] ${idx + 1}. **${step.title}**${mod} — ${step.rationale}${step.actionHint ? ` ${step.actionHint}` : ''}`
    }),
    '',
    `## ${t.resumePlan.matchedTitle} (${plan.matched.length}/${plan.totalMarketSkills})`,
    ...(plan.matched.length > 0
      ? plan.matched.map((m) => `- ${m.label}`)
      : [`- ${t.resumePlan.noMatchedYet}`])
  ]
  return lines.join('\n')
}
