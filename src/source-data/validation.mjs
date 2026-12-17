export function check(condition, field, reason = 'некорректное значение') {
  if (!condition) throw new Error(field + ' — ' + reason)
}

export function fields(record, path, names) {
  check(record && typeof record === 'object' && !Array.isArray(record), path, 'ожидается объект')
  for (const name of names) {
    check(typeof record[name] === 'string' && record[name].trim(), path + '.' + name,
      'ожидается непустая строка')
  }
}

export function register(ids, id, path) {
  check(id === id.trim(), path, 'пробелы по краям ID')
  check(!ids.has(id), path, 'повтор ID из ' + ids.get(id))
  ids.set(id, path)
}

function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false
  const parsed = new Date(value)
  return !isNaN(parsed.valueOf()) && parsed.toISOString().startsWith(value)
}

export function validateOrigin(row, path, vacancy) {
  if (!vacancy && row.origin === 'example') {
    for (const key of ['sourceUrl', 'publishedOn', 'capturedOn']) {
      check(!(key in row), path + '.' + key, 'учебный пример не является публикацией')
    }
    return
  }
  check(row.origin === 'published', path + '.origin')
  const url = typeof row.sourceUrl === 'string' && URL.parse(row.sourceUrl)
  check(url && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password,
    path + '.sourceUrl', 'ожидается ссылка HTTP или HTTPS')
  check(date(row.capturedOn), path + '.capturedOn')
  check(row.publishedOn === null || (date(row.publishedOn) && row.publishedOn <= row.capturedOn),
    path + '.publishedOn', 'ожидается дата не позже сбора или null')
}
