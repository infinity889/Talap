export interface QuoteSegments {
  readonly valid: boolean
  readonly before: string
  readonly quote: string
  readonly after: string
}

export function splitQuoteSegments(
  text: string,
  start: number,
  end: number,
  expectedQuote?: string
): QuoteSegments {
  const inBounds =
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= 0 &&
    end > start &&
    end <= text.length

  if (!inBounds) {
    return { valid: false, before: text, quote: '', after: '' }
  }

  const slice = text.slice(start, end)
  if (expectedQuote !== undefined && slice !== expectedQuote) {
    return { valid: false, before: text, quote: '', after: '' }
  }

  return {
    valid: true,
    before: text.slice(0, start),
    quote: slice,
    after: text.slice(end)
  }
}
