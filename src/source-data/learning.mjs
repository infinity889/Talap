import { check, fields, register } from './validation.mjs'

export function validateModule(row, path, ids) {
  fields(row, path, ['title'])
  check(row.specialtyCode === '07140100', path + '.specialtyCode')
  check(row.qualificationCode === '4S07140102', path + '.qualificationCode')
  check(Array.isArray(row.outcomes) && row.outcomes.length, path + '.outcomes', 'нужен результат обучения')
  for (const [i, outcome] of row.outcomes.entries()) {
    const field = path + '.outcomes[' + i + ']'
    fields(outcome, field, ['id', 'text', 'action', 'object', 'criterion'])
    check(!('origin' in outcome), field + '.origin', 'происхождение задаётся модулем')
    register(ids, outcome.id, field + '.id')
  }
}
