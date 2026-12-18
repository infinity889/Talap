import { Check, Copy, Download, Printer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { defenseLabel, download, handout, resolve, skippedReason } from '../../lib/materials'
import type { Mode, Student, Teacher } from '../../types/analysis'
import type { TalapSnapshot } from '../../types/talap'
import { HatchedBar } from '../shared/hatched-bar'
import { PublisherRoleBadge, VacancyStatusBadge } from '../shared/origin-badges'
import { SourceButton } from '../shared/source-dialog'
import { Button, Card } from '../ui/primitives'

interface InstructorStandViewProps {
  readonly snapshot: TalapSnapshot
  readonly selectedConceptId: string | null
  readonly mode?: Mode
  readonly onSelectConcept: (conceptId: string, mode: Mode) => void
}

function StandTaskBody({
  task,
  teacher,
  moduleTitle,
  statusBadge,
  skippedLines,
  evidenceQuotes
}: {
  readonly task: Student
  readonly teacher: Teacher
  readonly moduleTitle?: string
  readonly statusBadge?: string | null
  readonly skippedLines: readonly string[]
  readonly evidenceQuotes: readonly {
    readonly evidenceId: string
    readonly employer: string
    readonly status: 'active' | 'archived' | 'suspended'
    readonly publisherRole: 'direct' | 'agency' | 'unknown'
    readonly quote: string
    readonly fact: Parameters<typeof SourceButton>[0]['fact']
  }[]
}) {
  const { t } = useI18n()
  const [checked, setChecked] = useState<number[]>([])
  const [reveal, setReveal] = useState(false)
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const totalCriteria = task.steps.length
  const progressPct = totalCriteria > 0 ? (checked.length / totalCriteria) * 100 : 0
  const md = handout(task, checked, t)

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [])

  const [notice, setNotice] = useState('')
  const handleDownload = () => {
    try {
      download(md, 'talap-student.md')
      setNotice(t.workflow.ready)
    } catch {
      setNotice(t.workflow.failed)
    }
  }
  function printTask() {
    try {
      window.print()
      setNotice(t.workflow.requested)
    } catch {
      setNotice(t.workflow.failed)
    }
  }
  const handleCopy = async () => {
    setNotice('')
    try {
      await navigator.clipboard.writeText(md)
      setFallback(false)
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 1600)
    } catch {
      setFallback(true)
    }
  }

  return (
    <>
      <div className="space-y-5">
        {/* Deep Teal Header Banner with Scenario & Deliverable */}
        <section className="rounded-[24px] bg-[var(--surface-featured)] p-5 sm:p-6 text-white [box-shadow:var(--shadow-card)] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              {moduleTitle && <p className="text-xs text-white/80 font-medium">{moduleTitle}</p>}
              <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] leading-snug">
                {task.goal}
              </h2>
            </div>
            {statusBadge && (
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                {statusBadge}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-2xl bg-[var(--surface-card)] text-[var(--text-primary)] p-4 space-y-1.5">
              <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                {t.recommendation.scenarioLabel}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{task.initial}</p>
            </div>

            <div className="rounded-2xl bg-[var(--surface-card)] text-[var(--text-primary)] p-4 space-y-1.5">
              <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                {t.recommendation.artifactLabel}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {task.deliverable}
              </p>
            </div>
          </div>
        </section>

        {/* Export & Print Bar (Student Handout Only) */}
        <div id="work-give" className="no-print flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="ink" size="sm" className="max-w-full whitespace-normal min-h-8 h-auto py-1.5" onClick={printTask}>
              <Printer className="h-3.5 w-3.5" />
              <span>{t.recommendation.printCard}</span>
            </Button>
            <Button variant="outline" size="sm" className="max-w-full whitespace-normal min-h-8 h-auto py-1.5" onClick={handleCopy}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t.recommendation.copied : t.recommendation.copyMarkdown}</span>
            </Button>
            <Button variant="outline" size="sm" className="max-w-full whitespace-normal min-h-8 h-auto py-1.5" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" />
              <span>{t.recommendation.downloadMarkdown}</span>
            </Button>
          </div>
          <span className="text-xs text-[var(--text-muted)]">{t.integration.studentOnly}</span>
        </div>

        {notice && <p role="status" className="no-print text-sm">{notice}</p>}
        {fallback && (
          <textarea
            readOnly
            value={md}
            onFocus={(e) => e.currentTarget.select()}
            aria-label={t.integration.student}
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-3 text-xs font-mono-data"
          />
        )}

        {/* Unified Interactive Steps & Checklist + Equipment/Rubric */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <Card id="work-check" className="xl:col-span-7 overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.recommendation.stepsLabel}
                </h3>
                <span className="text-xs font-mono-data tabular-nums text-[var(--text-secondary)]">
                  {t.recommendation.checklistProgress}: {checked.length}/{totalCriteria}
                </span>
              </div>
              <HatchedBar percent={progressPct} height="sm" />
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {task.steps.map((step, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-3 px-5 py-3.5 text-sm leading-relaxed text-[var(--text-primary)] cursor-pointer hover:bg-[var(--surface-subtle)]/50 transition-colors"
                >
                  <input
                    type="checkbox"
                    className="mt-1 accent-[var(--accent)]"
                    checked={checked.includes(idx)}
                    onChange={() =>
                      setChecked((list) =>
                        list.includes(idx) ? list.filter((n) => n !== idx) : [...list, idx]
                      )
                    }
                  />
                  <span className="font-mono-data text-xs text-[var(--text-muted)] mt-0.5 shrink-0">
                    {idx + 1}.
                  </span>
                  <span>{step}</span>
                </label>
              ))}
            </div>
          </Card>

          <Card id="work-equipment" className="xl:col-span-5 p-5 space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                {t.recommendation.equipmentLabel}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {task.equipment.map((eq, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                  >
                    {eq}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-1.5 text-xs">
              <h3 className="font-semibold text-[var(--text-primary)]">{t.integration.rubric}</h3>
              <p className="leading-relaxed text-[var(--text-secondary)]">{task.criterion}</p>
              <p className="leading-relaxed text-[var(--text-primary)] font-medium">{task.pass}</p>
            </div>
          </Card>
        </div>

        {/* Isolated Teacher Answer Key */}
        <div className="no-print space-y-3">
          <Button
            variant="outline"
            size="sm"
            aria-expanded={reveal}
            onClick={() => setReveal((x) => !x)}
          >
            {t.integration.teacher}
          </Button>

          {reveal && (
            <Card className="p-5 space-y-2.5 text-sm border-[var(--border-strong)]" lang="ru">
              <strong className="font-semibold text-[var(--text-primary)]">{teacher.setup}</strong>
              <p className="leading-relaxed text-[var(--text-secondary)]">{teacher.solution}</p>
              <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--text-primary)]">
                {teacher.checks.map((c) => (
                  <li key={c.field}>{c.rule}</li>
                ))}
              </ul>
              <p className="text-xs text-[var(--status-covered-text)]">{teacher.pass}</p>
              <p className="text-xs text-[var(--status-gap-text)]">{teacher.failure}</p>
            </Card>
          )}
        </div>

        {/* Context & Verbatim Quotes */}
        {(skippedLines.length > 0 || evidenceQuotes.length > 0) && (
          <Card className="p-5 space-y-4 no-print">
            {skippedLines.length > 0 && (
              <div className="space-y-1 text-xs text-[var(--text-muted)]">
                {skippedLines.map((line, idx) => (
                  <p key={idx}>{line}</p>
                ))}
              </div>
            )}

            {evidenceQuotes.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t.demand.detailVacancyQuotes}
                </h3>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {evidenceQuotes.map((q) => (
                    <article key={q.evidenceId} className="py-3 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-sm font-semibold text-[var(--text-primary)]">
                          {q.employer}
                        </strong>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <VacancyStatusBadge status={q.status} />
                          <PublisherRoleBadge role={q.publisherRole} />
                        </div>
                      </div>
                      <blockquote className="border-l-2 border-[var(--border-strong)] pl-3 text-sm leading-relaxed text-[var(--text-primary)]">
                        {q.quote}
                      </blockquote>
                      <SourceButton fact={q.fact} />
                    </article>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}
      </div>

      {createPortal(
        <article className="talap-handout">
          <h1>{task.goal}</h1>
          <p>{task.initial}</p>
          <h2>{t.recommendation.equipmentLabel}</h2>
          <p>{task.equipment.join(' · ')}</p>
          <h2>{t.recommendation.stepsLabel}</h2>
          {task.steps.map((step, i) => (
            <p key={i}>
              {checked.includes(i) ? '☑' : '☐'} {step}
            </p>
          ))}
          <h2>{t.recommendation.artifactLabel}</h2>
          <p>{task.deliverable}</p>
          <h2>{t.integration.rubric}</h2>
          <p>{task.criterion}</p>
          <p>{task.pass}</p>
        </article>,
        document.body
      )}
    </>
  )
}

export function InstructorStandView({
  snapshot,
  selectedConceptId: id,
  mode = 'automatic',
  onSelectConcept
}: InstructorStandViewProps) {
  const { t } = useI18n()
  const i = t.integration
  const index = snapshot.analysis!
  const pack = index.pack
  const { selection, manual, defense, teacher } = pack.recommendation
  const card = resolve(pack, mode, id)
  const concept = id ? index.skills.get(id) : null
  const skill = selection.considered.find((x) => x.conceptId === id)
  const task = card?.status === 'ready' ? card.student : null
  const key = teacher[mode]

  const routes: { type: Mode; label: string; subtitle?: string; target: string }[] = [
    {
      type: 'automatic',
      label: i.priority,
      subtitle: pack.recommendation.card?.label,
      target: selection.conceptId ?? ''
    },
    {
      type: 'defense',
      label: i.defense,
      subtitle: defense.card?.label,
      target: defense.conceptId
    }
  ]
  if (manual) {
    routes.push({
      type: 'manual',
      label: i.manual,
      subtitle: manual.card?.label,
      target: manual.card?.conceptId ?? ''
    })
  }

  const statusText =
    mode === 'defense'
      ? defenseLabel(pack, t)
      : mode === 'manual' && !card
        ? manual?.status === 'stale'
          ? i.stale
          : i.conflict
        : null

  const skippedLines =
    mode === 'automatic' && card
      ? selection.considered
          .filter((s) => s.rank && s.rank < (skill?.rank ?? 0))
          .map((s) => skippedReason(s, t))
      : []

  const evidenceQuotes =
    card?.evidence.quotes.map((q) => {
      const v = snapshot.vacancies.find((vac) => vac.id === q.sourceId)!
      return {
        evidenceId: q.evidenceId,
        employer: v.employer,
        status: v.status,
        publisherRole: v.publisherRole,
        quote: q.quote,
        fact: q
      }
    }) ?? []

  const moduleTitle = card?.place.moduleId ? index.modules.get(card.place.moduleId)?.title : undefined
  return (
    <div className="space-y-4">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN (4 cols): Stand Task Selector */}
      <Card className="lg:col-span-4 p-5 space-y-4 no-print">
        <div>
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">
            {t.roles.tabStandTasks}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t.roles.instructorHint}</p>
        </div>

        <div className="space-y-2" role="group" aria-label={t.roles.selectTask}>
          {routes.map((r) => {
            const active = mode === r.type && r.target === (id ?? '')
            return (
              <button
                key={r.type}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectConcept(r.target, r.type)}
                className={cn(
                  'w-full rounded-xl p-3.5 text-left transition-colors cursor-pointer border space-y-1',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                )}
              >
                <div className="text-sm font-semibold">{r.label}</div>
                {r.subtitle && (
                  <div className="text-xs text-[var(--text-secondary)]">{r.subtitle}</div>
                )}
              </button>
            )
          })}
        </div>
      </Card>

      {/* RIGHT COLUMN (8 cols): Active Stand Task or Honest Unavailability State */}
      <div className="lg:col-span-8 min-w-0">
        {card && task && key ? (
          <StandTaskBody
            key={[mode, id, card.variant, card.version].join('/')}
            task={task}
            teacher={key}
            moduleTitle={moduleTitle}
            statusBadge={statusText}
            skippedLines={skippedLines}
            evidenceQuotes={evidenceQuotes}
          />
        ) : (
          <Card className="p-6 space-y-3">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {card?.label ?? concept?.label ?? statusText ?? i.none}
            </h2>
            {card && (
              <p className="text-sm text-[var(--text-secondary)]">
                <strong className="font-medium text-[var(--text-primary)]">
                  {card.status === 'choose-module'
                    ? i.choose
                    : card.status === 'ready'
                      ? i.ready
                      : t.statuses[card.status]}
                  :
                </strong>{' '}
                {card.reason}
              </p>
            )}
            {!card && concept && (
              <p className="text-sm text-[var(--text-secondary)]">
                {i.unavailable}
                {skill?.holds.length ? ` · ${skill.holds.join(', ')}` : ''}
              </p>
            )}
            {mode === 'manual' &&
              manual?.conflicts?.map((d, n) => (
                <p key={n} className="text-xs text-[var(--status-gap-text)]">
                  {d.author} · {d.reason} · {d.date} · {d.moduleId}
                </p>
              ))}
            {(card?.status === 'choose-module' || !card) &&
              concept?.options &&
              concept.options.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                  {concept.options.map((o) => (
                    <div key={o.moduleId} className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      <strong className="font-medium text-[var(--text-primary)]">
                        {index.modules.get(o.moduleId)?.title}
                      </strong>{' '}
                      · {o.basis.map((b) => b.reason).join(' ')}
                    </div>
                  ))}
                </div>
              )}
          </Card>
        )}
      </div>
    </div>
    </div>
  )
}
