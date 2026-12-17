import { check } from './validation.mjs'

function address(sourceUrl) {
  const url = new URL(sourceUrl)
  for (const key of [...url.searchParams.keys()]) {
    if (/^utm_/i.test(key)) url.searchParams.delete(key)
  }
  url.searchParams.sort()
  return url.href
}

export function groupVacancies(vacancies) {
  const records = new Map(vacancies.map(row => [row.id, row]))
  const addresses = new Map()
  const groups = new Map()
  for (const row of vacancies) {
    const path = 'vacancies.json [' + row.id + ']'
    const primaryId = 'duplicateOf' in row ? row.duplicateOf : row.id
    const target = records.get(primaryId)
    check(target && !('duplicateOf' in target) && target.employer_id === row.employer_id,
      path + '.duplicateOf', 'нужна основная запись того же работодателя')
    const url = address(row.sourceUrl)
    check(!addresses.has(url) || addresses.get(url) === primaryId, path + '.sourceUrl',
      'совпадает с адресом группы ' + addresses.get(url) + ', проверьте duplicateOf')
    addresses.set(url, primaryId)
    if (!groups.has(primaryId)) {
      groups.set(primaryId, { primaryId, publicationIds: [], employer_id: row.employer_id })
    }
    groups.get(primaryId).publicationIds.push(row.id)
  }
  for (const group of groups.values()) group.publicationIds.sort()
  return [...groups.values()].sort((a, b) => a.primaryId.localeCompare(b.primaryId))
}

export function duplicateCandidates(vacancies) {
  const known = new Map()
  const candidates = []
  for (const row of vacancies) {
    const parts = [row.employer_id, row.title, row.location, row.text]
    const key = JSON.stringify(parts.map(value => value.trim().replace(/\s+/gu, ' ')))
    const primary = row.duplicateOf ?? row.id
    if (known.has(key) && known.get(key) !== primary) candidates.push([known.get(key), primary])
    else known.set(key, primary)
  }
  return candidates
}
