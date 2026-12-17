import { describe, expect, it } from 'vitest'
import { DEMO_SNAPSHOT } from '../data/demo-snapshot'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS, getSnapshotKpis } from '../lib/demand'

describe('computeSkillDemandList', () => {
  it('separates confirmed actions from technology mentions and never counts reviews as employers', () => {
    const actionRows = computeSkillDemandList(DEMO_SNAPSHOT, DEFAULT_DEMAND_FILTERS)
    const plcAction = actionRows.find((r) => r.concept.conceptId === 'plc-diagnosis')

    expect(plcAction).toBeDefined()
    expect(plcAction!.uniqueEmployers).toEqual(['emp-iq', 'emp-bol'])
    expect(plcAction!.uniqueVacancies).toEqual(['vac-001', 'vac-002'])
    expect(plcAction!.reviewEvidence).toHaveLength(1)
    expect(plcAction!.reviewEvidence[0]?.sourceId).toBe('review-2')

    const mentionRows = computeSkillDemandList(DEMO_SNAPSHOT, {
      ...DEFAULT_DEMAND_FILTERS,
      kind: 'mention'
    })
    const plcMention = mentionRows.find((r) => r.concept.conceptId === 'plc-diagnosis')
    expect(plcMention).toBeDefined()
    expect(plcMention!.uniqueVacancies).toEqual(['vac-011', 'vac-013'])
  })

  it('counts multiple vacancies from the same employer as one unique employer_id', () => {
    const rows = computeSkillDemandList(DEMO_SNAPSHOT, DEFAULT_DEMAND_FILTERS)
    const comm = rows.find((r) => r.concept.conceptId === 'automation-commissioning')

    expect(comm).toBeDefined()
    // vac-003 and vac-004 are both from emp-umg
    expect(comm!.uniqueVacancies).toHaveLength(5)
    expect(comm!.uniqueEmployers).toHaveLength(4)
  })

  it('filters correctly by vacancy status and publisher role', () => {
    const activeOnly = computeSkillDemandList(DEMO_SNAPSHOT, {
      ...DEFAULT_DEMAND_FILTERS,
      statuses: ['active']
    })
    // Both PLC diagnosis vacancies are archived, so active-only filter must exclude plc-diagnosis
    expect(activeOnly.some((r) => r.concept.conceptId === 'plc-diagnosis')).toBe(false)
    expect(activeOnly.some((r) => r.concept.conceptId === 'automation-commissioning')).toBe(true)

    const directOnly = computeSkillDemandList(DEMO_SNAPSHOT, {
      ...DEFAULT_DEMAND_FILTERS,
      roles: ['direct']
    })
    expect(directOnly.every((r) => r.agencyCount === 0 && r.unknownRoleCount === 0)).toBe(true)
  })

  it('computes accurate snapshot KPIs', () => {
    const kpis = getSnapshotKpis(DEMO_SNAPSHOT)
    expect(kpis.publicationsCount).toBe(20)
    expect(kpis.uniqueVacanciesCount).toBe(20)
    expect(kpis.employersCount).toBe(12)
    expect(kpis.modulesCount).toBe(3)
    expect(kpis.reviewsCount).toBe(3)
    expect(kpis.activeVacancies).toBe(5)
    expect(kpis.archivedVacancies).toBe(15)
  })
})
