import { ref } from 'vue'
import { useCldrData } from './rhoella-engine'

/*
 * The playground's CLDR demo subset: a small sealed locale subset built
 * from the rhoella-cldr package by rhoella-ts's scripts/build-cldr-subset.mjs
 * (locales en, de, fr, ja, en-US; the demo families) and served from
 * /cldr/. Its manifest lists only the included artifacts, each with its
 * SHA-256 seal; the pure engine attaches the subset with useCldrData and
 * checksum-verifies every read against the seal, and the wasm bench
 * attaches it through rhoella/wasm-cldr's WasmCldrLoader (WebCrypto
 * verification before set_cldr_manifest / add_cldr_artifact).
 */

let pending: Promise<void> | null = null
let filesPending: Promise<Map<string, string>> | null = null
let attached = false

/** Reactive mirror of the attached flag: computed results that read it
 * re-evaluate when the demo data finishes attaching. */
export const cldrDemoReady = ref(false)

export function cldrDemoAttached(): boolean {
  return attached
}

/** The demo subset as manifest paths → text (fetched once per page):
 * the manifest and every artifact it lists. */
export function demoCldrFiles(): Promise<Map<string, string>> {
  if (filesPending) return filesPending
  filesPending = (async () => {
    const manifestResponse = await fetch('/cldr/manifest.json')
    if (!manifestResponse.ok) throw new Error(`CLDR demo data: /cldr/manifest.json (${manifestResponse.status})`)
    const manifestText = await manifestResponse.text()
    const manifest = JSON.parse(manifestText) as { artifacts: Record<string, unknown> }
    const entries = await Promise.all(
      Object.keys(manifest.artifacts).map(async (path) => {
        const response = await fetch(`/cldr/${path}`)
        if (!response.ok) throw new Error(`CLDR demo data: /cldr/${path} (${response.status})`)
        return [path, await response.text()] as const
      }),
    )
    const files = new Map<string, string>(entries)
    files.set('manifest.json', manifestText)
    return files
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
