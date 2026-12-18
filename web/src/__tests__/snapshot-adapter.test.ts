import {it,expect} from 'vitest'
import {loadSnapshot} from '../lib/analysis-index'
import {computeSkillDemandList} from '../lib/demand'
import raw from '../../.generated/talap-snapshot.json?raw'

it('INT-19 accepts complete evidence without teaching links or ranking',async()=>{
  const s=await loadSnapshot(JSON.stringify(JSON.parse(raw).evidence),'skill-evidence.json')
  expect(s.profile.sourceMode).toBe('uploaded')
  expect(s.vacancies).toHaveLength(21)
  expect(s.modules).toEqual([])
  expect(s.matches).toEqual([])
  expect(computeSkillDemandList(s)).toEqual([])
})
it('INT-20 rejects fabricated defaults and broken evidence',async()=>{
  await expect(loadSnapshot('{"evidence":[{}]}')).rejects.toThrow()
  const evidence=JSON.parse(raw).evidence
  evidence.evidence[0].start=-1
  await expect(loadSnapshot(JSON.stringify(evidence))).rejects.toThrow()
})
