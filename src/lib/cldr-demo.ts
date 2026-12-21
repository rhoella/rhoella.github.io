import { useCldrData } from './rhoella-engine'

/*
 * The playground's CLDR demo subset: the sealed manifest plus the
 * artifacts the Locale API tab and the MF2 :number preset read
 * (plural rules and ranges, list patterns, number symbols, week data,
 * RBNF and date formats for en-US, de, fr, ja). Served from /cldr/ —
 * exact copies of the rhoella-cldr package data — and attached to the
 * pure engine with useCldrData; every read is checksum-verified
 * against the manifest seal.
 */

const DEMO_FILES = [
  'manifest.json',
  'plural-rules.json',
  'plural-ranges.json',
  'list-patterns.json',
  'number-symbols.json',
  'week-data.json',
  'rbnf/en-US.json',
  'rbnf/de.json',
  'rbnf/fr.json',
  'rbnf/ja.json',
  'date-formats/en.json',
  'date-formats/de.json',
  'date-formats/fr.json',
  'date-formats/ja.json',
]

let pending: Promise<void> | null = null
let attached = false

export function cldrDemoAttached(): boolean {
  return attached
}

export function loadDemoCldr(): Promise<void> {
  if (attached) return Promise.resolve()
  if (pending) return pending
  pending = (async () => {
    const entries = await Promise.all(
      DEMO_FILES.map(async (path) => {
        const response = await fetch(`/cldr/${path}`)
        if (!response.ok) throw new Error(`CLDR demo data: /cldr/${path} (${response.status})`)
        return [path, await response.text()] as const
      }),
    )
    const files = new Map(entries)
    useCldrData((path: string) => {
      const text = files.get(path)
      if (text === undefined) throw new Error(`the CLDR demo subset does not carry ${path}`)
      return text
    })
    attached = true
  })()
  return pending
}
