#!/usr/bin/env node
/*
 * check-size-budget.mjs — a weight budget for the built site: the JS
 * chunks, the CSS, the WebAssembly core and the total dist. Fails CI
 * when a budget is exceeded, so a regression is noticed in the PR that
 * caused it rather than by a visitor.
 *
 * Budgets sit just above the current build (run `npm run build` first).
 *
 * Raised 2026-12-27 with MessageFormat 2 as the full specification
 * (rhoella 0.3.63 on npm): the pure-TS MF2 module grew the Workbench
 * chunk and the JS total, and the wasm core went from 360 to 652 KiB —
 * the Rust MF2 implementation links the Unicode normalization tables,
 * which the Fluent-only core had dead-code-eliminated.
 *
 * Lowered 2026-12-28 with rhoella 0.3.65 on npm (rhoella-ts#95): the
 * wasm core is built opt-level=z + LTO + strip and wasm-opt -Oz, and
 * went from 652 to 485 KiB; the budget follows it down.
 *
 * Lowered again with rhoella 0.3.66 on npm (rhoella-ts#97): the core
 * dropped unicode-normalization for its own NFD tables, 485 → 413 KiB.
 *
 * Raised 2026-12-31 with rhoella 0.3.76 on npm (rhoella-ts#109): the
 * wasm core now exports the CLDR locale surface (116 wasm-bindgen
 * functions over rhoella::cldr_data) and the site playground drives it
 * through rhoella/wasm-cldr — the wasm core went 432 → 616 KiB (608.7
 * KiB built: the published rhoella_wasm_bg.wasm is 623,331 bytes), the
 * wasm-bindgen JS glue joined the Workbench chunk (largest JS chunk
 * 192 → 200 KiB) and the JS total went 320 → 384 KiB (370.3 KiB built).
 *
 * Raised 2027-01-01 for the normative spec suite growth (the sixteenth
 * spec: icu-mf1-migration, plus the resynced cli/segmentation/
 * fluent-engine/native-engine docs and the mf2 leaderboard — 8,211.8 KiB
 * built): total dist 8 → 8.25 MiB (8,448 KiB).
 *
 * Raised again 2027-01-01 for the eighteenth spec (ecma402-alignment)
 * and the site news archive (the 2027-01-01 year in review pages —
 * 8,501.2 KiB built): total dist 8.25 → 8.5 MiB (8,704 KiB).
 *
 * Raised 2027-01-01 for the normalization-wave docs (assurance 2,133
 * words, transforms 1,550, native-engine 1,922 — 8,706.6 KiB built):
 * total dist 8.5 → 8.75 MiB (8,960 KiB).
 * Usage: node scripts/check-size-budget.mjs [--site-dir dist]
 */
import { readdirSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const opts = parseArgs({ options: { 'site-dir': { type: 'string', default: 'dist' } } }).values
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const siteDir = resolve(root, opts['site-dir'])

const KiB = 1024
const MiB = 1024 * 1024

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

const files = walk(siteDir).map((path) => ({
  path,
  rel: relative(siteDir, path),
  size: statSync(path).size,
}))

const fmt = (bytes) => `${(bytes / 1024).toFixed(1)} KiB`

const BUDGETS = [
  {
    name: 'largest JS chunk',
    pick: (f) => f.rel.endsWith('.js'),
    agg: 'max',
    limit: 200 * KiB,
  },
  {
    name: 'all JS',
    pick: (f) => f.rel.endsWith('.js'),
    agg: 'sum',
    limit: 384 * KiB,
  },
  {
    name: 'CSS',
    pick: (f) => f.rel.endsWith('.css'),
    agg: 'sum',
    limit: 64 * KiB,
  },
  {
    name: 'wasm core',
    pick: (f) => f.rel.endsWith('.wasm'),
    agg: 'sum',
    limit: 616 * KiB,
  },
  {
    name: 'total dist',
    pick: () => true,
    agg: 'sum',
    limit: 8960 * KiB,
  },
]

let failed = 0
console.log('size budget:')
for (const budget of BUDGETS) {
  const picked = files.filter(budget.pick)
  const worst = picked.reduce((a, b) => (b.size > a.size ? b : a), { rel: '', size: 0 })
  const value = budget.agg === 'max' ? worst.size : picked.reduce((sum, f) => sum + f.size, 0)
  const ok = value <= budget.limit
  if (!ok) failed += 1
  const detail = budget.agg === 'max' ? ` (${worst.rel})` : ''
  console.log(
    `  ${ok ? 'ok  ' : 'OVER'} ${budget.name.padEnd(18)} ${fmt(value).padStart(10)} / ${fmt(budget.limit).padStart(10)}${detail}`,
  )
}

if (failed > 0) {
  console.error(`\nsize budget: ${failed} budget(s) exceeded`)
  process.exit(1)
}
console.log('\nsize budget: all within budget')
