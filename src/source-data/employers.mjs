import { check, fields, register } from './validation.mjs'

function key(name) {
  return name.normalize('NFC').toLowerCase().trim().replace(/\s+/gu, ' ').replace(/[«»„“”]/gu, '"')
}

export function validateEmployers(employers, vacancies, ids) {
  const names = new Map()
  for (const [i, org] of employers.entries()) {
    const path = 'employers.json [' + i + ']'
    fields(org, path, ['employer_id', 'name'])
    register(ids, org.employer_id, path + '.employer_id')
    check(Array.isArray(org.aliases), path + '.aliases', 'ожидается массив')
    for (const name of [org.name, ...org.aliases]) {
      check(typeof name === 'string' && name.trim(), path + '.aliases')
      const existing = names.get(key(name))
      check(!existing || existing === org.employer_id, path + '.aliases',
        'конфликт названий у ' + existing + ' и ' + org.employer_id)
      names.set(key(name), org.employer_id)
    }
  }
  for (const row of vacancies) {
    const expected = names.get(key(row.employer))
    check(expected === row.employer_id, 'vacancies.json [' + row.id + '].employer_id',
      expected ? 'по названию ожидается ' + expected : 'неизвестное название работодателя')
  }
}
