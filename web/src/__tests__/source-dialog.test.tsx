import {render,screen,within} from '@testing-library/react'
import {it,expect,vi} from 'vitest'
import userEvent from '@testing-library/user-event'
import raw from '../../.generated/talap-snapshot.json?raw'
import {loadSnapshot} from '../lib/analysis-index'
import {I18nProvider} from '../i18n/use-i18n'
import {DemandView} from '../components/views/demand-view'
import {SourceProvider} from '../components/shared/source-dialog'
it('INT-03,04,07 filtered source and keyboard return',async()=>{
  const s=await loadSnapshot(raw), user=userEvent.setup()
  render(<I18nProvider><SourceProvider snapshot={s}><DemandView snapshot={s} selectedConceptId="diagnose/plc" onSelectConcept={vi.fn()} onOpenRecommendation={vi.fn()}/></SourceProvider></I18nProvider>)
  const search=screen.getByPlaceholderText(/Поиск/)
  await user.type(search,'troubleshoot')
  await user.click(screen.getByRole('button',{name:/Диагностика ПЛК/}))
  const button=screen.getByRole('button',{name:/Открыть фрагмент · vac-002/})
  await user.click(button)
  const dialog=screen.getAllByRole('dialog').at(-1)!
  expect(within(dialog).getByText(/Program, troubleshoot/,{selector:'mark'})).toBeVisible()
  await user.keyboard('{Escape}')
  expect(button).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(search).toHaveValue('troubleshoot')
})
