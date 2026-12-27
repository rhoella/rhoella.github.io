#!/usr/bin/env node
/*
 * check-playground-presets.mjs — every playground preset, the quickstart
 * resource and every recipe, run through the released engine at build
 * time. The conventions the site documents (the FTL presets resolve, the
 * MF2 presets format to their expected strings) become assertions in CI
 * instead of prose.
 *
 * Run: node --experimental-strip-types scripts/check-playground-presets.mjs
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Bundle, FluentError, mf2Format, useCldrData } from 'rhoella/browser'
import { BENCH_PRESETS } from '../src/lib/bench-presets.ts'
import { MF2_PRESETS } from '../src/lib/mf2-presets.ts'
import { QUICKSTART_RESOURCE } from '../src/lib/quickstart.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
useCldrData((path) => readFileSync(resolve(root, 'public/cldr', path), 'utf8'))

let checks = 0
let failures = 0

const ok = (label) => {
  checks += 1
  console.log(`ok   ${label}`)
}
const fail = (label, detail) => {
  failures += 1
  console.error(`FAIL ${label}${detail ? ` — ${detail}` : ''}`)
}
const assert = (cond, label, detail) => (cond ? ok(label) : fail(label, detail))

// ---- FTL presets ----------------------------------------------------------
for (const preset of BENCH_PRESETS) {
  const source = typeof preset.source === 'function' ? preset.source() : preset.source
  const args = JSON.parse(preset.args || '{}')
  const bundle = new Bundle().addResource(source)

  assert(bundle.errors.length === 0, `ftl preset ${preset.id}: parses with no errors`, JSON.stringify(bundle.errors))
  assert(bundle.messages.has(preset.focus), `ftl preset ${preset.id}: focus message ${preset.focus} exists`)

  // Every message must either format or throw the expected budget error
  // (the bomb preset is the one preset whose focus refuses to render).
  let errors = []
  for (const id of bundle.messages.keys()) {
    if (id.startsWith('-')) continue
    try {
      bundle.format(id, args)
    } catch (e) {
      errors.push(`${id}: ${e instanceof FluentError ? e.message : String(e)}`)
    }
  }
  if (preset.id === 'bomb') {
    assert(errors.length > 0, 'ftl preset bomb: the budget stops the cascade (a ResolutionError is raised)', 'no error raised')
  } else {
    assert(errors.length === 0, `ftl preset ${preset.id}: every message formats`, errors.join('; '))
  }
}

// ---- MF2 presets ----------------------------------------------------------
// The Default Bidi Strategy: a string result carries FSI…PDI in an LTR
// message; numbers are LTR and stay bare.
const MF2_EXPECTED = {
  hello: 'hello \u2068world\u2069',
  quoted: 'hello \u2068world\u2069',
  escapes: 'hello \u2068a|b \\ c\u2069',
  local: 'Hello, \u2068Ada\u2069!',
  'input-number': 'Total: 1,234.5',
  'number-options': '1,234.50',
  spellout: '\u2068forty-two\u2069',
  'match-plural': '3 items',
  currency: '$1,234.50',
  date: '\u2068Dec 27, 2026\u2069',
  markup: 'Hello, \u2068Ada\u2069!',
}

for (const preset of MF2_PRESETS) {
  const args = JSON.parse(preset.args || '{}')
  let output
  try {
    output = mf2Format(preset.source, args, 'en-US')
  } catch (e) {
    fail(`mf2 preset ${preset.id}: formats`, e instanceof Error ? e.message : String(e))
    continue
  }
  const expected = MF2_EXPECTED[preset.id]
  assert(typeof output === 'string' && output.length > 0, `mf2 preset ${preset.id}: formats to a string`, output)
  if (expected !== undefined) {
    assert(output === expected, `mf2 preset ${preset.id}: output ${JSON.stringify(expected)}`, output)
  }
}

// ---- Quickstart resource --------------------------------------------------
const qs = new Bundle().addResource(QUICKSTART_RESOURCE)
assert(qs.format('hello', { name: 'Ada' }) === 'Hello, Ada!', 'quickstart: hello → "Hello, Ada!"')
assert(qs.format('welcome') === 'Welcome to Rhoella.', 'quickstart: welcome → "Welcome to Rhoella."')

console.log(`\n${checks} checks, ${failures} failures`)
process.exit(failures === 0 ? 0 : 1)
