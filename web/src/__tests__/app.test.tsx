import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import raw from '../../.generated/talap-snapshot.json?raw'
import {digest} from '../lib/snapshot-key'

import { createDemoProfile } from '../lib/user-profile'

const methodologist = createDemoProfile('methodologist', 'ru')

async function start(){
  const user=userEvent.setup()
  render(<App initial={raw} initialProfile={methodologist}/>)
  await screen.findByRole('heading',{name:'Регулировка приборов'})
  return user
}
const button=(name:RegExp)=>screen.getByRole('button',{name})
const nav=(name:RegExp)=>within(screen.getAllByRole('navigation')[0]!).getByRole('button',{name})
async function openProfileMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Профиль и смена роли/ }))
}
async function switchRole(user: ReturnType<typeof userEvent.setup>, roleName: RegExp) {
  await openProfileMenu(user)
  await user.click(screen.getByRole('menuitemradio', { name: roleName }))
}
async function openUploadFromMenu(user: ReturnType<typeof userEvent.setup>) {
  const headerBtn = screen.queryByRole('button', { name: /Загрузить JSON/ })
  if (headerBtn) {
    await user.click(headerBtn)
    return
  }
  await openProfileMenu(user)
  await user.click(screen.getByRole('menuitem', { name: /Загрузить JSON/ }))
}
function upload(text:string){
  const file=new File([text],'analysis.json',{type:'application/json'})
  Object.defineProperty(file,'text',{value:async()=>text})
  fireEvent.change(screen.getByLabelText(/Выбрать файл/),{target:{files:[file]}})
}
describe('Talap integrated report',()=>{
  beforeEach(()=>{
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    document.documentElement.lang='ru'
  })
  it('UX-01 opens the requested module without exporting a different proposal',async()=>{
    const user = await start()
    for(const [index, title] of [/Диспетчеризация/, /Промышленные контроллеры/, /Измерения в системах/].entries()){
      await user.click(screen.getAllByRole('button',{name:/^Открыть$/})[2-index]!)
      expect(screen.getByRole('heading',{name:title})).toBeVisible()
      if(index === 0){
        expect(screen.getByText(/Для этого модуля пока нет готовой правки/)).toBeVisible()
        expect(screen.queryByRole('button',{name:/Отчёт методисту|Открыть задание/})).toBeNull()
        expect(screen.queryByRole('heading',{name:/Регулировка приборов/})).toBeNull()
      }else{
        expect(button(/Отчёт методисту/)).toBeVisible()
        expect(screen.getByRole('heading',{name:index === 1 ? /Диагностика ПЛК/ : /Регулировка приборов/})).toBeVisible()
      }
      await user.click(nav(/Обзор и пробелы/))
    }
  })
  it('UX-06 both entry points show the same proposed edit', async () => {
    const user = await start()
    const links = screen.getAllByRole('button', { name: 'Посмотреть правку модуля' })
    expect(links).toHaveLength(1)
    for (const open of [() => button(/^Посмотреть правку модуля$/), () => nav(/Правка модуля/)]) {
      await user.click(open())
      expect(screen.getByRole('heading', { name: 'Регулировка приборов' })).toBeVisible()
      expect(screen.getByText(/Проект для обсуждения/)).toBeVisible()
      await user.click(nav(/Обзор и пробелы/))
    }
  })
  it('UX-02 targets evidence and returns to the same row and module', async () => {
    const user = await start()
    await user.click(button(/Открыть цитаты/))
    expect(screen.getByRole('dialog', { name: 'Регулировка приборов' })).toBeVisible()
    await user.keyboard('{Escape}')
    expect(button(/№2 · Регулировка приборов/)).toHaveFocus()
    const search = screen.getByPlaceholderText(/Поиск по названию/)
    await user.type(search, 'Проверка')
    expect(search).toHaveFocus()
    await user.click(button(/№1 · Проверка средств/))
    expect(screen.getByRole('dialog', { name: /Проверка средств/ })).toBeVisible()
    await user.keyboard('{Escape}')
    expect(button(/№1 · Проверка средств/)).toHaveFocus()
    expect(search).toHaveValue('Проверка')
    await user.click(button(/№1 · Проверка средств/))
    expect(screen.getByRole('dialog', { name: /Проверка средств/ })).toBeVisible()
    await user.keyboard('{Escape}')
    await user.click(nav(/Вернуться в кабинет методиста/))
    expect(button(/Открыть цитаты/)).toHaveFocus()
    await user.click(screen.getAllByRole('button',{name:/^Открыть$/})[2]!)
    const skill = screen.getAllByRole('button',{name:/Регулировка приборов/})[0]!
    await user.click(skill)
    expect(screen.getByRole('dialog', { name: 'Регулировка приборов' })).toBeVisible()
    await user.keyboard('{Escape}')
    await user.click(nav(/Вернуться к правке/))
    expect(screen.getByText(/Для этого модуля/)).toBeVisible()
    expect(document.activeElement?.id).toBe(skill.id)
  })
  it('INT-03,08,11 walks from rank 2 to sources and curriculum',async()=>{
    const user=await start()
    await user.click(button(/Открыть цитаты/))
    expect(screen.getByRole('dialog', { name: 'Регулировка приборов' })).toBeVisible()
    await user.click(button(/Открыть фрагмент · vac-004/))
    expect(screen.getAllByRole('dialog').at(-1)).toHaveTextContent('Корректировка показаний')
    await user.keyboard('{Escape}')
    expect(screen.getByRole('dialog', { name: 'Регулировка приборов' })).toBeVisible()
    await user.keyboard('{Escape}')
    expect(screen.getByRole('heading',{name:/Спрос работодателей/})).toBeVisible()
    await user.click(nav(/Вернуться в кабинет методиста/))
    await user.click(nav(/Правка модуля/))
    for(const name of [/Измерения в системах/,/Промышленные контроллеры/,/Диспетчеризация и регистрация/])
      expect(screen.getByRole('heading',{name})).toBeVisible()
    await switchRole(user, /Аналитик/)
    await user.click(nav(/Источники/))
    await user.click(screen.getAllByRole('button',{name:/Открыть запись/})[0]!)
    expect(screen.getByText(/Оригинальный текст/)).toBeVisible()
  },15000)
  it('INT-12,15,16,17 isolates teacher answers from print, clipboard and other tasks',async()=>{
    const user=await start()
    await user.click(button(/Открыть задание/))
    await user.click(screen.getAllByRole('checkbox')[0]!)
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked()
    await user.click(button(/Ключ преподавателя/))
    expect(document.body.textContent).toContain('−0,4')
    expect(document.querySelector('.talap-handout')).not.toHaveTextContent('−0,4')
    await user.click(button(/Копировать задание студенту/))
    expect(await navigator.clipboard.readText()).not.toContain('−0,4')
    await user.click(button(/Сценарий защиты/))
    expect(screen.getByText(/Нужно два подтверждённых/)).toBeVisible()
    expect(screen.getAllByRole('checkbox')[0]).not.toBeChecked()
    expect(document.body.textContent).not.toContain('−0,4')
    expect(screen.getByText(/troubleshoot, configure/)).toBeVisible()
    await user.click(button(/Ключ преподавателя/))
    expect(document.querySelector('.talap-handout')).not.toHaveTextContent('11→10')
    const print=vi.spyOn(window,'print').mockImplementation(()=>{})
    await user.click(button(/Печать/))
    expect(print).toHaveBeenCalledOnce()
    print.mockRestore()
  })
  it('UX-07 downloads only the student copy and offers it if clipboard access fails',async()=>{
    const user = await start()
    await user.click(button(/Открыть задание/))
    const blobs: Blob[] = []
    const create = vi.fn((blob: Blob) => { blobs.push(blob); return 'blob:student' })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const copy = vi.spyOn(navigator.clipboard,'writeText').mockRejectedValue(new Error('denied'))
    const revoke = URL.revokeObjectURL
    const original = URL.createObjectURL
    URL.revokeObjectURL = vi.fn()
    URL.createObjectURL = create
    try {
      for (const answer of ['−0,4','11→10']) {
        if (answer === '11→10') await user.click(button(/Сценарий защиты/))
        await user.click(button(/Ключ преподавателя/))
        await user.click(button(/Скачать задание студенту/))
        await user.click(button(/Копировать задание студенту/))
        const fallback = screen.getByRole('textbox',{name:/Задание студенту/}) as HTMLTextAreaElement
        const text = await new Promise<string>((done,fail) => {
          const reader = new FileReader()
          reader.onload = () => done(String(reader.result))
          reader.onerror = fail
          reader.readAsText(blobs.at(-1)!)
        })
        expect(text).toBe(fallback.value)
        expect(text).toContain('Задание студенту')
        expect(text).not.toContain(answer)
      }
      expect(click).toHaveBeenCalledTimes(2)
    } finally {
      click.mockRestore()
      copy.mockRestore()
      URL.createObjectURL = original
      URL.revokeObjectURL = revoke
    }
  })
  it('INT-22 switches theme and locale while preserving original quotes',async()=>{
    const user=await start()
    await user.click(button(/Переключить на светлую тему/))
    expect(localStorage.getItem('talap-color-scheme')).toBe('light')
    await user.click(button(/Переключить на тёмную тему/))
    expect(localStorage.getItem('talap-color-scheme')).toBe('dark')
    await user.click(button(/Сценарий защиты/))
    await user.click(screen.getByRole('button',{name:'KZ'}))
    expect(document.documentElement.lang).toBe('kk')
    expect(screen.getByText(/диагностика, обеспечение надежной/)).toBeVisible()
    expect(screen.getByText(/troubleshoot, configure/)).toBeVisible()
  })
  it('INT-19..21 recovers from malformed import and isolates evidence-only data',async()=>{
    const user=await start()
    await openUploadFromMenu(user)
    upload('{bad')
    expect(await screen.findByRole('alert')).toHaveTextContent(/Не удалось применить файл/)
    const e=JSON.parse(raw).evidence
    e.vacancies[0].title='<img src=x onerror=alert(1)>'
    upload(JSON.stringify(e))
    await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByText(/<img src=x/)).toBeInTheDocument()
    expect(document.querySelector('img[src="x"]')).toBeNull()
    await openProfileMenu(user)
    expect(screen.queryByRole('menuitemradio',{name:/Преподаватель/})).toBeNull()
    expect(screen.queryByRole('menuitemradio',{name:/Методист/})).toBeNull()
    await user.keyboard('{Escape}')
    await user.click(button(/Вернуть исходные/))
    expect(screen.getByRole('heading',{name:'Регулировка приборов'})).toBeVisible()
  })
  it('INT-19 switches a valid release and clears the old task',async()=>{
    const user=await start()
    await user.click(button(/Открыть задание/))
    await user.click(screen.getAllByRole('checkbox')[0]!)
    await openUploadFromMenu(user)
    const other=JSON.parse(raw)
    delete other.meta.snapshotKey
    other.meta.edition='test'
    other.meta.snapshotKey=await digest(other)
    upload(JSON.stringify(other))
    expect(await screen.findByText(/Загруженный JSON/)).toBeInTheDocument()
    await user.click(button(/Открыть задание/))
    expect(screen.getAllByRole('checkbox')[0]).not.toBeChecked()
  })
})
