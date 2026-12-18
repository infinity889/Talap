import type {
  ComputedSkillDemand,
  CoverageStatus,
  DemandFilters,
  SkillEvidenceRecord,
  TalapSnapshot,
  UiLocale
} from '../types/talap'

export const DEFAULT_DEMAND_FILTERS: DemandFilters = {
  query: '',
  kind: 'action',
  statuses: ['active', 'archived', 'suspended'],
  roles: ['direct', 'agency', 'unknown'],
  coverage: ['gap', 'partial', 'covered', 'review', 'unassessed']
}

export function resolveConceptCoverage(
  snapshot: TalapSnapshot,
  conceptId: string
): { status: CoverageStatus; moduleIds: readonly string[] } {
  const rel = snapshot.matches.filter((m) => m.conceptId === conceptId)
  return {status:snapshot.analysis?.skills.get(conceptId)?.status ?? 'unassessed',
    moduleIds:Array.from(new Set(rel.map(m=>m.moduleId)))}
}

export function programSummary(rows: readonly Pick<ComputedSkillDemand, 'coverageStatus'>[]) {
  const totals: Record<CoverageStatus, number> = {
    covered: 0, partial: 0, gap: 0, review: 0, unassessed: 0
  }
  for (const row of rows) totals[row.coverageStatus]++
  return { ...totals, total: rows.length }
}

export function computeSkillDemandList(
  snapshot: TalapSnapshot,
  filters: DemandFilters = DEFAULT_DEMAND_FILTERS,
  locale: UiLocale = 'ru'
): readonly ComputedSkillDemand[] {
  const query = filters.query.trim().toLowerCase()
  const statusSet = new Set(filters.statuses)
  const roleSet = new Set(filters.roles)
  const coverageSet = new Set(filters.coverage)
  const rec=snapshot.analysis?.pack.recommendation
  const recConceptSet=new Set([rec?.card?.conceptId,rec?.manual?.card?.conceptId,rec?.defense.card?.conceptId])
  if(snapshot.schemaVersion==='talap-evidence-1') return []

  const rows: ComputedSkillDemand[] = []

  for (const concept of snapshot.concepts) {
    const market=snapshot.analysis?.rows.get(concept.conceptId)
    if(snapshot.analysis && filters.kind==='action' && !market) continue
    const allForConcept = snapshot.evidence.filter((ev) => ev.conceptId === concept.conceptId)
    const coverage = resolveConceptCoverage(snapshot, concept.conceptId)

    if (!coverageSet.has(coverage.status)) {
      continue
    }

    const reviewEvidence = snapshot.evidence.filter(ev=>ev.sourceType==='review' && ev.decision==='accepted' &&
      (ev.conceptId===concept.conceptId || (snapshot.analysis && ev.conceptId.split('/')[1]===concept.conceptId.split('/')[1])))
    const rejectedOrReviewQueue = allForConcept.filter((ev) => ev.decision !== 'accepted')

    const vacancyAccepted = allForConcept.filter((ev) => {
      if (ev.sourceType !== 'vacancy' || ev.origin !== 'published' || ev.decision !== 'accepted') return false
      if (ev.status !== null && !statusSet.has(ev.status)) return false
      if (ev.publisherRole !== null && !roleSet.has(ev.publisherRole)) return false
      return true
    })

    const mentionEvidence = vacancyAccepted.filter((ev) => ev.kind === 'mention')
    const selectedKindEvidence = vacancyAccepted.filter((ev) => ev.kind === filters.kind)

    if (query.length > 0) {
      const haystack = [
        concept.canonicalLabel,
        concept.labelKk,
        concept.category[locale],
        concept.summary[locale],
        ...selectedKindEvidence.flatMap((ev) => [
          ev.action,
          ev.object,
          ev.quote,
          ...ev.qualifiers
        ])
      ]
        .join(' ')
        .toLowerCase()

      if (!haystack.includes(query)) {
        continue
      }
    }

    if (selectedKindEvidence.length === 0) {
      continue
    }

    const uniqueVacancies = new Set<string>()
    const uniqueEmployers = new Set<string>()
    const activeGroups = new Set<string>()
    const archivedGroups = new Set<string>()
    const suspendedGroups = new Set<string>()
    const directEmployers = new Set<string>()
    const activeEmployers = new Set<string>()
    const agencyEmployers = new Set<string>()
    const unknownEmployers = new Set<string>()

    for (const ev of selectedKindEvidence) {
      const groupId = ev.primaryId ?? ev.sourceId
      uniqueVacancies.add(groupId)

      if (ev.employer_id) {
        uniqueEmployers.add(ev.employer_id)
        if (ev.publisherRole==='direct' && ev.sectorVerified && ev.verifiedEmployerId && ev.status!=='suspended' && ev.kind==='action') {
          directEmployers.add(ev.verifiedEmployerId)
          if(ev.status==='active') activeEmployers.add(ev.verifiedEmployerId)
        }
        else if (ev.publisherRole === 'agency') agencyEmployers.add(ev.employer_id)
        else if (ev.publisherRole === 'unknown') unknownEmployers.add(ev.employer_id)
      }

      if (ev.status === 'active') activeGroups.add(groupId)
      else if (ev.status === 'archived') archivedGroups.add(groupId)
      else if (ev.status === 'suspended') suspendedGroups.add(groupId)
    }

    rows.push({
      concept,rank:market?.rank??null,activeEmployers:activeEmployers.size,
      uniqueEmployers: Array.from(uniqueEmployers),
      uniqueVacancies: Array.from(uniqueVacancies),
      publicationCount: new Set(selectedKindEvidence.map((ev) => ev.sourceId)).size,
      activeCount: activeGroups.size,
      archivedCount: archivedGroups.size,
      suspendedCount: suspendedGroups.size,
      directCount: directEmployers.size,
      agencyCount: agencyEmployers.size,
      unknownRoleCount: unknownEmployers.size,
      acceptedVacancyEvidence: selectedKindEvidence,
      reviewEvidence,
      mentionEvidence,
      rejectedOrReviewQueue,
      coverageStatus: coverage.status,
      matchedModuleIds: coverage.moduleIds,
      hasRecommendation: recConceptSet.has(concept.conceptId)
    })
  }

  return rows.sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||0)
}

export function getSnapshotKpis(snapshot: TalapSnapshot) {
  const uniqueVacancyGroups = new Set(snapshot.vacancies.map((v) => v.primaryId || v.id))
  const uniqueEmployerIds = new Set(snapshot.vacancies.map((v) => v.employer_id))
  const actionConcepts = new Set(
    snapshot.evidence
      .filter((ev) => ev.sourceType === 'vacancy' && ev.origin === 'published' && ev.kind === 'action' && ev.decision === 'accepted')
      .map((ev) => ev.conceptId)
  )
  const archivedVacancies = snapshot.vacancies.filter((v) => v.status === 'archived').length
  const activeVacancies = snapshot.vacancies.filter((v) => v.status === 'active').length

  return {
    publicationsCount: snapshot.vacancies.length,
    uniqueVacanciesCount: uniqueVacancyGroups.size,
    employersCount: uniqueEmployerIds.size,
    actionConceptsCount: actionConcepts.size,
    modulesCount: snapshot.modules.length,
    reviewsCount: snapshot.reviews.length,
    archivedVacancies,
    activeVacancies
  }
}

export function pickPriorityRecommendation(snapshot: TalapSnapshot): string | null {
  return snapshot.analysis?.pack.recommendation.selection.conceptId??null
}

export function getEvidenceForSource(
  snapshot: TalapSnapshot,
  sourceType: 'vacancy' | 'review',
  sourceId: string
): readonly SkillEvidenceRecord[] {
  return snapshot.evidence.filter(
    (ev) => ev.sourceType === sourceType && ev.sourceId === sourceId
  )
}
