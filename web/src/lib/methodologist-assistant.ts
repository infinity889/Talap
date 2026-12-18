import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS, programSummary } from './demand'
import { defenseLabel, skippedReason } from './materials'
import { checkStudentTutorHealth, readChatStreamResponse, resolveWarmupEndpoint } from './student-tutor'
import type { SavedPlan } from './workflow'
import type { TranslationDictionary } from '../i18n/ru'
import type { Mode } from '../types/analysis'
import type { TalapSnapshot, UiLocale } from '../types/talap'

export const DEFAULT_METHODOLOGIST_CHAT_ENDPOINT = 'http://127.0.0.1:8787/api/methodologist-chat'

export interface MethodologistChatMessage {
  readonly id: string
  readonly role: 'user' | 'assistant'
  readonly text: string
  readonly timestamp: string
  readonly mode?: 'ai' | 'local'
  readonly providerLabel?: string
  readonly relatedConceptId?: string
  readonly relatedEditMode?: Mode
}

export interface MethodologistAssistantReply {
  readonly text: string
  readonly mode: 'ai' | 'local'
  readonly providerLabel?: string
  readonly relatedConceptId?: string
  readonly relatedEditMode?: Mode
}

export { checkStudentTutorHealth as checkMethodologistAiHealth }

function normalize(value: string): string {
  return value.toLowerCase().replaceAll('ё', 'е').trim()
}

function formatDateRu(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  return m ? `${m[3]}.${m[2]}.${m[1]}` : isoDate
}

/**
 * Deterministic, snapshot-grounded offline consultant for the college methodologist.
 * Strictly relies on verified TalapSnapshot data, never fabricates employer counts,
 * and never exposes teacher answer keys.
 */
export function buildLocalMethodologistReply({
  question,
  snapshot,
  locale,
  t,
  contextModuleId,
  plan
}: {
  readonly question: string
  readonly snapshot: TalapSnapshot
  readonly locale: UiLocale
  readonly t: TranslationDictionary
  readonly contextModuleId: string | null
  readonly plan?: SavedPlan
}): { text: string; relatedConceptId?: string; relatedEditMode?: Mode } {
  const q = normalize(question)
  const index = snapshot.analysis
  const pack = index?.pack
  if (!index || !pack) {
    return {
      text:
        locale === 'kk'
          ? 'Толық аналитикалық есеп жүктелмеген — тек бастапқы дереккөздер қолжетімді. Толық Talap жинағын жүктеп, қайта сұраңыз.'
          : 'Полный аналитический отчёт не загружен — доступен только реестр источников. Загрузите полный пакет Talap, чтобы получить разбор программы.'
    }
  }

  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const summary = programSummary(demandRows)
  const { recommendation, curriculum } = pack
  const priorityCard = recommendation.card
  const defenseCard = recommendation.defense.card
  const activeModId = contextModuleId ?? plan?.target ?? null
  const activeModule = activeModId
    ? snapshot.modules.find((m) => m.id === activeModId) ?? null
    : null

  const reviewRows = demandRows.filter((r) => r.coverageStatus === 'review')
  const gapRows = demandRows.filter((r) => r.coverageStatus === 'gap')
  const priorityRow = priorityCard
    ? demandRows.find((r) => r.concept.conceptId === priorityCard.conceptId)
    : undefined
  const skippedHigher = recommendation.selection.considered.filter(
    (item) => item.rank && priorityRow?.rank && item.rank < priorityRow.rank
  )

  // 1. Skipped rank #1 or 5 skills in "review" status
  if (
    /(пропущ|№\s*1|номер 1|проверк|спорн|очеред|отклон|тексер|даулы|өткіз)/.test(q)
  ) {
    const skippedLines = skippedHigher.map((x) => `• ${skippedReason(x, t)}`)
    const reviewList = reviewRows.slice(0, 5).map((r) => {
      const label = locale === 'kk' ? r.concept.labelKk : r.concept.canonicalLabel
      const rank = r.rank ? `№${r.rank} · ` : ''
      return `• ${rank}${label} (${r.uniqueVacancies.length} / ${r.directCount})`
    })

    if (locale === 'kk') {
      return {
        text: [
          `Қазір бағдарламада «Тексеруде» мәртебесінде ${reviewRows.length} дағды бар:`,
          ...skippedLines,
          '',
          'Әдіскер тексеруін қажет ететін дағдылар (вакансиялар / тікелей жұмыс берушілер):',
          ...reviewList,
          '',
          'Не тексеру керек: 1) вакансия дәйексөзіндегі нақты іс-әрекет модуль нәтижесімен сәйкес пе; 2) кәсіпорын тікелей жұмыс беруші ме, әлде агенттік пе; 3) қажет болса, әдістемелік комиссияда модульге бөлек толықтыру ретінде бекіту.'
        ]
          .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
          .join('\n'),
        relatedConceptId: skippedHigher[0]?.conceptId ?? reviewRows[0]?.concept.conceptId
      }
    }

    return {
      text: [
        `Сейчас на проверке методиста находятся ${reviewRows.length} навыков:`,
        ...skippedLines,
        '',
        'Список навыков в очереди проверки (уникальные вакансии / прямые наниматели):',
        ...reviewList,
        '',
        'Что проверить перед комиссией: 1) покрывает ли действующий результат обучения именно практическое действие из цитаты; 2) подтверждён ли спрос прямым работодателем (а не кадровым агентством); 3) стоит ли вынести навык как отдельное дополнение модуля.'
      ]
        .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
        .join('\n'),
      relatedConceptId: skippedHigher[0]?.conceptId ?? reviewRows[0]?.concept.conceptId
    }
  }

  // 2. PLC defense scenario & employer verification questions
  if (/(плк|plc|защит|қорғау|контроллер|нанимател|работодател|спросить у|кәсіпорын)/.test(q) &&
      !/(обоснован|комисс|служебн|негіздеме)/.test(q)) {
    const counts = defenseCard?.evidence.counts
    const modTitle = defenseCard?.place.moduleId
      ? index.modules.get(defenseCard.place.moduleId)?.title
      : undefined
    const statusText = defenseLabel(pack, t)

    if (locale === 'kk') {
      return {
        text: [
          `«${defenseCard?.label ?? t.integration.defense}» бойынша фактілер (${modTitle ?? 'M2'}):`,
          `• Бағдарлама бойынша мәртебесі: Олқылық. Бірегей вакансиялар: ${counts?.groups ?? 0}, расталған тікелей жұмыс берушілер: ${counts?.verifiedEmployers ?? 0} (белсендісі: ${counts?.activeEmployers ?? 0}).`,
          `• Шешім шегі: ${statusText}. Агенттіктер мен оқу пікірлері тікелей жұмыс берушілер санын көбейтпейді.`,
          '',
          'Өңір жұмыс берушілеріне қоятын 3 нақты сұрақ (жоба):',
          '1. Атырау өңіріндегі объектіде техник-электромеханик ПЛК диагностикасын өзі орындай ма, әлде тек ақауды тіркей ме?',
          '2. Қай контроллерлер мен сигнал түрлері (дискретті/аналогтық) бойынша ақау іздеу талап етіледі?',
          '3. Колледж түлегіне өндірістік практикада осы дағды міндетті ме?'
        ].join('\n'),
        relatedConceptId: recommendation.defense.conceptId,
        relatedEditMode: 'defense'
      }
    }

    return {
      text: [
        `Факты по сценарию защиты «${defenseCard?.label ?? t.integration.defense}» (${modTitle ?? 'M2'}):`,
        `• По программе: Пробел. Уникальных вакансий: ${counts?.groups ?? 0}, подтверждённых прямых нанимателей: ${counts?.verifiedEmployers ?? 0} (активных: ${counts?.activeEmployers ?? 0}).`,
        `• Почему не рыночный приоритет: ${statusText}. Кадровые агентства и учебные отзывы не увеличивают счётчик прямых работодателей.`,
        '',
        'Черновик 3 вопросов работодателям региона для подтверждения спроса:',
        '1. Выполняет ли техник-электромеханик на объекте поиск неисправностей ПЛК самостоятельно или передаёт задачу инженеру АСУ ТП?',
        '2. Какие типовые отказы входов/выходов и контроллеров критичны на старте стажировки?',
        '3. Готово ли предприятие подтвердить требование в заявке на практику, чтобы закрепить правку в модуле?'
      ].join('\n'),
      relatedConceptId: recommendation.defense.conceptId,
      relatedEditMode: 'defense'
    }
  }

  // 3. Justification / memo draft for curriculum committee
  if (/(обоснован|комисс|служебн|записк|аргумент|отчёт|отчет|негіздеме|комиссия|баяндама)/.test(q)) {
    if (!priorityCard) {
      return {
        text:
          locale === 'kk'
            ? 'Ағымдағы деректерде автоматты ұсынылған түзету жоқ — алдымен «Тексеруде» тізімін қарап шығыңыз.'
            : 'В текущем снимке нет автоматической рекомендации — сначала разберите навыки в очереди проверки.'
      }
    }
    const modTitle = priorityCard.place.moduleId
      ? index.modules.get(priorityCard.place.moduleId)?.title ?? priorityCard.place.moduleId
      : t.integration.choose
    const firstQuote = priorityCard.evidence.quotes[0]
    const vac = firstQuote ? snapshot.vacancies.find((v) => v.id === firstQuote.sourceId) : undefined
    const dateLabel = vac?.publishedOn ? formatDateRu(vac.publishedOn) : '—'

    if (locale === 'kk') {
      return {
        text: [
          'Әдістемелік комиссияға арналған қысқаша негіздеме (жоба — әдіскер тексеруі қажет):',
          `• Ұсыныс: «${modTitle}» модуліне «${priorityCard.label}» практикалық дағдысын қосу.`,
          priorityCard.addition?.outcome ? `• Оқу нәтижесі (жоба): ${priorityCard.addition.outcome}` : '',
          priorityCard.addition?.criterion ? `• Бағалау критерийі: ${priorityCard.addition.criterion}` : '',
          `• Дәлелдеме: ${priorityCard.evidence.counts.verifiedEmployers} тікелей жұмыс беруші (${vac?.employer ?? 'дереккөз'}, ${dateLabel}, белсендісі: ${priorityCard.evidence.counts.activeEmployers}).`,
          `• Міндетті ескерту: ${priorityCard.limitation ?? t.integration.noActive}. №1 дағды әдіскер тексеруінде болғандықтан, басымдық №2-ге берілді.`
        ]
          .filter(Boolean)
          .join('\n'),
        relatedConceptId: priorityCard.conceptId,
        relatedEditMode: 'automatic'
      }
    }

    return {
      text: [
        'Черновик обоснования для методкомиссии (требует проверки методиста):',
        `• Предложение: дополнить модуль «${modTitle}» практическим действием «${priorityCard.label}».`,
        priorityCard.addition?.outcome ? `• Новая формулировка: ${priorityCard.addition.outcome}` : '',
        priorityCard.addition?.criterion ? `• Критерий проверки: ${priorityCard.addition.criterion}` : '',
        `• Основание из снимка: ${priorityCard.evidence.counts.verifiedEmployers} прямой наниматель (${vac?.employer ?? 'источник'}, ${dateLabel}, активных: ${priorityCard.evidence.counts.activeEmployers}).`,
        `• Обязательная оговорка: ${priorityCard.limitation ?? t.integration.noActive}. Навык №1 пропущен автоматически, так как требует проверки методиста.`
      ]
        .filter(Boolean)
        .join('\n'),
      relatedConceptId: priorityCard.conceptId,
      relatedEditMode: 'automatic'
    }
  }

  // 4. Module-specific analysis or draft edit (including M3 read-only)
  const explicitModule =
    snapshot.modules.find((m, idx) => {
      const mCode = `m${idx + 1}`
      const mCodeRu = `м${idx + 1}`
      return (
        q.includes(mCode) ||
        q.includes(mCodeRu) ||
        normalize(m.title)
          .split(/\s+/)
          .filter((w) => w.length >= 5)
          .some((w) => q.includes(w))
      )
    }) ?? activeModule

  if (
    explicitModule &&
    /(модул|черновик|формулировк|правка|м1|м2|м3|m1|m2|m3|диспетчериз|измерен|жоба|түзету)/.test(q)
  ) {
    const modMatches = curriculum.byModule.filter(
      (row) => row.moduleId === explicitModule.id && index.skills.get(row.conceptId)?.market
    )
    const modCovered = modMatches.filter((r) => r.status === 'covered')
    const modReview = modMatches.filter((r) => r.status === 'review')
    const modGaps = modMatches.filter((r) => r.status === 'gap')
    const hasAuto = priorityCard?.place.moduleId === explicitModule.id
    const hasDefense = defenseCard?.place.moduleId === explicitModule.id
    const topReviewOrGap = modReview[0] ?? modGaps[0]
    const topLabel = topReviewOrGap
      ? (locale === 'kk'
          ? demandRows.find((d) => d.concept.conceptId === topReviewOrGap.conceptId)?.concept.labelKk
          : index.skills.get(topReviewOrGap.conceptId)?.label) ?? topReviewOrGap.conceptId
      : ''

    if (locale === 'kk') {
      const statusLine = hasAuto
        ? `Дайын басым түзету бар: «${priorityCard!.label}».`
        : hasDefense
          ? `Қорғау сценарийі қолжетімді: «${defenseCard!.label}» (тікелей жұмыс берушілер: ${defenseCard!.evidence.counts.verifiedEmployers}).`
          : 'Бұл модуль үшін дайын автоматты түзету жоқ — тек оқу нәтижелері мен тексеру сұрақтары бар.'
      return {
        text: [
          `Модуль талдауы: «${explicitModule.title}»`,
          `• Қамту: ${modCovered.length} / ${modMatches.length}, олқылықтар: ${modGaps.length}, тексеруде: ${modReview.length}.`,
          `• ${statusLine}`,
          !hasAuto && !hasDefense && topLabel
            ? `\nОқу нәтижесінің үлгі жобасы (әдіскер тексеруі үшін): «${topLabel}» бойынша оқу стендінде практикалық тексеру және хаттама толтыру қадамын қосу.`
            : ''
        ]
          .filter(Boolean)
          .join('\n'),
        relatedConceptId: hasAuto
          ? priorityCard!.conceptId
          : hasDefense
            ? defenseCard!.conceptId
            : topReviewOrGap?.conceptId,
        relatedEditMode: hasAuto ? 'automatic' : hasDefense ? 'defense' : undefined
      }
    }

    const statusLine = hasAuto
      ? `Есть готовый проект правки: «${priorityCard!.label}» (приоритет анализа).`
      : hasDefense
        ? `Доступен учебный сценарий защиты: «${defenseCard!.label}» (прямых нанимателей: ${defenseCard!.evidence.counts.verifiedEmployers}).`
        : 'Готовой автоправки для этого модуля нет — доступны действующие результаты обучения и вопросы на проверке.'

    return {
      text: [
        `Разбор модуля «${explicitModule.title}»:`,
        `• Покрыто: ${modCovered.length} / ${modMatches.length}, пробелов: ${modGaps.length}, на проверке: ${modReview.length}.`,
        `• ${statusLine}`,
        !hasAuto && !hasDefense && topLabel
          ? `\nЧерновик дополнения для обсуждения на комиссии (требует проверки методиста): добавить в модуль практический результат по действию «${topLabel}» с проверкой на стенде и фиксацией результата в журнале.`
          : ''
      ]
        .filter(Boolean)
        .join('\n'),
      relatedConceptId: hasAuto
        ? priorityCard!.conceptId
        : hasDefense
          ? defenseCard!.conceptId
          : topReviewOrGap?.conceptId,
      relatedEditMode: hasAuto ? 'automatic' : hasDefense ? 'defense' : undefined
    }
  }

  // 5. Match specific skill mentioned by the methodologist
  const matchedDemand = demandRows.find((row) => {
    const names = [row.concept.canonicalLabel, row.concept.labelKk].map(normalize)
    return names.some(
      (n) =>
        n.length >= 4 &&
        (q.includes(n) ||
          n
            .split(/\s+/)
            .filter((w) => w.length >= 5)
            .some((w) => q.includes(w)))
    )
  })

  if (matchedDemand) {
    const label =
      locale === 'kk' ? matchedDemand.concept.labelKk : matchedDemand.concept.canonicalLabel
    const statusLabel = t.statuses[matchedDemand.coverageStatus]
    const firstEv = matchedDemand.acceptedVacancyEvidence[0]
    const quotePart = firstEv ? `«${firstEv.quote}»` : ''
    const editMode: Mode | undefined =
      priorityCard?.conceptId === matchedDemand.concept.conceptId
        ? 'automatic'
        : defenseCard?.conceptId === matchedDemand.concept.conceptId
          ? 'defense'
          : undefined

    return {
      text:
        locale === 'kk'
          ? [
              `Дағды: ${label} (${statusLabel}).`,
              `• Нарық сұранысы: ${matchedDemand.uniqueVacancies.length} бірегей вакансия, ${matchedDemand.directCount} тікелей жұмыс беруші (белсендісі: ${matchedDemand.activeEmployers}).`,
              quotePart ? `• Дәйексөз: ${quotePart}` : ''
            ]
              .filter(Boolean)
              .join('\n')
          : [
              `Навык: «${label}» (${statusLabel}).`,
              `• Спрос по снимку: ${matchedDemand.uniqueVacancies.length} уникальных вакансий, ${matchedDemand.directCount} прямых нанимателей (активных: ${matchedDemand.activeEmployers}).`,
              quotePart ? `• Цитата из вакансии: ${quotePart}` : ''
            ]
              .filter(Boolean)
              .join('\n'),
      relatedConceptId: matchedDemand.concept.conceptId,
      relatedEditMode: editMode
    }
  }

  // 6. Default concise snapshot summary for methodologist
  const priorityLabel = priorityCard?.label ?? t.integration.none
  if (locale === 'kk') {
    return {
      text: [
        `Бағдарлама бойынша қысқаша қорытынды (${snapshot.profile.specialtyCode}):`,
        `• Қамту: ${summary.covered} / ${summary.total}, олқылықтар: ${summary.gap}, тексеруде: ${summary.review}.`,
        `• Автоматты басымдық: «${priorityLabel}» (${priorityCard?.evidence.counts.verifiedEmployers ?? 0} тікелей жұмыс беруші, белсендісі: ${priorityCard?.evidence.counts.activeEmployers ?? 0}).`,
        'Сіз мыналарды сұрай аласыз: комиссияға негіздеме жобасы, №1 неге өткізілгені, ПЛК бойынша сұрақтар немесе M1/M2/M3 талдауы.'
      ].join('\n'),
      relatedConceptId: priorityCard?.conceptId ?? gapRows[0]?.concept.conceptId,
      relatedEditMode: priorityCard ? 'automatic' : undefined
    }
  }

  return {
    text: [
      `Краткая сводка по специальности ${snapshot.profile.specialtyCode}:`,
      `• Покрыто: ${summary.covered} из ${summary.total}, пробелов: ${summary.gap}, на проверке методиста: ${summary.review}.`,
      `• Приоритетная рекомендация: «${priorityLabel}» (прямых нанимателей: ${priorityCard?.evidence.counts.verifiedEmployers ?? 0}, активных: ${priorityCard?.evidence.counts.activeEmployers ?? 0}).`,
      'Могу подготовить черновик обоснования для комиссии, разобрать 5 навыков на проверке, объяснить ограничения по ПЛК или разобрать конкретный модуль (M1, M2, M3).'
    ].join('\n'),
    relatedConceptId: priorityCard?.conceptId ?? gapRows[0]?.concept.conceptId,
    relatedEditMode: priorityCard ? 'automatic' : undefined
  }
}

function buildMethodologistChatContext({
  snapshot,
  locale,
  t,
  contextModuleId
}: {
  readonly snapshot: TalapSnapshot
  readonly locale: UiLocale
  readonly t: TranslationDictionary
  readonly contextModuleId: string | null
}) {
  const pack = snapshot.analysis?.pack
  if (!pack) return null
  const demandRows = computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale)
  const summary = programSummary(demandRows)
  const activeMod = contextModuleId
    ? snapshot.modules.find((m) => m.id === contextModuleId)
    : undefined

  const priorityCard = pack.recommendation.card
  const defenseCard = pack.recommendation.defense.card
  const reviewSkills = demandRows
    .filter((r) => r.coverageStatus === 'review')
    .slice(0, 5)
    .map((r) => ({
      label: locale === 'kk' ? r.concept.labelKk : r.concept.canonicalLabel,
      rank: r.rank,
      vacancies: r.uniqueVacancies.length,
      directEmployers: r.directCount
    }))

  return {
    specialty: `${snapshot.profile.specialtyCode} — ${snapshot.profile.specialtyName[locale]}`,
    capturedOn: snapshot.profile.capturedOn,
    summary: {
      covered: summary.covered,
      partial: summary.partial,
      gap: summary.gap,
      review: summary.review,
      total: summary.total
    },
    activeModule: activeMod
      ? {
          id: activeMod.id,
          title: activeMod.title,
          outcomes: activeMod.outcomes.slice(0, 5).map((o) => o.text)
        }
      : null,
    priority: priorityCard
      ? {
          label: priorityCard.label,
          moduleTitle: priorityCard.place.moduleId
            ? snapshot.analysis?.modules.get(priorityCard.place.moduleId)?.title ?? ''
            : '',
          verifiedEmployers: priorityCard.evidence.counts.verifiedEmployers,
          activeEmployers: priorityCard.evidence.counts.activeEmployers,
          groups: priorityCard.evidence.counts.groups,
          limitation: priorityCard.limitation ?? '',
          additionOutcome: priorityCard.addition?.outcome ?? ''
        }
      : null,
    defense: defenseCard
      ? {
          label: defenseCard.label,
          verifiedEmployers: defenseCard.evidence.counts.verifiedEmployers,
          activeEmployers: defenseCard.evidence.counts.activeEmployers,
          groups: defenseCard.evidence.counts.groups,
          status: defenseLabel(pack, t)
        }
      : null,
    reviewSkills
  }
}

export async function warmupMethodologistAi({
  snapshot,
  locale,
  t,
  contextModuleId,
  endpoint
}: {
  readonly snapshot: TalapSnapshot
  readonly locale: UiLocale
  readonly t: TranslationDictionary
  readonly contextModuleId: string | null
  readonly endpoint?: string
}): Promise<void> {
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'
  const warmupUrl = resolveWarmupEndpoint(endpoint)
  const context = buildMethodologistChatContext({ snapshot, locale, t, contextModuleId })
  if (isFileProtocol || !warmupUrl || !context) return
  try {
    await fetch(warmupUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'methodologist_chat',
        locale,
        context
      })
    })
  } catch {
    // Best-effort KV-cache warmup
  }
}

/**
 * Calls the local AI proxy (/api/methodologist-chat) when available,
 * and falls back cleanly to the verified offline consultant (zero network calls on file:).
 */
export async function askMethodologistAssistant({
  question,
  history,
  snapshot,
  locale,
  t,
  contextModuleId,
  plan,
  endpoint,
  onDelta
}: {
  readonly question: string
  readonly history: readonly MethodologistChatMessage[]
  readonly snapshot: TalapSnapshot
  readonly locale: UiLocale
  readonly t: TranslationDictionary
  readonly contextModuleId: string | null
  readonly plan?: SavedPlan
  readonly endpoint?: string
  readonly onDelta?: (partialText: string, providerLabel?: string) => void
}): Promise<MethodologistAssistantReply> {
  const localFallback = buildLocalMethodologistReply({
    question,
    snapshot,
    locale,
    t,
    contextModuleId,
    plan
  })

  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'
  const targetEndpoint = endpoint?.trim() ?? ''
  const context = buildMethodologistChatContext({ snapshot, locale, t, contextModuleId })

  if (isFileProtocol || !targetEndpoint || !context) {
    return {
      text: localFallback.text,
      mode: 'local',
      relatedConceptId: localFallback.relatedConceptId,
      relatedEditMode: localFallback.relatedEditMode
    }
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 170000)

  try {
    const response = await fetch(targetEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(onDelta ? { Accept: 'text/event-stream, application/json' } : {})
      },
      signal: controller.signal,
      body: JSON.stringify({
        locale,
        stream: Boolean(onDelta),
        message: question.trim(),
        history: history.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        context
      })
    })

    if (!response.ok) {
      throw new Error(`AI chat HTTP ${response.status}`)
    }

    const { reply: replyText, providerLabel } = await readChatStreamResponse(response, onDelta)
    if (!replyText) {
      throw new Error('Empty AI reply')
    }
    return {
      text: replyText,
      mode: 'ai',
      providerLabel,
      relatedConceptId: localFallback.relatedConceptId,
      relatedEditMode: localFallback.relatedEditMode
    }
  } catch {
    return {
      text: localFallback.text,
      mode: 'local',
      relatedConceptId: localFallback.relatedConceptId,
      relatedEditMode: localFallback.relatedEditMode
    }
  } finally {
    clearTimeout(timeoutId)
  }
}
