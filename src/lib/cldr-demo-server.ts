import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useCldrData } from './rhoella-engine'

let loaded = false

/**
 * Attach the same demo subset the playground serves from /cldr/ to the
 * pure engine for a build-time evaluation — the exact rhoella-cldr
 * artifacts, checksum-verified against the manifest seal on every read.
 */
export function useDemoCldrAtBuild(): void {
  if (loaded) return
  const dir = resolve(process.cwd(), 'public/cldr')
  useCldrData((path: string) => readFileSync(resolve(dir, path), 'utf8'))
  loaded = true
}
