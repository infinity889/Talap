import {
  ArrowRight,
  ChevronDown,
  Folder,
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
import {
  askMethodologistAssistant,
  checkMethodologistAiHealth,
  DEFAULT_METHODOLOGIST_CHAT_ENDPOINT,
  warmupMethodologistAi,
  type MethodologistChatMessage
} from '../../lib/methodologist-assistant'
import type { SavedPlan } from '../../lib/workflow'
import type { Mode } from '../../types/analysis'
import type { TalapSnapshot, UserProfile } from '../../types/talap'

export interface ExternalMethodologistPrompt {
  readonly id: number
  readonly text: string
  readonly moduleId?: string | null
}

interface MethodologistAiAssistantProps {
  readonly snapshot: TalapSnapshot
  readonly userProfile: UserProfile
  readonly plan?: SavedPlan
  readonly open: boolean
  readonly onClose: () => void
  readonly externalPrompt?: ExternalMethodologistPrompt | null
  readonly onInspectConcept?: (conceptId: string) => void
  readonly onOpenEdit?: (conceptId: string, mode: Mode) => void
}

function firstNameOf(fullName: string, fallback: string): string {
  const trimmed = fullName.trim()
  if (!trimmed) return fallback
  const first = trimmed.split(/\s+/)[0] ?? trimmed
  return first.replace(/\(.*$/, '').trim() || trimmed
}

function currentTimeLabel(): string {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export function MethodologistAiAssistant({
  snapshot,
  userProfile,
  plan,
  open,
  onClose,
  externalPrompt,
  onInspectConcept,
  onOpenEdit
}: MethodologistAiAssistantProps) {
  const { locale, t } = useI18n()
  const ma = t.methodologistAi
  const inputId = useId()
  const searchId = useId()

  const [messages, setMessages] = useState<MethodologistChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [contextModuleId, setContextModuleId] = useState<string | null>(plan?.target ?? null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [quickMenuOpen, setQuickMenuOpen] = useState(false)
  const [lastMode, setLastMode] = useState<'ai' | 'local'>('local')
  const [lastProvider, setLastProvider] = useState<string | undefined>(undefined)

  const scrollEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastHandledPromptId = useRef<number | null>(null)

  const chatEndpoint =
    (import.meta.env.VITE_AI_METHODOLOGIST_CHAT_URL as string | undefined) ??
    DEFAULT_METHODOLOGIST_CHAT_ENDPOINT

  useEffect(() => {
    if (!open || !chatEndpoint) return
    let cancelled = false
    void checkMethodologistAiHealth(chatEndpoint).then((health) => {
      if (cancelled) return
      if (health.available) {
        setLastMode('ai')
        setLastProvider(health.providerLabel)
        void warmupMethodologistAi({
          snapshot,
          locale,
          t,
          contextModuleId,
          endpoint: chatEndpoint
        })
      }
    })
    return () => {
      cancelled = true
    }
  }, [open, chatEndpoint, snapshot, locale, t, contextModuleId])

  useEffect(() => {
    if (plan?.target) {
      setContextModuleId(plan.target)
    }
  }, [plan?.target])

  const quickSuggestions = useMemo(
    () => [
      { id: 'memo', label: ma.quickMemo },
      { id: 'review', label: ma.quickReview },
      { id: 'plc', label: ma.quickPlc },
      { id: 'module', label: ma.quickModuleDraft }
    ],
    [ma]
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
    const userMsg: MethodologistChatMessage = {
      id: `m-user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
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
      const reply = await askMethodologistAssistant({
        question: trimmed,
        history: nextHistory,
        snapshot,
        locale,
        t,
        contextModuleId: activeModId,
        plan,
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
          id: `m-ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          text: reply.text,
          timestamp: currentTimeLabel(),
          mode: reply.mode,
          providerLabel: reply.providerLabel,
          relatedConceptId: reply.relatedConceptId,
          relatedEditMode: reply.relatedEditMode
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
    if (externalPrompt.moduleId !== undefined) {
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
    : `${snapshot.profile.specialtyCode} · ${ma.contextAll}`

  if (!open) return null

  return (
    <aside
      aria-label={ma.panelTitle}
      className={cn(
        'no-print flex flex-col rounded-[24px] border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] [box-shadow:var(--shadow-card)] overflow-hidden',
        'h-[calc(100dvh-8.25rem)] min-h-[480px] max-h-[780px]'
      )}
    >
      {/* Top Minimal Utility Bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--surface-card)] shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            aria-label={ma.toggleClose}
            title={ma.toggleClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <PanelRightClose className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={ma.searchPlaceholder}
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
          {ma.panelTitle}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setQuickMenuOpen((v) => !v)}
            aria-label={ma.contextScopeLabel}
            aria-expanded={quickMenuOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <MoreVertical className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNewChat}
            aria-label={ma.newChat}
            title={ma.newChat}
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
            {ma.searchPlaceholder}
          </label>
          <input
            id={searchId}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={ma.searchPlaceholder}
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
            <div
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="space-y-1 max-w-[26ch]">
              <p className="text-base font-semibold leading-snug tracking-[-0.02em] text-[var(--text-primary)]">
                {ma.welcomePrefix} {firstNameOf(userProfile.name, t.roles.methodologist)}.
              </p>
              <p className="text-sm font-medium leading-snug text-[var(--text-secondary)]">
                {ma.welcomePrompt}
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

            <p className="text-[11px] leading-relaxed text-[var(--text-muted)] max-w-[30ch]">
              {ma.draftNote}
            </p>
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
                      'max-w-[94%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line',
                      isUser
                        ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] rounded-br-md'
                        : 'border border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--text-primary)] rounded-bl-md'
                    )}
                  >
                    {msg.text}
                    {!isUser && (msg.relatedConceptId || msg.relatedEditMode) && (
                      <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
                        {msg.relatedConceptId && onInspectConcept && (
                          <button
                            type="button"
                            onClick={() => onInspectConcept(msg.relatedConceptId!)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)] hover:underline cursor-pointer"
                          >
                            <span>{ma.openQuotes}</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                        {msg.relatedConceptId && msg.relatedEditMode && onOpenEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenEdit(msg.relatedConceptId!, msg.relatedEditMode!)
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                          >
                            <span>{ma.openEdit}</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="px-1 text-[10px] font-mono-data text-[var(--text-muted)]">
                    {isUser
                      ? msg.timestamp
                      : `${msg.providerLabel ?? (msg.mode === 'ai' ? ma.modeLive : ma.modeLocal)} · ${msg.timestamp}`}
                  </span>
                </div>
              )
            })}

            {sending && streamingText ? (
              <div className="flex flex-col gap-1 items-start">
                <div className="max-w-[94%] rounded-2xl rounded-bl-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line text-[var(--text-primary)]">
                  {streamingText}
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-3 w-1.5 align-middle rounded-xs bg-[var(--accent)] animate-pulse"
                  />
                </div>
                <span className="px-1 text-[10px] font-mono-data text-[var(--text-muted)]">
                  {lastProvider ?? ma.modeLive}
                </span>
              </div>
            ) : sending ? (
              <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 animate-pulse shrink-0" aria-hidden="true" />
                <span>{ma.thinking}</span>
              </div>
            ) : null}
            <div ref={scrollEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Docked Composer Card */}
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
          {/* Context Module Switcher */}
          <div className="px-3 py-2 border-b border-[var(--border-subtle)]/80">
            <button
              type="button"
              onClick={cycleContextModule}
              aria-label={ma.contextScopeLabel}
              className="flex w-full items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer text-left"
            >
              <Folder className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
              <span className="truncate">{contextLabel}</span>
              <ChevronDown className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            </button>
          </div>

          {/* Prompt Textarea */}
          <div className="px-3 pt-2.5 pb-1.5 bg-[var(--surface-card)]/80">
            <label htmlFor={inputId} className="sr-only">
              {ma.inputPlaceholder}
            </label>
            <textarea
              ref={textareaRef}
              id={inputId}
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder={ma.inputPlaceholder}
              className="w-full resize-none bg-transparent text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          {/* Bottom Action Strip */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[var(--surface-card)]/80">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setQuickMenuOpen((v) => !v)}
                aria-label={ma.quickPromptsLabel}
                aria-expanded={quickMenuOpen}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] truncate">
                <Sparkles className="h-3 w-3 shrink-0 text-[var(--text-primary)]" aria-hidden="true" />
                <span className="truncate">
                  {lastMode === 'ai' && lastProvider ? lastProvider : ma.modeLocal}
                </span>
              </span>
            </div>

            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label={ma.sendLabel}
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
