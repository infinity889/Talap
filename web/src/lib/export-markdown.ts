import type {
  ComputedSkillDemand,
  CurriculumModule,
  SkillRecommendation,
  TalapSnapshot,
  UiLocale
} from '../types/talap'

export function buildRecommendationMarkdown(params: {
  readonly snapshot: TalapSnapshot
  readonly recommendation: SkillRecommendation
  readonly demand: ComputedSkillDemand | undefined
  readonly module: CurriculumModule | undefined
  readonly checkedCriteria: ReadonlySet<string>
  readonly locale: UiLocale
}): string {
  const { snapshot, recommendation, demand, module, checkedCriteria, locale } = params
  const skillTitle =
    locale === 'kk'
      ? (demand?.concept.labelKk ?? recommendation.conceptId)
      : (demand?.concept.canonicalLabel ?? recommendation.conceptId)

  const lines: string[] = [
    `# Talap · ${skillTitle}`,
    '',
    `- **${locale === 'kk' ? 'Өңір' : 'Регион'}:** ${snapshot.profile.region[locale]}`,
    `- **${locale === 'kk' ? 'Мамандық' : 'Специальность'}:** ${snapshot.profile.specialtyCode} — ${snapshot.profile.specialtyName[locale]}`,
    `- **${locale === 'kk' ? 'Модуль' : 'Целевой модуль'}:** ${module ? `${module.id} · ${module.title}` : recommendation.moduleId}`,
    `- **${locale === 'kk' ? 'Ұйымдар' : 'Организации в публикациях'}** · ${demand?.uniqueEmployers.length ?? 0} (${demand?.uniqueVacancies.length ?? 0} ${locale === 'kk' ? 'вакансия' : 'вакансий'})`,
    '',
    `## ${locale === 'kk' ? 'Ұсынылатын оқыту нәтижесі' : 'Предлагаемое дополнение модуля'}`,
    '',
    recommendation.proposedOutcome.text[locale],
    '',
    `- **${locale === 'kk' ? 'Әрекет' : 'Действие'}:** ${recommendation.proposedOutcome.action[locale]}`,
    `- **${locale === 'kk' ? 'Нысан' : 'Объект'}:** ${recommendation.proposedOutcome.object[locale]}`,
    `- **${locale === 'kk' ? 'Критерий' : 'Критерий проверки'}:** ${recommendation.proposedOutcome.criterion[locale]}`,
    '',
    `## ${recommendation.standTask.title[locale]}`,
    '',
    `**${locale === 'kk' ? 'Бастапқы жағдай' : 'Вводная неисправность'}:** ${recommendation.standTask.faultScenario[locale]}`,
    '',
    `### ${locale === 'kk' ? 'Қадамдар' : 'Порядок действий'}`,
    ...recommendation.standTask.steps.map((s, idx) => `${idx + 1}. ${s[locale]}`),
    '',
    `### ${locale === 'kk' ? 'Бағалау чек-листі' : 'Чек-лист оценивания'}`,
    ...recommendation.standTask.criteria.map(
      (c) => `- [${checkedCriteria.has(c.id) ? 'x' : ' '}] ${c.text[locale]}`
    )
  ]

  if (demand && demand.acceptedVacancyEvidence.length > 0) {
    lines.push('', `## ${locale === 'kk' ? 'Дәлелдеме дәйексөздер' : 'Подтверждающие цитаты'}`)
    for (const ev of demand.acceptedVacancyEvidence) {
      lines.push(`- \`${ev.sourceId}\` (${ev.status ?? 'unknown'}): «${ev.quote}»`)
    }
  }

  return lines.join('\n')
}
