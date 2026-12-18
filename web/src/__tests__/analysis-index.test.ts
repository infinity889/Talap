import {test, expect} from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import {loadSnapshot} from '../lib/analysis-index'
import {computeSkillDemandList, DEFAULT_DEMAND_FILTERS,pickPriorityRecommendation} from '../lib/demand'
test('INT-02..08 verified employers, rank and pedagogical evidence',async()=>{
  const s=await loadSnapshot(raw)
  const list=computeSkillDemandList(s)
  expect(list).toHaveLength(40)
  expect(list[0]?.coverageStatus).toBe('review')
  expect(pickPriorityRecommendation(s)).toBe('adjust/instrument')
  expect(list[1]?.directCount).toBe(1)
  expect(list.at(-1)?.rank).toBeNull()
  expect(s.analysis?.pairs.size).toBe(123)
  expect(list.some(x=>x.concept.conceptId==='explain/plc')).toBe(false)
  for(const query of ['диагностика','troubleshoot']){
    const row=computeSkillDemandList(s,{...DEFAULT_DEMAND_FILTERS,query}).find(x=>x.concept.conceptId==='diagnose/plc')
    expect(row?.rank).toBe(20)
    expect(row?.directCount).toBe(0)
    expect(row?.uniqueEmployers.length).toBe(2)
    expect(row?.reviewEvidence[0]?.sourceId).toBe('review-2')
  }
})
