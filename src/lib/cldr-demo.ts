import { ref } from 'vue'
import { useCldrData } from './rhoella-engine'

/*
 * The playground's CLDR demo subset: the sealed manifest plus the
 * artifacts the Locale API tab, the MF2 :number presets and the
 * recipes page read (plural rules and ranges, list patterns, number
 * symbols, week data, locale tags, language matching, and the units,
 * display-names, currencies, date-fields, date-intervals, date-formats
 * and RBNF tables for en-US, de, fr and ja). Served from /cldr/ —
 * exact copies of the rhoella-cldr package data — and attached to the
 * pure engine with useCldrData; every read is checksum-verified
 * against the manifest seal. The wasm bench attaches the same files
 * through set_cldr_manifest / add_cldr_artifact.
 */

const LOCALES = ['en', 'de', 'fr', 'ja'] as const
const LOCALE_FAMILIES = ['date-formats', 'date-fields', 'date-intervals', 'units', 'display-names', 'currencies'] as const

const DEMO_FILES = [
  'manifest.json',
  'plural-rules.json',
  'plural-ranges.json',
  'list-patterns.json',
  'number-symbols.json',
  'week-data.json',
  'locale-aliases.json',
  'likely-subtags.json',
  'language-matching.json',
  'rbnf/en-US.json',
  ...LOCALES.flatMap((locale) => [
    `rbnf/${locale}.json`,
    ...LOCALE_FAMILIES.map((family) => `${family}/${locale}.json`),
  ]),
  // The manifest lists en-US as its own key for these families; the
  // subtag ladder resolves "en-US" there before falling back to "en".
  ...LOCALE_FAMILIES.map((family) => `${family}/en-US.json`),
]

let pending: Promise<void> | null = null
let filesPending: Promise<Map<string, string>> | null = null
let attached = false

/** Reactive mirror of the attached flag: computed results that read it
 * re-evaluate when the demo data finishes attaching. */
export const cldrDemoReady = ref(false)

export function cldrDemoAttached(): boolean {
  return attached
}

/** The demo subset as manifest paths → text (fetched once per page). */
export function demoCldrFiles(): Promise<Map<string, string>> {
  if (filesPending) return filesPending
  filesPending = (async () => {
    const entries = await Promise.all(
      DEMO_FILES.map(async (path) => {
        const response = await fetch(`/cldr/${path}`)
        if (!response.ok) throw new Error(`CLDR demo data: /cldr/${path} (${response.status})`)
        return [path, await response.text()] as const
      }),
    )
    return new Map(entries)
  })()
  return filesPending
}

export function loadDemoCldr(): Promise<void> {
  if (attached) return Promise.resolve()
  if (pending) return pending
  pending = (async () => {
    const files = await demoCldrFiles()
    useCldrData((path: string) => {
      const text = files.get(path)
      if (text === undefined) throw new Error(`the CLDR demo subset does not carry ${path}`)
      return text
    })
    attached = true
    cldrDemoReady.value = true
  })()
  return pending
}
