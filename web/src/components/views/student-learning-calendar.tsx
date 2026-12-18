import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Sparkles,
  Trash2,
  Wrench
} from 'lucide-react'
import { type FormEvent, useMemo, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { toLocalIsoDate, type StudyCalendarEvent } from '../../lib/student-tutor'
import { Badge, Button, Card } from '../ui/primitives'

interface StudentLearningCalendarProps {
  readonly events: readonly StudyCalendarEvent[]
  readonly doneStepIds: readonly string[]
  readonly onToggleStep: (stepId: string) => void
  readonly onAddEvent: (date: string, title: string, time?: string) => void
  readonly onToggleCustomEvent: (eventId: string) => void
  readonly onDeleteEvent: (eventId: string) => void
  readonly onOpenStandTask?: (conceptId: string) => void
  readonly onAskAi?: (prompt: string, moduleId?: string) => void
}

const WEEKDAYS_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const
const WEEKDAYS_KK = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жк'] as const

const MONTHS_RU = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь'
] as const

const MONTHS_RU_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря'
] as const

const MONTHS_KK = [
  'Қаңтар',
  'Ақпан',
  'Наурыз',
  'Сәуір',
  'Мамыр',
  'Маусым',
  'Шілде',
  'Тамыз',
  'Қыркүйек',
  'Қазан',
  'Қараша',
  'Желтоқсан'
] as const

function formatSelectedHeading(isoDate: string, locale: 'ru' | 'kk'): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) return isoDate
  const year = Number(match[1])
  const monthIdx = Number(match[2]) - 1
  const day = Number(match[3])
  const monthName =
    locale === 'kk'
      ? (MONTHS_KK[monthIdx] ?? '').toLowerCase()
      : (MONTHS_RU_GENITIVE[monthIdx] ?? '')
  return `${day} ${monthName} ${year}`
}

export function StudentLearningCalendar({
  events,
  doneStepIds,
  onToggleStep,
  onAddEvent,
  onToggleCustomEvent,
  onDeleteEvent,
  onOpenStandTask,
  onAskAi
}: StudentLearningCalendarProps) {
  const { locale, t } = useI18n()
  const sl = t.studentLearning
  const todayIso = useMemo(() => toLocalIsoDate(new Date()), [])

  const [viewYear, setViewYear] = useState(() => new Date().getFullYear())
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth())
  const [selectedDate, setSelectedDate] = useState(todayIso)
  const [newTitle, setNewTitle] = useState('')
  const [newTime, setNewTime] = useState('16:00')

  const doneSet = useMemo(() => new Set(doneStepIds), [doneStepIds])

  const eventsByDate = useMemo(() => {
    const map = new Map<string, StudyCalendarEvent[]>()
    for (const ev of events) {
      const list = map.get(ev.date) ?? []
      list.push(ev)
      map.set(ev.date, list)
    }
    return map
  }, [events])

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1)
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    // Convert JS Sunday=0..Saturday=6 to Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7
    const totalSlots = Math.ceil((startOffset + daysInMonth) / 7) * 7
    const cells: {
      readonly iso: string
      readonly day: number
      readonly inMonth: boolean
    }[] = []

    for (let i = 0; i < totalSlots; i++) {
      const d = new Date(viewYear, viewMonth, i - startOffset + 1)
      cells.push({
        iso: toLocalIsoDate(d),
        day: d.getDate(),
        inMonth: d.getMonth() === viewMonth
      })
    }
    return cells
  }, [viewYear, viewMonth])

  const selectedEvents = eventsByDate.get(selectedDate) ?? []
  const weekdays = locale === 'kk' ? WEEKDAYS_KK : WEEKDAYS_RU
  const monthLabel = `${(locale === 'kk' ? MONTHS_KK : MONTHS_RU)[viewMonth]} ${viewYear}`

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  function goToday() {
    const now = new Date()
    setViewYear(now.getFullYear())
    setViewMonth(now.getMonth())
    setSelectedDate(toLocalIsoDate(now))
  }

  function handleAddSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = newTitle.trim()
    if (!trimmed) return
    onAddEvent(selectedDate, trimmed, newTime.trim() || undefined)
    setNewTitle('')
  }

  function isEventDone(ev: StudyCalendarEvent): boolean {
    if (ev.stepId) return doneSet.has(ev.stepId)
    return Boolean(ev.customDone)
  }

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-primary)] shrink-0">
            <CalendarIcon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
              {sl.calendarTitle}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">{sl.calendarSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={goToday}>
            {sl.calendarToday}
          </Button>
          <div className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-0.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label={sl.calendarPrevMonth}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-2.5 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label={sl.calendarNextMonth}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid + Day Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Month Grid */}
        <div className="lg:col-span-7 space-y-2">
          <div className="grid grid-cols-7 gap-1 text-center">
            {weekdays.map((day) => (
              <div
                key={day}
                className="py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1" role="grid" aria-label={sl.calendarTitle}>
            {calendarCells.map((cell) => {
              const dayEvents = eventsByDate.get(cell.iso) ?? []
              const isSelected = cell.iso === selectedDate
              const isToday = cell.iso === todayIso
              const allDone = dayEvents.length > 0 && dayEvents.every(isEventDone)

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(cell.iso)
                    if (!cell.inMonth) {
                      const [y, m] = cell.iso.split('-').map(Number)
                      if (y && m) {
                        setViewYear(y)
                        setViewMonth(m - 1)
                      }
                    }
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${formatSelectedHeading(cell.iso, locale)}${
                    dayEvents.length > 0 ? `, ${dayEvents.length}` : ''
                  }`}
                  className={cn(
                    'relative flex flex-col items-center justify-between rounded-xl p-1.5 min-h-[46px] text-xs transition-colors cursor-pointer border',
                    isSelected
                      ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] border-[var(--ink-pill)] font-semibold'
                      : isToday
                        ? 'bg-[var(--surface-sky)] text-[var(--text-primary)] border-[var(--border-strong)] font-semibold'
                        : cell.inMonth
                          ? 'bg-[var(--surface-canvas)]/70 text-[var(--text-primary)] border-transparent hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]/70'
                          : 'bg-transparent text-[var(--text-muted)]/55 border-transparent hover:bg-[var(--surface-subtle)]/40'
                  )}
                >
                  <span className="font-mono-data leading-none pt-0.5">{cell.day}</span>
                  <span className="flex items-center gap-0.5 h-2" aria-hidden="true">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const done = isEventDone(ev)
                      return (
                        <span
                          key={ev.id}
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isSelected
                              ? done
                                ? 'bg-[var(--status-covered-dot)]'
                                : 'bg-[var(--ink-pill-foreground)]/85'
                              : done || allDone
                                ? 'bg-[var(--status-covered-dot)]'
                                : ev.kind === 'stand'
                                  ? 'bg-[var(--status-partial-dot)]'
                                  : 'bg-[var(--accent)]'
                          )}
                        />
                      )
                    })}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Selected Day Agenda & Quick Add */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/75 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--text-muted)]">
                {sl.calendarSelectedDay}
              </p>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {formatSelectedHeading(selectedDate, locale)}
              </h3>
            </div>
            <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono-data text-xs font-semibold text-[var(--text-secondary)]">
              {selectedEvents.length}
            </span>
          </div>

          {selectedEvents.length === 0 ? (
            <p className="text-xs leading-relaxed text-[var(--text-muted)] py-2">
              {sl.calendarNoEvents}
            </p>
          ) : (
            <ul className="space-y-2.5">
              {selectedEvents.map((ev) => {
                const done = isEventDone(ev)
                const kindLabel =
                  ev.kind === 'plan'
                    ? sl.calendarTypePlan
                    : ev.kind === 'stand'
                      ? sl.calendarTypeStand
                      : sl.calendarTypeCustom

                return (
                  <li
                    key={ev.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        {(ev.stepId || ev.kind === 'custom') && (
                          <input
                            type="checkbox"
                            checked={done}
                            aria-label={`${sl.calendarDoneLabel} · ${ev.title}`}
                            onChange={() => {
                              if (ev.stepId) onToggleStep(ev.stepId)
                              else onToggleCustomEvent(ev.id)
                            }}
                            className="mt-0.5 accent-[var(--accent)] cursor-pointer shrink-0"
                          />
                        )}
                        <div className="min-w-0 space-y-1">
                          <p
                            className={cn(
                              'text-xs font-semibold leading-snug',
                              done
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            )}
                          >
                            {ev.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              tone={
                                done
                                  ? 'covered'
                                  : ev.kind === 'stand'
                                    ? 'partial'
                                    : ev.kind === 'plan'
                                      ? 'accent'
                                      : 'neutral'
                              }
                            >
                              {done && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                              <span>{kindLabel}</span>
                            </Badge>
                            {ev.time && (
                              <span className="inline-flex items-center gap-1 font-mono-data text-[11px] text-[var(--text-muted)]">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {ev.time}
                              </span>
                            )}
                          </div>
                          {ev.moduleTitle && (
                            <p className="text-[11px] text-[var(--text-muted)] truncate">
                              {ev.moduleTitle}
                            </p>
                          )}
                        </div>
                      </div>

                      {ev.kind === 'custom' && (
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(ev.id)}
                          aria-label={`${sl.calendarDeleteEvent}: ${ev.title}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--status-gap-text)] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {(ev.kind === 'stand' || ev.kind === 'plan') && (
                      <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[var(--border-subtle)]">
                        {ev.kind === 'stand' && ev.conceptId && onOpenStandTask && (
                          <button
                            type="button"
                            onClick={() => onOpenStandTask(ev.conceptId!)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                          >
                            <Wrench className="h-3 w-3" aria-hidden="true" />
                            <span>{sl.openStandCard}</span>
                          </button>
                        )}
                        {onAskAi && (
                          <button
                            type="button"
                            onClick={() =>
                              onAskAi(
                                locale === 'kk'
                                  ? `Маған «${ev.title}» тақырыбына қалай дайындалу керектігін түсіндір`
                                  : `Помоги подготовиться к занятию: «${ev.title}»`,
                                ev.moduleId
                              )
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            <span>{sl.askAiAboutStep}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {/* Add Custom Study Session Form */}
          <form
            onSubmit={handleAddSubmit}
            className="pt-3 border-t border-[var(--border-subtle)] space-y-2"
          >
            <label
              htmlFor="talap-calendar-event-title"
              className="block text-[11px] font-semibold text-[var(--text-secondary)]"
            >
              {sl.calendarAddTitle}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="talap-calendar-event-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={sl.calendarEventPlaceholder}
                className="h-8 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <input
                type="time"
                aria-label={sl.calendarTimePlaceholder}
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="h-8 w-[84px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 text-xs font-mono-data text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none shrink-0"
              />
              <Button type="submit" variant="ink" size="sm" className="h-8 px-2.5 shrink-0">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">{sl.calendarAddButton}</span>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Card>
  )
}
