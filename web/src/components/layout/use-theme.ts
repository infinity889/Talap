import { useCallback, useEffect, useState } from 'react'
import type { ThemeMode } from '../../types/talap'

const STORAGE_KEY = 'talap-color-scheme'

function getInitialTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    if (val === 'dark' || val === 'light') return val
  } catch {
    // ignore storage restrictions
  }
  return 'light'
}

function applyScheme(theme: ThemeMode) {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.setAttribute('content', theme)
  }
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function useTheme() {
  const [resolvedTheme, setResolvedTheme] = useState<ThemeMode>(getInitialTheme)

  useEffect(() => {
    applyScheme(resolvedTheme)
  }, [resolvedTheme])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setResolvedTheme(event.newValue === 'dark' ? 'dark' : 'light')
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const toggleTheme = useCallback(() => {
    setResolvedTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // ignore storage errors
      }
      return next
    })
  }, [])

  return { resolvedTheme, toggleTheme }
}
