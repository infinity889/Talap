import { check } from './validation.mjs'

function checkLabel(key, field, part) {
  const { quote } = part
  if ('plcDiagnosisConfirmed' in part) {
    const flag = field + '.plcDiagnosisConfirmed'
    check(key === 'vacancies' && typeof part.plcDiagnosisConfirmed === 'boolean', flag)
    // Ловим очевидную ошибку разметки. Связь действия с объектом проверяет куратор.
    if (part.plcDiagnosisConfirmed) {
      check(!/^(плк|plcs?|контроллер[а-я]*|controllers?)[\s.!]*$/iu.test(quote.trim()),
        flag, 'одного названия оборудования недостаточно')
    }
  }
}

export function checkDemo(data) {
  for (const key of ['vacancies', 'reviews']) {
    for (const row of data[key]) {
      row.fragments.forEach((part, i) => checkLabel(key, key + '.json [' + row.id + '].fragments[' + i + ']', part))
    }
  }
  const count = diagnosisByEmployer(data.vacancies).size
  check(count >= 2, 'vacancies.json — диагностика ПЛК',
    'подтверждено работодателей: ' + count + ', требуется минимум 2')
}

export function diagnosisByEmployer(vacancies) {
  const evidence = new Map()
  for (const row of vacancies) {
    for (const part of row.fragments) {
      if (!part.plcDiagnosisConfirmed) continue
      if (!evidence.has(row.employer_id)) evidence.set(row.employer_id, [])
      evidence.get(row.employer_id).push({ row, quote: part.quote })
    }
  }
  return evidence
}
