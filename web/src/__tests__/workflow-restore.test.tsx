import {beforeEach, expect, it, vi} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {App} from '../App'
import {makePlan} from '../lib/workflow'
import {loadStoredProfile, saveStoredProfile, PROFILE_STORAGE_KEY} from '../lib/user-profile'
import type {UserProfile} from '../types/talap'
import raw from '../../.generated/talap-snapshot.json?raw'

const pack = JSON.parse(raw)
const profile: UserProfile = {
  role:'methodologist', name:'Тест', createdAt:'2026-12-18', isDemo:false, onboardingCompleted:true,
  plans:{
    methodologist:makePlan(pack,'methodologist',{moduleId:'module-3',goal:'update-module'}),
    instructor:makePlan(pack,'instructor',{moduleId:'module-2',goal:'update-module'})
  }
}
const button = (name:RegExp) => screen.getByRole('button',{name})
beforeEach(() => {
  localStorage.clear()
  document.documentElement.lang='ru'
})

it('PW-05,13,14,15 keeps M3 separate from the instructor M2 across reloads', async()=>{
  const user = userEvent.setup()
  const first = render(<App initial={raw} initialProfile={profile}/>)
  await screen.findByText(/Только результаты обучения/i)
  expect(screen.getByText(/На проверке · 1/)).toBeVisible()
  expect(screen.queryByRole('button',{name:/Скачать|Ключ преподавателя/})).toBeNull()
  const mark = screen.getAllByRole('checkbox')[0]!
  await user.click(mark)
  expect(screen.getByText(/Выполнено 1\/2/)).toBeVisible()
  await user.click(button(/Профиль и смена роли/))
  await user.click(screen.getByRole('menuitemradio',{name:/Преподаватель/}))
  expect(screen.getByText(/Выполнено 0\/3/)).toBeVisible()
  await user.click(button(/Ключ преподавателя/))
  await user.click(screen.getAllByRole('checkbox')[0]!)
  first.unmount()
  render(<App initial={raw}/>)
  await screen.findByText(/Выполнено 1\/3/)
  expect(screen.getByRole('button',{name:/Сценарий защиты/,pressed:true})).toBeVisible()
  expect(button(/Ключ преподавателя/)).toHaveAttribute('aria-expanded','false')
  expect(loadStoredProfile()?.plans?.methodologist?.done).toEqual(['read'])
  await user.click(screen.getAllByRole('checkbox')[0]!)
  expect(screen.getByText(/Выполнено 0\/3/)).toBeVisible()
},15000)

it('PW-02,08 keeps an unfinished setup and supports cancel after skipping',async()=>{
  const user = userEvent.setup()
  render(<App initial={raw} initialProfile={{...profile,plans:{},onboardingCompleted:false}}/>)
  await user.click(await screen.findByRole('button',{name:/Пропустить/}))
  await user.click(button(/Настроить мой план/))
  await user.click(screen.getByRole('radio',{name:/Диспетчеризация/}))
  await user.click(button(/Изучить требования/))
  await user.click(button(/Вернуться к настройке/))
  expect(screen.getByRole('radio',{name:/Диспетчеризация/})).toHaveAttribute('aria-checked','true')
  expect(button(/Сформировать план/)).toBeDisabled()
  await user.click(button(/^Отмена$/))
  expect(button(/Настроить мой план/)).toBeVisible()
},15000)

it('PW-16 blocks stale editions until confirmed and restricts M3 to reading',async()=>{
  const user = userEvent.setup()
  const plan = {...profile.plans!.instructor!,snapshotKey:'other'}
  render(<App initial={raw} initialProfile={{...profile,role:'instructor',plans:{instructor:plan}}}/>)
  expect(await screen.findByText(/Проверьте выбор заново/)).toBeVisible()
  expect(screen.queryByRole('button',{name:/Ключ преподавателя/})).toBeNull()
  await user.click(screen.getByRole('radio',{name:/Диспетчеризация/}))
  const confirm = vi.spyOn(window,'confirm').mockReturnValue(true)
  try {
    await user.click(button(/Сформировать план/))
    expect(screen.queryByRole('button',{name:/Ключ преподавателя|Скачать/})).toBeNull()
    await user.click(screen.getByRole('checkbox'))
    expect(screen.getByText(/Результаты модуля просмотрены/)).toBeVisible()
    await user.click(button(/Профиль и смена роли/))
    await user.click(within(screen.getByRole('menu')).getByRole('menuitem',{name:/Выйти/}))
    expect(loadStoredProfile()).toBeNull()
    expect(screen.getByRole('button',{name:/Выбрать роль/})).toBeVisible()
  } finally { confirm.mockRestore() }
},15000)

it('PW-17 isolates damaged plans, legacy choices and demo writes',()=>{
  localStorage.setItem(PROFILE_STORAGE_KEY,JSON.stringify({...profile,plans:undefined,plan:{moduleId:'module-1',goal:'update-module'}}))
  expect(loadStoredProfile()?.needsReview).toBe(true)
  saveStoredProfile(profile)
  saveStoredProfile({...profile,name:'Demo',isDemo:true})
  expect(loadStoredProfile()?.name).toBe('Тест')
  const denied = vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('blocked')})
  try { expect(saveStoredProfile(profile)).toBe(false) } finally {denied.mockRestore()}
})
