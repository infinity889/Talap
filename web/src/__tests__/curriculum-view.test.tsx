import {it,expect,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import {I18nProvider} from '../i18n/use-i18n'
import raw from '../../.generated/talap-snapshot.json?raw'
import {loadSnapshot} from '../lib/analysis-index'
import {CurriculumView} from '../components/views/curriculum-view'

it('INT-08..10 keeps program, module and pair status separate',async()=>{
  const snapshot=await loadSnapshot(raw)
  render(<I18nProvider><CurriculumView snapshot={snapshot} onInspectSkill={vi.fn()} onOpenRecommendation={vi.fn()}/></I18nProvider>)
  expect(screen.getByText(/120.*3.*123/)).toBeVisible()
  expect(screen.getByText(/33 \/ 40/)).toBeVisible()
  expect(screen.getByText(/5 \/ 40/)).toBeVisible()
  expect(screen.queryByText(/^50%$/)).toBeNull()
})
