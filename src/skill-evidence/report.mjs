import { digest, canonical } from './cache.mjs'
import { dictionaryVersion, interpret } from './meaning.mjs'

const unique = list => [...new Set(list)].sort()
const fingerprint = value => digest(canonical(value))
const rulesVersion = '1.0.1'

export function summarize(evidence) {
  const market = evidence.filter(row => row.decision === 'accepted' && row.kind === 'action' &&
    row.origin === 'published' && row.sourceType === 'vacancy')
  return unique(market.map(row => row.conceptId)).map(conceptId => {
    const rows = market.filter(row => row.conceptId === conceptId)
    const verified = rows.filter(row => row.publisherRole === 'direct' && row.sectorVerified &&
      row.verifiedEmployerId && row.status !== 'suspended')
    const ids = (items, field) => unique(items.map(item => item[field]))
    const split = (values, field, key, list = rows) => Object.fromEntries(values.map(value =>
      [value, ids(list.filter(row => row[field] === value), key)]))
    return { conceptId, label: rows[0].canonicalLabel, publications: ids(rows, 'sourceId'),
      evidenceIds: ids(rows, 'evidenceId').filter(Boolean),
      groups: ids(rows, 'primaryId'), publishers: ids(rows, 'employer_id'),
      verifiedEmployers: ids(verified, 'verifiedEmployerId'),
      verifiedByStatus: split(['active', 'archived'], 'status', 'verifiedEmployerId', verified),
      byStatus: split(['active', 'archived', 'suspended'], 'status', 'primaryId'),
      byRole: split(['direct', 'agency', 'unknown'], 'publisherRole', 'employer_id') }
  })
}

function resolveRole(row, roles) {
  const matches = roles.filter(role => role.sourceId === row.id)
  const entry = matches.length === 1 ? matches[0] : null
  const hasBasis = entry?.basis?.trim() && /^\d{4}-\d{2}-\d{2}$/.test(entry.checkedOn) && entry.sourceUrl === row.sourceUrl
  const direct = hasBasis && entry.publisherRole === 'direct' && entry.verifiedEmployerId === row.employer_id
  return {
    publisherRole: direct ? 'direct' : hasBasis && entry.publisherRole === 'agency' ? 'agency' : 'unknown',
    verifiedEmployerId: direct ? entry.verifiedEmployerId : null,
    sectorVerified: Boolean(hasBasis && entry.sectorVerified === true)
  }
}

function reviewed(auto, key, decisions) {
  const entries = decisions.filter(d => d.reviewKey === key)
  if (!entries.length || auto.decision !== 'review') return auto
  if (entries.length > 1) return { ...auto, reason: 'Конфликт решений' }
  const d = entries[0]
  if (!d.reviewer?.trim() || !d.reason?.trim() || !d.reviewedAt || !['accept','reject','remap'].includes(d.decision)) {
    throw Error('Неполное решение ' + key)
  }
  if (d.decision === 'reject') return { decision: 'reject', reason: d.reason }
  if (!d.conceptId || !d.canonicalLabel || !['action','mention'].includes(d.kind)) throw Error('Не указано понятие')
  return { ...d, decision: 'accept' }
}

function language(text) {
  if (/[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/u.test(text)) return 'kk'
  if (/[а-яё]/iu.test(text)) return /[a-z]/i.test(text) ? 'mixed' : 'ru'
  return /[a-z]/i.test(text) ? 'en' : 'und'
}

export function analyze(db, results, roles, decisions) {
  const primary = new Map(db.vacancyGroups.flatMap(g => g.publicationIds.map(id => [id, g.primaryId])))
  const vacancies = db.vacancies.map(row => ({ ...row, ...resolveRole(row, roles), primaryId: primary.get(row.id) }))
  const sources = new Map([...vacancies, ...db.reviews].map(row => [row.id, row]))
  const records = new Map()
  for (const result of results) {
    const row = sources.get(result.id)
    const vacancy = primary.has(row.id)
    const lang = language(row.text)
    const candidates = result.status === 'review' ? row.fragments.map(f => ({ ...f, a: '', o: f.quote })) : result.skills
    for (const candidate of candidates) {
      const { start, end, quote, a, o } = candidate
      const fragment = row.fragments.find(f => f.start <= start && f.end >= end)
      if (!fragment || row.text.slice(start, end) !== quote) throw Error(row.id + ': неверная привязка цитаты')
      const outcomes = ['kk','und'].includes(lang) || result.status === 'review'
        ? [{ decision: 'review', reason: 'Требуется языковая проверка' }] : interpret(candidate)
      for (const auto of outcomes) {
        const reviewKey = fingerprint([rulesVersion, dictionaryVersion, result.key, row.id, candidate, auto])
        const final = reviewed(auto, reviewKey, decisions)
        const decision = { accept: 'accepted', review: 'review', reject: 'rejected' }[final.decision]
        const conceptId = final.conceptId ?? 'unresolved/' + reviewKey.slice(0, 16)
        const kind = final.kind ?? (a ? 'action' : 'mention')
        const evidenceId = fingerprint([row.id, result.key, start, end, kind, conceptId])
        const original = { a, o }
        const existing = records.get(evidenceId)
        if (existing) {
          if (!existing.originals.some(p => p.a === a && p.o === o)) existing.originals.push(original)
          continue
        }
        records.set(evidenceId, {
          evidenceId, sourceType: vacancy ? 'vacancy' : 'review', sourceId: row.id, fragmentId: fragment.id,
          quote, start, end, language: lang, kind, action: kind === 'mention' ? '' : a, object: o,
          qualifiers: [], originals: [original], conceptId, canonicalLabel: final.canonicalLabel ?? [a,o].join(' ').trim(),
          dictionaryVersion, origin: row.origin, sourceUrl: row.sourceUrl ?? null, capturedOn: row.capturedOn ?? null,
          publishedOn: row.publishedOn ?? null, primaryId: row.primaryId ?? null, employer_id: row.employer_id ?? null,
          status: row.status ?? null, publisherRole: row.publisherRole ?? null, verifiedEmployerId: row.verifiedEmployerId ?? null,
          sectorVerified: row.sectorVerified ?? false, decision, reason: final.reason ?? null, reviewKey, extractionKey: result.key
        })
      }
    }
  }
  const evidence = [...records.values()].sort((a,b) => a.evidenceId.localeCompare(b.evidenceId))
  const skills = summarize(evidence)
  const accepted = evidence.filter(r => r.decision === 'accepted')
  const seconds = results.reduce((sum, r) => sum + r.seconds, 0)
  const coverage = results.map(({ id, status, seconds, skills, key }) => ({
    id, status, seconds, candidates: skills.length, extractionKey: key
  })).sort((a,b) => a.id.localeCompare(b.id))
  const counts = (field, values) => Object.fromEntries(values.map(value => {
    const list = vacancies.filter(v => v[field] === value)
    return [value, { publications: list.length, groups: unique(list.map(v => v.primaryId)).length,
      organizations: unique(list.map(v => v.employer_id)).length }]
  }))
  const stats = {
    processed: results.length, rawCandidates: results.reduce((n,r) => n + r.skills.length, 0),
    emptyResponses: coverage.filter(r => r.status === 'ok' && !r.candidates).length,
    languageReview: coverage.filter(r => r.status === 'review').length,
    byStatus: counts('status', ['active','archived','suspended']),
    byRole: counts('publisherRole', ['direct','agency','unknown']),
    seconds: +seconds.toFixed(3), averageSeconds: results.length ? +(seconds/results.length).toFixed(3) : null,
    vacancies: vacancies.length, uniqueVacancies: db.vacancyGroups.length, reviews: db.reviews.length,
    publishers: unique(vacancies.map(v => v.employer_id)).length,
    verifiedEmployers: unique(vacancies.map(v => v.verifiedEmployerId).filter(Boolean)).length,
    accepted: accepted.length, mentions: accepted.filter(r => r.kind === 'mention').length,
    review: evidence.filter(r => r.decision === 'review').length, rejected: evidence.filter(r => r.decision === 'rejected').length,
    actionConcepts: unique(accepted.filter(r => r.kind === 'action').map(r => r.conceptId)).length,
    vacancyActionConcepts: skills.length, verifiedActionEmployers: unique(skills.flatMap(s => s.verifiedEmployers)).length,
    checkedQuotes: accepted.filter(ev => sources.get(ev.sourceId).text.slice(ev.start,ev.end) === ev.quote).length,
    demoReviewsInMarket: skills.flatMap(s => s.publications).filter(id => !primary.has(id)).length
  }
  const analysisKey = fingerprint([rulesVersion, dictionaryVersion, roles, decisions,
    [...sources.values()].sort((a,b) => a.id.localeCompare(b.id)),
    results.map(r => [r.id,r.key,r.checksum ?? null]).sort()])
  return { schemaVersion: 'talap-evidence-1', analysisKey, dictionaryVersion, rulesVersion,
    vacancies, employers: db.employers, reviews: db.reviews, modules: db.modules, stats, coverage, skills, evidence }
}
