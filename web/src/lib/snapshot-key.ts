export function canonical(value: unknown): string {
  if (Array.isArray(value)) return '['+value.map(canonical).join(',')+']'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  const record = value as Record<string,unknown>
  return '{'+Object.keys(record).sort().map(k=>JSON.stringify(k)+':'+canonical(record[k])).join(',')+'}'
}

export async function digest(value: unknown) {
  if (!globalThis.crypto?.subtle) throw Error('Web Crypto / SHA-256')
  const data = new TextEncoder().encode(canonical(value))
  const hash = await crypto.subtle.digest('SHA-256',data)
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
