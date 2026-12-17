import { check, fields, register } from './validation.mjs'

export function validateFragments(row, path, ids, vacancy) {
  fields(row, path, ['text'])
  check(Array.isArray(row.fragments) && row.fragments.length, path + '.fragments', 'нужна цитата')
  for (const [i, part] of row.fragments.entries()) {
    const field = path + '.fragments[' + i + ']'
    fields(part, field, ['id', 'quote'])
    register(ids, part.id, field + '.id')
    check(!('origin' in part), field + '.origin', 'происхождение задаётся записью')
    const { start, end, quote } = part
    check(Number.isInteger(start) && start >= 0 && start < row.text.length, field + '.start')
    check(Number.isInteger(end) && start < end && end <= row.text.length, field + '.end')
    check(row.text.slice(start, end) === quote, field + '.quote', 'цитата не совпадает с текстом')
  }
}
