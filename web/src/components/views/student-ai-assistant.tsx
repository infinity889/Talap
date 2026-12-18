import {
  ArrowRight,
  ChevronDown,
  Folder,
  GitBranch,
  MoreVertical,
  PanelRightClose,
  Plus,
  Search,
  Sparkles,
  X
} from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import type { ResumePlanResult } from '../../lib/resume-plan'
import {
  askStudentTutor,
  checkStudentTutorHealth,
  DEFAULT_CHAT_ENDPOINT,
  warmupStudentTutorAi,
  type TutorMessage
} from '../../lib/student-tutor'
import type { TalapSnapshot, UserProfile } from '../../types/talap'

export interface ExternalTutorPrompt {
  readonly id: number
  readonly text: string
  readonly moduleId?: string
}

interface StudentAiAssistantProps {
  readonly snapshot: TalapSnapshot
  readonly userProfile: UserProfile
  readonly plan: ResumePlanResult
  readonly doneStepIds: readonly string[]
  readonly open: boolean
  readonly onClose: () => void
  readonly externalPrompt?: ExternalTutorPrompt | null
  readonly onInspectConcept?: (conceptId: string) => void
}

function firstNameOf(fullName: string): string {
  const trimmed = fullName.trim()
  if (!trimmed) return 'Студент'
  const first = trimmed.split(/\s+/)[0] ?? trimmed
  return first.replace(/\(.*$/, '').trim() || trimmed
}

function currentTimeLabel(): string {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export function StudentAiAssistant({
  snapshot,
  userProfile,
  plan,
  doneStepIds,
  open,
  onClose,
  externalPrompt,
  onInspectConcept
}: StudentAiAssistantProps) {
  const { locale, t } = useI18n()
  const sl = t.studentLearning
  const inputId = useId()
  const searchId = useId()

  const [messages, setMessages] = useState<TutorMessage[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [contextModuleId, setContextModuleId] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [quickMenuOpen, setQuickMenuOpen] = useState(false)
  const [lastMode, setLastMode] = useState<'ai' | 'local'>('local')
  const [lastProvider, setLastProvider] = useState<string | undefined>(undefined)

  const scrollEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastHandledPromptId = useRef<number | null>(null)

  const chatEndpoint =
    (import.meta.env.VITE_AI_CHAT_URL as string | undefined) ?? DEFAULT_CHAT_ENDPOINT

  useEffect(() => {
    if (!open || !chatEndpoint) return
    let cancelled = false
    void checkStudentTutorHealth(chatEndpoint).then((health) => {
      if (cancelled) return
      if (health.available) {
        setLastMode('ai')
        setLastProvider(health.providerLabel)
        void warmupStudentTutorAi({
          snapshot,
          plan,
          doneIds: doneStepIds,
          locale,
          contextModuleId,
          endpoint: chatEndpoint
        })
      }
    })
    return () => {
      cancelled = true
    }
  }, [open, chatEndpoint, snapshot, plan, doneStepIds, locale, contextModuleId])

  const quickSuggestions = useMemo(
    () => [
      { id: 'explain', label: sl.aiQuickExplain },
      { id: 'schedule', label: sl.aiQuickSchedule },
      { id: 'stand', label: sl.aiQuickStand },
      { id: 'quiz', label: sl.aiQuickQuiz }
    ],
    [sl]
  )

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return messages
    return messages.filter((m) => m.text.toLowerCase().includes(q))
  }, [messages, searchQuery])

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [messages.length, sending, streamingText])

  async function submitQuestion(text: string, overrideModuleId?: string | null) {
    const trimmed = text.trim()
    if (!trimmed || sending) return

    const activeModId = overrideModuleId !== undefined ? overrideModuleId : contextModuleId
    const userMsg: TutorMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      text: trimmed,
      timestamp: currentTimeLabel()
    }

    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    setDraft('')
    setQuickMenuOpen(false)
    setStreamingText('')
    setSending(true)

    try {
      const reply = await askStudentTutor({
        question: trimmed,
        history: nextHistory,
        snapshot,
        plan,
        doneIds: doneStepIds,
        locale,
        contextModuleId: activeModId,
        endpoint: chatEndpoint,
        onDelta: (partial, provider) => {
          setStreamingText(partial)
          if (provider) {
            setLastMode('ai')
            setLastProvider(provider)
          }
        }
      })
      setLastMode(reply.mode)
      setLastProvider(reply.providerLabel)
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          text: reply.text,
          timestamp: currentTimeLabel(),
          mode: reply.mode,
          providerLabel: reply.providerLabel,
          relatedConceptId: reply.relatedConceptId
        }
      ])
    } finally {
      setStreamingText('')
      setSending(false)
    }
  }

  useEffect(() => {
    if (!externalPrompt || externalPrompt.id === lastHandledPromptId.current) return
    lastHandledPromptId.current = externalPrompt.id
    if (externalPrompt.moduleId) {
      setContextModuleId(externalPrompt.moduleId)
    }
    void submitQuestion(externalPrompt.text, externalPrompt.moduleId ?? contextModuleId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt])

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault()
    void submitQuestion(draft)
  }

  function handleTextareaKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void submitQuestion(draft)
    }
  }

  function handleNewChat() {
    setMessages([])
    setDraft('')
    setSearchQuery('')
    setSearchOpen(false)
    setQuickMenuOpen(false)
    textareaRef.current?.focus()
  }

  function cycleContextModule() {
    const ids: (string | null)[] = [null, ...snapshot.modules.map((m) => m.id)]
    const idx = ids.indexOf(contextModuleId)
    const next = ids[(idx + 1) % ids.length] ?? null
    setContextModuleId(next)
  }

  const activeModuleIndex = contextModuleId
    ? snapshot.modules.findIndex((m) => m.id === contextModuleId)
    : -1
  const activeModule = activeModuleIndex >= 0 ? snapshot.modules[activeModuleIndex] : null
  const contextLabel = activeModule
    ? `M${activeModuleIndex + 1} · ${activeModule.title}`
    : `${t.brand.name} · ${sl.aiContextAll}`

  const goalBadge =
    plan.targetGoal === 'practice' ? t.resumePlan.targetPractice : t.resumePlan.targetInternship

  if (!open) return null

  return (
    <aside
      aria-label={sl.aiPanelTitle}
      className={cn(
        'flex flex-col rounded-[24px] border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] [box-shadow:var(--shadow-card)] overflow-hidden',
        'h-[calc(100dvh-8.25rem)] min-h-[480px] max-h-[780px]'
      )}
    >
      {/* Top Minimal Utility Bar (Photo 2 structure in Talap Monochrome) */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--surface-card)] shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            aria-label={sl.aiToggleClose}
            title={sl.aiToggleClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <PanelRightClose className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={sl.aiSearchPlaceholder}
            aria-pressed={searchOpen}
            className={cn(
              'inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors cursor-pointer',
              searchOpen
                ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
            )}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <span className="text-xs font-semibold tracking-[-0.01em] text-[var(--text-secondary)] truncate">
          {sl.aiPanelTitle}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setQuickMenuOpen((v) => !v)}
            aria-label={sl.aiContextScopeLabel}
            aria-expanded={quickMenuOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <MoreVertical className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNewChat}
            aria-label={sl.aiNewChat}
            title={sl.aiNewChat}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Optional Message Search Bar */}
      {searchOpen && (
        <div className="px-3.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 flex items-center gap-2 shrink-0">
          <label htmlFor={searchId} className="sr-only">
            {sl.aiSearchPlaceholder}
          </label>
          <input
            id={searchId}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={sl.aiSearchPlaceholder}
            className="h-7 min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.resumePlan.clearResume}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Center Body: Welcome Empty State OR Message Stream */}
      <div
        className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 space-y-4"
        style={{ scrollbarGutter: 'stable' }}
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-3 py-6 space-y-5">
            {/* Subtle Monochrome Emblem (evoking Photo 2's quiet centered mark) */}
            <div
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-muted)]"
            >
              <svg className="h-8 w-8" viewBox="0 0 36 36" fill="none">
                <path
                  d="M8 27C11.2 18.5 14.4 9 18 9C21.6 9 24.8 18.5 28 27C25.2 24.4 21.8 22.8 18 22.8C14.2 22.8 10.8 24.4 8 27Z"
                  fill="currentColor"
                  fillOpacity="0.28"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="space-y-1 max-w-[26ch]">
              <p className="text-lg font-semibold leading-snug tracking-[-0.02em] text-[var(--text-primary)]">
                {sl.aiWelcomePrefix} {firstNameOf(userProfile.name)}.
              </p>
              <p className="text-base font-medium leading-snug text-[var(--text-secondary)]">
                {sl.aiWelcomePrompt}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {quickSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void submitQuestion(item.label)}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]/60 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5" aria-live="polite">
            {filteredMessages.map((msg) => {
              const isUser = msg.role === 'user'
              return (
                <div
                  key={msg.id}
                  className={cn('flex flex-col gap-1', isUser ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line',
                      isUser
                        ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] rounded-br-md'
                        : 'border border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--text-primary)] rounded-bl-md'
                    )}
                  >
                    {msg.text}
                    {!isUser && msg.relatedConceptId && onInspectConcept && (
                      <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)]">
                        <button
                          type="button"
                          onClick={() => onInspectConcept(msg.relatedConceptId!)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)] hover:underline cursor-pointer"
                        >
                          <span>{t.resumePlan.openQuotes}</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="px-1 text-[10px] font-mono-data text-[var(--text-muted)]">
                    {isUser
                      ? msg.timestamp
                      : `${msg.providerLabel ?? (msg.mode === 'ai' ? sl.aiModeLive : sl.aiModeLocal)} · ${msg.timestamp}`}
                  </span>
                </div>
              )
            })}

            {sending && streamingText ? (
              <div className="flex flex-col gap-1 items-start">
                <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line text-[var(--text-primary)]">
                  {streamingText}
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-3 w-1.5 align-middle rounded-xs bg-[var(--accent)] animate-pulse"
                  />
                </div>
                <span className="px-1 text-[10px] font-mono-data text-[var(--text-muted)]">
                  {lastProvider ?? sl.aiModeLive}
                </span>
              </div>
            ) : sending ? (
              <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 animate-pulse shrink-0" aria-hidden="true" />
                <span>{sl.aiThinking}</span>
              </div>
            ) : null}
            <div ref={scrollEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Docked Composer Card (Photo 2 layered card geometry in Talap tokens) */}
      <div className="p-3 pt-2 border-t border-[var(--border-subtle)] bg-[var(--surface-card)] shrink-0">
        {quickMenuOpen && (
          <div className="mb-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-2 space-y-1">
            {quickSuggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void submitQuestion(item.label)}
                className="w-full text-left rounded-xl px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] overflow-hidden transition-colors focus-within:border-[var(--border-strong)]"
        >
          {/* Context Metadata Rows (Folder + Track, matching Photo 2's workspace/branch strip) */}
          <div className="px-3 pt-2.5 pb-2 space-y-1.5 border-b border-[var(--border-subtle)]/80">
            <button
              type="button"
              onClick={cycleContextModule}
              className="flex w-full items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer text-left"
            >
              <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
              <span className="truncate">{contextLabel}</span>
              <ChevronDown className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{goalBadge}</span>
              <span className="font-mono-data shrink-0">
                · {doneStepIds.length}/{plan.steps.length}
              </span>
            </div>
          </div>

          {/* Prompt Textarea */}
          <div className="px-3 pt-2.5 pb-1.5 bg-[var(--surface-card)]/80">
            <label htmlFor={inputId} className="sr-only">
              {sl.aiInputPlaceholder}
            </label>
            <textarea
              ref={textareaRef}
              id={inputId}
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder={sl.aiInputPlaceholder}
              className="w-full resize-none bg-transparent text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          {/* Bottom Composer Action Strip */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[var(--surface-card)]/80">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setQuickMenuOpen((v) => !v)}
                aria-label={sl.aiQuickExplain}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] truncate">
                <Sparkles className="h-3 w-3 shrink-0 text-[var(--text-primary)]" aria-hidden="true" />
                <span className="truncate">
                  {lastMode === 'ai' && lastProvider ? lastProvider : sl.aiModeLocal}
                </span>
              </span>
            </div>

            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label={sl.aiSendLabel}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] transition-opacity hover:opacity-90 disabled:opacity-35 disabled:pointer-events-none cursor-pointer shrink-0"
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </aside>
  )
}
