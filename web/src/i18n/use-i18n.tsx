import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { BilingualText, UiLocale } from '../types/talap'
import { ru, type TranslationDictionary } from './ru'
import { kk } from './kk'

const STORAGE_KEY = 'talap-locale'

interface I18nContextValue {
  readonly locale: UiLocale
  readonly setLocale: (locale: UiLocale) => void
  readonly t: TranslationDictionary
  readonly pick: (text: BilingualText) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

function getInitialLocale(): UiLocale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'kk' || saved === 'ru') return saved
  } catch {
    // ignore storage access errors
  }
  return 'ru'
}

export function I18nProvider({ children }: { readonly children: ReactNode }) {
  const [locale, setLocaleState] = useState<UiLocale>(getInitialLocale)

  useEffect(() => {
    document.documentElement.lang = locale
    const dict = locale === 'kk' ? kk : ru
    document.title = `${dict.brand.name} — ${dict.brand.subtitle}`
    try {
      localStorage.setItem(STORAGE_KEY, locale)
    } catch {
      // ignore storage access errors
    }
  }, [locale])

  const value: I18nContextValue = {
    locale,
    setLocale: setLocaleState,
    t: locale === 'kk' ? kk : ru,
    pick: (text: BilingualText) => text[locale]
  }

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider')
  }
  return ctx
}
