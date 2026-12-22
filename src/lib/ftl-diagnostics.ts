/*
 * The declared-entry inventory over a raw FTL source: the entry-line
 * shape the parser applies to every line, used by the diagnostics
 * panel and the editor's gutter marks to name the entries the parser
 * dropped as junk (the engine's catalog stays the authority).
 */

export interface DeclaredEntry {
  id: string
  line: number
  text: string
}

const ID_LINE = /^(-?[A-Za-z][A-Za-z0-9_-]*)[ \t]*=[ \t]?(.*)$/

export function declaredEntries(source: string): DeclaredEntry[] {
  const out: DeclaredEntry[] = []
  const seen = new Set<string>()
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const m = ID_LINE.exec(lines[i] ?? '')
    if (m && !seen.has(m[1]!)) {
      seen.add(m[1]!)
      out.push({ id: m[1]!, line: i + 1, text: (lines[i] ?? '').trim() })
    }
  }
  return out
}
