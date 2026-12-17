import type {
  EvidenceDecision,
  EvidenceKind,
  LanguageCode,
  Origin,
  PublisherRole,
  SkillConcept,
  SkillEvidenceRecord,
  TalapSnapshot,
  VacancyStatus
} from '../types/talap'
import { analysisSnapshot } from './analysis-snapshot'

export type SnapshotParseResult =
  | { readonly ok: true; readonly snapshot: TalapSnapshot; readonly importedCount: number }
  | { readonly ok: false; readonly error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function parseStatus(value: unknown): VacancyStatus | null {
  if (value === 'active' || value === 'archived' || value === 'suspended') return value
  return null
}

function parseRole(value: unknown): PublisherRole | null {
  if (value === 'direct' || value === 'agency' || value === 'unknown') return value
  return null
}

function parseKind(value: unknown): EvidenceKind {
  return value === 'mention' ? 'mention' : 'action'
}

function parseDecision(value: unknown): EvidenceDecision {
  if (value === 'review' || value === 'rejected') return value
  return 'accepted'
}

function parseLanguage(value: unknown): LanguageCode {
  if (value === 'ru' || value === 'en' || value === 'kk' || value === 'mixed' || value === 'und') {
    return value
  }
  return 'und'
}

function parseOrigin(value: unknown, sourceType: 'vacancy' | 'review'): Origin {
  if (value === 'published' || value === 'example') return value
  return sourceType === 'review' ? 'example' : 'published'
}

function normalizeEvidenceItem(raw: unknown, index: number): SkillEvidenceRecord | null {
  if (!isRecord(raw)) return null
  const quote = asString(raw.quote)
  const sourceId = asString(raw.sourceId).trim()
  const conceptId = asString(raw.conceptId).trim() || `concept-${index + 1}`
  const canonicalLabel = asString(raw.canonicalLabel).trim() || conceptId

  if (!quote.trim() || !sourceId) return null

  const sourceType: 'vacancy' | 'review' = raw.sourceType === 'review' ? 'review' : 'vacancy'
  const start = asNumber(raw.start, 0)
  const end = asNumber(raw.end, start + quote.length)
  const qualifiers = Array.isArray(raw.qualifiers)
    ? raw.qualifiers.filter((q): q is string => typeof q === 'string')
    : []

  return {
    evidenceId: asString(raw.evidenceId, `imported-ev-${index + 1}`),
    sourceType,
    sourceId,
    fragmentId: asString(raw.fragmentId, `frag-${sourceId}`),
    quote,
    start,
    end,
    language: parseLanguage(raw.language),
    kind: parseKind(raw.kind),
    action: asString(raw.action),
    object: asString(raw.object),
    qualifiers,
    conceptId,
    canonicalLabel,
    dictionaryVersion: asString(raw.dictionaryVersion, 'imported'),
    origin: parseOrigin(raw.origin, sourceType),
    sourceUrl: asNullableString(raw.sourceUrl),
    publishedOn: asNullableString(raw.publishedOn),
    capturedOn: asNullableString(raw.capturedOn),
    primaryId: sourceType === 'vacancy' ? asString(raw.primaryId, sourceId) : null,
    employer_id: sourceType === 'vacancy' ? asNullableString(raw.employer_id) : null,
    status: sourceType === 'vacancy' ? (parseStatus(raw.status) ?? 'archived') : null,
    publisherRole: sourceType === 'vacancy' ? (parseRole(raw.publisherRole) ?? 'unknown') : null,
    verifiedEmployerId: sourceType === 'vacancy' ? asNullableString(raw.verifiedEmployerId) : null,
    decision: parseDecision(raw.decision),
    reason: asNullableString(raw.reason),
    extractionKey: asString(raw.extractionKey, `imported:${index + 1}`)
  }
}

export function parseUploadedSnapshot(
  rawJsonText: string,
  fileName: string,
  baseSnapshot: TalapSnapshot
): SnapshotParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawJsonText)
  } catch {
    return { ok: false, error: 'Файл не является корректным JSON (ошибка синтаксиса).' }
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'Корневой элемент JSON должен быть объектом (ожидается поле evidence или полный снимок Talap).'
    }
  }

  const rawEvidence = Array.isArray(parsed.evidence)
    ? parsed.evidence
    : Array.isArray(parsed.acceptedEvidence)
      ? parsed.acceptedEvidence
      : null

  if (!rawEvidence) {
    return {
      ok: false,
      error: 'В JSON отсутствует массив evidence (или acceptedEvidence) формата SPEC-skill-evidence.md.'
    }
  }

  const normalizedEvidence: SkillEvidenceRecord[] = []
  for (let i = 0; i < rawEvidence.length; i += 1) {
    const item = normalizeEvidenceItem(rawEvidence[i], i)
    if (item) normalizedEvidence.push(item)
  }

  if (normalizedEvidence.length === 0) {
    return {
      ok: false,
      error: 'В массиве evidence не найдено ни одной валидной записи (требуются sourceId и непустая quote).'
    }
  }

  // Merge concepts from baseSnapshot and newly discovered concepts in uploaded JSON
  const conceptMap = new Map<string, SkillConcept>(
    baseSnapshot.concepts.map((c) => [c.conceptId, c])
  )

  for (const ev of normalizedEvidence) {
    if (!conceptMap.has(ev.conceptId)) {
      conceptMap.set(ev.conceptId, {
        conceptId: ev.conceptId,
        canonicalLabel: ev.canonicalLabel,
        labelKk: ev.canonicalLabel,
        category: { ru: 'Импортированный навык', kk: 'Импортталған дағды' },
        summary: {
          ru: `Извлечено из загруженного снимка (${ev.action || ev.object || ev.canonicalLabel}).`,
          kk: `Жүктелген үзіндіден алынды (${ev.action || ev.object || ev.canonicalLabel}).`
        },
        dictionaryVersion: ev.dictionaryVersion
      })
    }
  }

  if (parsed.schemaVersion === 'talap-evidence-1') {
    return analysisSnapshot(parsed, fileName, baseSnapshot, normalizedEvidence, conceptMap)
  }

  // Ensure every referenced vacancy exists in vacancies list so SourcesView & QuoteHighlight always resolve
  const vacancyMap = new Map(baseSnapshot.vacancies.map((v) => [v.id, v]))
  const employerMap = new Map(baseSnapshot.employers.map((e) => [e.employer_id, e]))

  for (const ev of normalizedEvidence) {
    if (ev.sourceType === 'vacancy' && !vacancyMap.has(ev.sourceId)) {
      const empId = ev.employer_id ?? `emp-${ev.sourceId}`
      if (!employerMap.has(empId)) {
        employerMap.set(empId, {
          employer_id: empId,
          name: empId,
          aliases: [],
          defaultRole: ev.publisherRole ?? 'unknown'
        })
      }
      vacancyMap.set(ev.sourceId, {
        id: ev.sourceId,
        origin: 'published',
        employer_id: empId,
        employer: employerMap.get(empId)?.name ?? empId,
        title: `Импортированная вакансия ${ev.sourceId}`,
        region: baseSnapshot.profile.region.ru,
        location: baseSnapshot.profile.region.ru,
        sourceUrl: ev.sourceUrl ?? '',
        publishedOn: ev.publishedOn,
        capturedOn: ev.capturedOn ?? baseSnapshot.profile.capturedOn,
        status: ev.status ?? 'archived',
        publisherRole: ev.publisherRole ?? 'unknown',
        verifiedEmployerId: ev.verifiedEmployerId,
        primaryId: ev.primaryId ?? ev.sourceId,
        relevance: 'Загружено из внешнего JSON-снимка.',
        text: ev.quote,
        fragments: [
          {
            id: ev.fragmentId,
            quote: ev.quote,
            start: 0,
            end: ev.quote.length
          }
        ]
      })
    }
  }

  // Fix start/end if uploaded vacancy text was synthesized from quote
  const finalEvidence = normalizedEvidence.map((ev) => {
    const srcText =
      ev.sourceType === 'vacancy'
        ? vacancyMap.get(ev.sourceId)?.text
        : baseSnapshot.reviews.find((r) => r.id === ev.sourceId)?.text
    if (srcText && srcText.slice(ev.start, ev.end) !== ev.quote) {
      const idx = srcText.indexOf(ev.quote)
      if (idx !== -1) {
        return { ...ev, start: idx, end: idx + ev.quote.length }
      }
    }
    return ev
  })

  const nextSnapshot: TalapSnapshot = {
    ...baseSnapshot,
    profile: {
      ...baseSnapshot.profile,
      sourceMode: 'uploaded',
      sourceLabel: `${fileName} (${finalEvidence.length} записей evidence)`
    },
    employers: Array.from(employerMap.values()),
    vacancies: Array.from(vacancyMap.values()),
    concepts: Array.from(conceptMap.values()),
    evidence: finalEvidence
  }

  return {
    ok: true,
    snapshot: nextSnapshot,
    importedCount: finalEvidence.length
  }
}
