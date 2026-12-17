import { loadSourceData } from './index.mjs'
import { duplicateCandidates } from './groups.mjs'
import { diagnosisByEmployer } from './demo-plc.mjs'

try {
  if (!process.argv[2]) throw new Error('Укажите каталог данных, например data/atyrau')
  const { vacancies, modules, reviews, vacancyGroups } = await loadSourceData(process.argv[2])
  console.log('Публикации:', vacancies.length)
  console.log('Архивные:', vacancies.filter(v => v.status === 'archived').length)
  console.log('Уникальные вакансии:', vacancyGroups.length)
  console.log('Исключённые копии:', vacancies.length - vacancyGroups.length)
  console.log('Работодатели:', new Set(vacancyGroups.map(group => group.employer_id)).size)
  for (const pair of duplicateCandidates(vacancies)) {
    console.log('Сверить похожие публикации:', pair.join(', '))
  }
  for (const [label, rows] of [['Модули', modules], ['Отзывы', reviews]]) {
    const count = rows.filter(row => row.origin === 'published').length
    console.log(label, '— публикаций:', count, 'учебных примеров:', rows.length - count)
  }
  const evidence = diagnosisByEmployer(vacancies)
  console.log('Диагностика ПЛК — работодателей:', evidence.size)
  if ([...evidence.values()].flat().every(({ row }) => row.status === 'archived')) {
    console.log('Только архивные подтверждения. Текущий спрос не установлен.')
  }
  for (const [id, entries] of evidence) {
    for (const { row, quote } of entries) {
      console.log(id, row.employer, row.id, row.location, row.status, row.publishedOn ?? 'дата не указана')
      console.log(row.relevance)
      console.log('«' + quote + '»')
      console.log(row.sourceUrl)
    }
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
