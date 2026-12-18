import { AlertTriangle, FileJson, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { loadSnapshot } from '../../lib/analysis-index'
import type { TalapSnapshot } from '../../types/talap'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '../ui/dialog'
import { Button } from '../ui/primitives'

interface SnapshotUploadDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly onSnapshotLoaded: (snapshot: TalapSnapshot) => void
}

export function SnapshotUploadDialog({
  open,
  onOpenChange,
  onSnapshotLoaded
}: SnapshotUploadDialogProps) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const attempt=useRef(0)
  const processFile = async (file: File) => {
    const ticket=++attempt.current
    setError(null)
    try {
      const snapshot=await loadSnapshot(await file.text(),file.name)
      if(ticket!==attempt.current)return
      onSnapshotLoaded(snapshot)
      onOpenChange(false)
    } catch(error) {
      if(ticket===attempt.current)setError(t.integration.invalid+' · '+(error instanceof SyntaxError?'JSON':error instanceof Error?error.message:''))
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      void processFile(file)
    }
    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) {
      void processFile(file)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {attempt.current++;setError(null)}
        onOpenChange(next)
      }}
    >
      <DialogContent closeLabel={t.sources.closeDialog}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileJson className="h-5 w-5 text-[var(--accent)]" />
            {t.upload.title}
          </DialogTitle>
          <DialogDescription>{t.upload.description}</DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={
              isDragging
                ? 'rounded-xl border-2 border-dashed border-[var(--accent)] bg-[var(--accent-soft)]/50 p-8 text-center transition-colors'
                : 'rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/50 p-8 text-center transition-colors'
            }
          >
            <Upload className="mx-auto h-8 w-8 text-[var(--accent)]" />
            <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
              {t.upload.dropzoneLabel}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{t.upload.expectedFormat}</p>

            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              aria-label={t.upload.selectFile}
              className="sr-only"
            />
            <Button
              variant="primary"
              size="sm"
              className="mt-4"
              onClick={() => inputRef.current?.click()}
            >
              {t.upload.selectFile}
            </Button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--status-gap-text)]/30 bg-[var(--status-gap-bg)] p-3.5 text-sm text-[var(--status-gap-text)] space-y-1"
            >
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{t.upload.errorTitle}</span>
              </div>
              <p className="text-xs leading-relaxed">{error}</p>
              <p className="text-[11px] opacity-85">{t.upload.successNote}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
