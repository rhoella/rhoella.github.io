/*
 * The FTL highlight overlay shared by the pure and the wasm benches: a
 * line-based highlighter over the edited source, never the parser.
 * Currents (tok-current) carry the resolving placeable, sandbar
 * (tok-sandbar) marks the fallback-prone tokens — function calls,
 * variables absent from the current arguments, references absent from
 * the catalog — and graphite (tok-graphite) carries comments.
 */

/** A rendered output carries a fallback when it holds a source form. */
export const FALLBACK_RE =
  /\{(?:\$[A-Za-z-][A-Za-z0-9_-]*|-?[A-Za-z-][A-Za-z0-9_-]*(?:\.[A-Za-z][A-Za-z0-9_-]*)?|[A-Z][A-Z0-9_-]*\(\))\}/

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** The placeable opens sandbar when its head is a function call: the
 * minimal engine renders every function as its {NAME()} fallback. */
function classifyOpen(line: string, bracePos: number): string {
  let j = bracePos + 1
  while (j < line.length && (line[j] === ' ' || line[j] === '\t')) j += 1
  return /^[A-Z][A-Z0-9_-]*\s*\(/.test(line.slice(j)) ? 'tok-sandbar' : 'tok-current'
}

type Frame = 'head' | 'arm'

/**
 * It tracks placeable nesting, call arguments and arm bodies so that
 * only true expression heads are classified.
 */
export function highlightFtl(source: string, catalogMap: Map<string, Set<string>>, keys: Set<string> | null): string {
  const frames: Frame[] = []
  let inString = false
  let callDepth = 0
  let openClass: string | null = null
  const out: string[] = []
  const inHead = (): boolean => frames[frames.length - 1] === 'head'

  for (const line of source.split('\n')) {
    if (frames.length === 0 && line.startsWith('#')) {
      out.push(`<span class="tok-graphite">${escapeHtml(line)}</span>`)
      continue
    }
    if (openClass) out.push(`<span class="${openClass}">`)
    let i = 0
    while (i < line.length) {
      const ch = line[i] ?? ''
      if (openClass && inString) {
        if (ch === '\\') {
          const rest = line.slice(i + 1)
          // \u takes four hex digits (6 characters with the sigils),
          // \U six (8 characters), and any other escape two — the
          // engine's parseStringLiteral arithmetic.
          const take = rest.startsWith('u') ? 5 : rest.startsWith('U') ? 7 : 1
          const n = Math.min(1 + take, line.length - i)
          out.push(escapeHtml(line.slice(i, i + n)))
          i += n
          continue
        }
        if (ch === '"') inString = false
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (openClass && inHead() && ch === '"') {
        inString = true
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (ch === '{') {
        frames.push('head')
        if (!openClass) {
          openClass = classifyOpen(line, i)
          out.push(`<span class="${openClass}">`)
        }
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (ch === '}') {
        frames.pop()
        callDepth = 0
        out.push(escapeHtml(ch))
        if (frames.length === 0 && openClass) {
          out.push('</span>')
          openClass = null
        }
        i += 1
        continue
      }
      if (openClass && inHead() && ch === '(') {
        callDepth += 1
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (openClass && inHead() && ch === ')') {
        callDepth = Math.max(0, callDepth - 1)
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (openClass && inHead() && callDepth === 0 && ch === '[') {
        // The arm key stays plain; its body is text, so the frame
        // turns to "arm" and stops classifying until a nested brace.
        const close = line.indexOf(']', i)
        const end = close < 0 ? line.length : close + 1
        out.push(escapeHtml(line.slice(i, end)))
        i = end
        if (close >= 0 && frames.length > 0) frames[frames.length - 1] = 'arm'
        continue
      }
      if (openClass && inHead() && callDepth === 0 && ch === '$') {
        const m = /^[A-Za-z-][A-Za-z0-9_-]*/.exec(line.slice(i + 1))
        if (m) {
          const token = ch + m[0]
          const known = keys === null || keys.has(m[0]!)
          out.push(known ? escapeHtml(token) : `<span class="tok-sandbar">${escapeHtml(token)}</span>`)
          i += token.length
          continue
        }
      }
      if (openClass && inHead() && callDepth === 0 && /[A-Za-z-]/.test(ch)) {
        if (ch === '-' && line[i + 1] === '>') {
          out.push('-&gt;')
          i += 2
          continue
        }
        const m = /^-?[A-Za-z-][A-Za-z0-9_-]*/.exec(line.slice(i))
        if (m) {
          const name = m[0]
          let j = i + name.length
          let attr: string | null = null
          if (line[j] === '.') {
            const am = /^[A-Za-z][A-Za-z0-9_-]*/.exec(line.slice(j + 1))
            if (am) {
              attr = am[0]
              j += 1 + attr.length
            }
          }
          const known = catalogMap.get(name)
          const resolves = Boolean(known) && (!attr || (known as Set<string>).has(attr))
          const token = line.slice(i, j)
          out.push(resolves ? escapeHtml(token) : `<span class="tok-sandbar">${escapeHtml(token)}</span>`)
          i = j
          continue
        }
      }
      out.push(escapeHtml(ch))
      i += 1
    }
    if (openClass) out.push('</span>')
    out.push('\n')
  }
  return out.join('')
}
