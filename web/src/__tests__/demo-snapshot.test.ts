import { describe, expect, it } from 'vitest'
import { DEMO_SNAPSHOT } from '../data/demo-snapshot'

describe('DEMO_SNAPSHOT integrity', () => {
  it('contains the real Atyrau sample sizes (20 vacancies, 12 employers, 3 modules, 3 reviews)', () => {
    expect(DEMO_SNAPSHOT.vacancies).toHaveLength(20)
    expect(DEMO_SNAPSHOT.employers).toHaveLength(12)
    expect(DEMO_SNAPSHOT.modules).toHaveLength(3)
    expect(DEMO_SNAPSHOT.reviews).toHaveLength(3)
  })

  it('has exact UTF-16 quote alignment for every evidence record and excluded case', () => {
    const vacMap = new Map(DEMO_SNAPSHOT.vacancies.map((v) => [v.id, v]))
    const revMap = new Map(DEMO_SNAPSHOT.reviews.map((r) => [r.id, r]))
    const empMap = new Map(DEMO_SNAPSHOT.employers.map((e) => [e.employer_id, e]))
    const conceptMap = new Map(DEMO_SNAPSHOT.concepts.map((c) => [c.conceptId, c]))

    for (const ev of DEMO_SNAPSHOT.evidence) {
      expect(conceptMap.has(ev.conceptId)).toBe(true)
      const source =
        ev.sourceType === 'vacancy' ? vacMap.get(ev.sourceId) : revMap.get(ev.sourceId)
      expect(source).toBeDefined()
      expect(source!.text.slice(ev.start, ev.end)).toBe(ev.quote)

      if (ev.sourceType === 'vacancy') {
        expect(ev.employer_id).not.toBeNull()
        expect(empMap.has(ev.employer_id!)).toBe(true)
      } else {
        expect(ev.employer_id).toBeNull()
        expect(ev.origin).toBe('example')
      }
    }

    for (const ex of DEMO_SNAPSHOT.excludedCases) {
      const vac = vacMap.get(ex.sourceId)
      expect(vac).toBeDefined()
      expect(vac!.text.slice(ex.start, ex.end)).toBe(ex.quote)
    }
  })

  it('keeps PLC diagnosis confirmed by 2 distinct employers while separating mentions and reviews', () => {
    const plcActions = DEMO_SNAPSHOT.evidence.filter(
      (ev) =>
        ev.conceptId === 'plc-diagnosis' &&
        ev.sourceType === 'vacancy' &&
        ev.kind === 'action' &&
        ev.decision === 'accepted'
    )
    const uniqueEmployers = new Set(plcActions.map((ev) => ev.employer_id))
    expect(uniqueEmployers).toEqual(new Set(['emp-iq', 'emp-bol']))

    const plcMentions = DEMO_SNAPSHOT.evidence.filter(
      (ev) => ev.conceptId === 'plc-diagnosis' && ev.kind === 'mention'
    )
    expect(plcMentions.map((m) => m.sourceId)).toEqual(['vac-011', 'vac-013'])
  })
})
