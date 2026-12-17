import type { SkillConcept, SkillEvidenceRecord, TalapSnapshot, VacancyRecord, ReviewRecord } from '../types/talap'
import type { SnapshotParseResult } from './snapshot-adapter'

// Optional links to existing teaching materials only. Preserve the original analytical IDs.
const teachingLinks = new Map([
  ['plc-diagnosis', 'diagnose/plc'],
  ['valve-positioner-diagnostics', 'diagnose/digital-positioner'],
  ['instrumentation-calibration', 'calibrate/measuring-device'],
  ['automation-commissioning', 'commission/instrumentation']
])

function sourceValid(row: VacancyRecord | ReviewRecord) {
  return row && typeof row.id === 'string' && typeof row.text === 'string' &&
    Array.isArray(row.fragments) && row.fragments.every(f => f && typeof f.id === 'string' &&
      Number.isInteger(f.start) && Number.isInteger(f.end) && f.start >= 0 && f.end <= row.text.length &&
      f.start < f.end && row.text.slice(f.start, f.end) === f.quote)
}

export function analysisSnapshot(
  raw: Record<string, unknown>, fileName: string, base: TalapSnapshot,
  evidence: SkillEvidenceRecord[], concepts: Map<string, SkillConcept>
): SnapshotParseResult {
  const invalid = { ok: false, error: 'Неполный анализ или несоответствие источника, статуса и цитаты.' } as const
  if (!Array.isArray(raw.vacancies) || !Array.isArray(raw.reviews) || !Array.isArray(raw.evidence) ||
      !Array.isArray(raw.pending) || raw.pending.length || raw.evidence.length !== evidence.length) return invalid
  const vacancies: VacancyRecord[] = raw.vacancies
  const reviews: ReviewRecord[] = raw.reviews
  if (!vacancies.every(v => sourceValid(v) && v.origin === 'published' &&
      [v.title, v.location, v.employer, v.employer_id, v.primaryId, v.region, v.capturedOn, v.sourceUrl]
        .every(x => typeof x === 'string' && x.length) && /^https:\/\//i.test(v.sourceUrl) &&
      ['active','archived','suspended'].includes(v.status) && ['direct','agency','unknown'].includes(v.publisherRole) &&
      (v.publisherRole === 'direct' ? v.verifiedEmployerId === v.employer_id : v.verifiedEmployerId === null)) ||
      !reviews.every(r => sourceValid(r) && ['example','published'].includes(r.origin))) return invalid

  const sources = new Map([...reviews, ...vacancies].map(r => [r.id, r]))
  if (sources.size !== vacancies.length + reviews.length) return invalid
  for (const [i, ev] of evidence.entries()) {
    const src = sources.get(ev.sourceId)
    const item = raw.evidence[i]
    if (!src || ev.origin !== src.origin || !Number.isInteger(ev.start) || !Number.isInteger(ev.end) ||
        src.text.slice(ev.start, ev.end) !== ev.quote || ev.kind !== item.kind || ev.decision !== item.decision ||
        !src.fragments.some(f => f.id === ev.fragmentId && f.start <= ev.start && f.end >= ev.end)) return invalid
    if ('employer_id' in src) {
      const v = src as VacancyRecord
      if (ev.sourceType !== 'vacancy' || ev.employer_id !== v.employer_id || ev.status !== v.status ||
          ev.primaryId !== v.primaryId || ev.publisherRole !== v.publisherRole || ev.sourceUrl !== v.sourceUrl ||
          ev.verifiedEmployerId !== v.verifiedEmployerId) return invalid
    } else if (ev.sourceType !== 'review') return invalid
  }
  const employers = new Map(vacancies.map(v => [v.employer_id, {
    employer_id: v.employer_id, name: v.employer, aliases: [], defaultRole: v.publisherRole
  }]))
  const active = new Set(evidence.filter(e => e.sourceType === 'vacancy' && e.kind === 'action' &&
    e.decision === 'accepted').map(e => e.conceptId))
  function linked<T extends { conceptId: string }>(entries: readonly T[]) {
    return entries.flatMap(entry => {
      const conceptId = teachingLinks.get(entry.conceptId)
      return conceptId && active.has(conceptId) ? [{ ...entry, conceptId }] : []
    })
  }
  const ids = new Set(evidence.map(e => e.conceptId))
  const snapshot: TalapSnapshot = {
    ...base,
    schemaVersion: 'talap-evidence-1',
    profile: { ...base.profile, sourceMode: 'uploaded', sourceLabel: fileName },
    vacancies: vacancies.map(v => ({ ...v, relevance: v.title + ' · ' + v.location })),
    employers: [...employers.values()], reviews, evidence,
    concepts: [...concepts.values()].filter(c => ids.has(c.conceptId)),
    matches: linked(base.matches), excludedCases: [],
    recommendations: linked(base.recommendations).map(rec => ({
      ...rec, priorityReason: {
        ru: 'Учебный пример задания для выявленного навыка. Сведения о спросе приведены в цитатах вакансий.',
        kk: 'Анықталған дағдыға арналған оқу тапсырмасының үлгісі. Сұраныс деректері бос орындардан алынған.'
      }
    }))
  }
  return { ok: true, snapshot, importedCount: evidence.length }
}
