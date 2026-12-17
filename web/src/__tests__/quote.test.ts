import { describe, expect, it } from 'vitest'
import { splitQuoteSegments } from '../lib/quote'

describe('splitQuoteSegments (UTF-16 quote highlighting)', () => {
  it('slices Russian and English quotes accurately', () => {
    const ruText = 'Техническое обслуживание, диагностика ПЛК и SCADA.'
    const ruQuote = 'диагностика ПЛК'
    const start = ruText.indexOf(ruQuote)
    const res = splitQuoteSegments(ruText, start, start + ruQuote.length, ruQuote)

    expect(res.valid).toBe(true)
    expect(res.before).toBe('Техническое обслуживание, ')
    expect(res.quote).toBe(ruQuote)
    expect(res.after).toBe(' и SCADA.')
  })

  it('handles Kazakh letters (Ә, Қ, Ө, Ұ, І), newlines and non-BMP Unicode symbols', () => {
    const kkText = 'Өнеркәсіптік ПЛК\n⚙️ Құрылғыны Ұзақ Іздеу Әдісі'
    const quote = 'Құрылғыны Ұзақ Іздеу Әдісі'
    const start = kkText.indexOf(quote)
    const res = splitQuoteSegments(kkText, start, start + quote.length, quote)

    expect(res.valid).toBe(true)
    expect(res.quote).toBe(quote)
    expect(res.before + res.quote + res.after).toBe(kkText)
  })

  it('rejects out-of-bounds or mismatched quotes safely', () => {
    const text = 'Short text'
    expect(splitQuoteSegments(text, -1, 4).valid).toBe(false)
    expect(splitQuoteSegments(text, 5, 5).valid).toBe(false)
    expect(splitQuoteSegments(text, 0, 99).valid).toBe(false)
    expect(splitQuoteSegments(text, 0, 5, 'Wrong').valid).toBe(false)
  })
})
