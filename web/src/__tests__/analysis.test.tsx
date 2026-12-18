import {render,screen,fireEvent} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import {App} from '../App'
import {createDemoProfile} from '../lib/user-profile'

it('INT-20 startup error allows local recovery without a demo fallback',async()=>{
  render(<App initial="{bad"/>)
  expect(await screen.findByRole('alert')).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:/Загрузить JSON/}))
  expect(screen.getByRole('dialog')).toBeVisible()
})

it('INT-01,21 renders the prepared release without network',async()=>{
  const network=vi.spyOn(globalThis,'fetch')
  try{
    render(<App initial={raw} initialProfile={createDemoProfile('methodologist','ru')}/>)
    expect(await screen.findByRole('heading',{name:'Регулировка приборов'})).toBeVisible()
    expect(network).not.toHaveBeenCalled()
  } finally{network.mockRestore()}
})
