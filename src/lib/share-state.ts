/*
 * Addressable bench state: the URL fragment carries a bench's crafted
 * state as #<syntax>~<base64url JSON> (so a link restores it), and a
 * per-bench localStorage draft survives a reload. The syntax token is
 * the same one the workbench chooser uses (#ftl, #mf2, #cst, #locale,
 * #wasm); a bare #<syntax> with no payload means "the defaults".
 */

const DRAFT_PREFIX = 'rhoella.playground.v1.'

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(payload: string): string {
  const b64 = payload.replace(/-/g, '+').replace(/_/g, '/')
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeShare(syntax: string, state: unknown): string {
  return `${syntax}~${toBase64Url(JSON.stringify(state))}`
}

export function decodeShare(hash: string): { syntax: string; state: unknown } | null {
  const raw = hash.replace(/^#/, '')
  const boundary = raw.indexOf('~')
  if (boundary <= 0) return null
  const syntax = raw.slice(0, boundary)
  if (!/^[a-z0-9-]+$/.test(syntax)) return null
  try {
    return { syntax, state: JSON.parse(fromBase64Url(raw.slice(boundary + 1))) }
  } catch {
    return null
  }
}

export function readHashState(syntax: string): unknown | null {
  if (typeof window === 'undefined') return null
  const decoded = decodeShare(window.location.hash)
  return decoded && decoded.syntax === syntax ? decoded.state : null
}

/** Replace the address bar fragment without a history entry. */
export function setHashState(syntax: string, state: unknown | null): void {
  if (typeof window === 'undefined') return
  const base = `${window.location.pathname}${window.location.search}`
  history.replaceState(null, '', state === null ? `${base}#${syntax}` : `${base}#${encodeShare(syntax, state)}`)
}

export function readDraft<T>(key: string): T | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(DRAFT_PREFIX + key)
    return raw === null ? null : (JSON.parse(raw) as T)
  } catch {
    return null
  }
}

export function writeDraft(key: string, value: unknown): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(DRAFT_PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage full or blocked: the draft is a convenience, not state.
  }
}

export function clearDraft(key: string): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(DRAFT_PREFIX + key)
  } catch {
    // ignore
  }
}
