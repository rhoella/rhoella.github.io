#!/usr/bin/env node
/*
 * check-bench-state.mjs — the URL-fragment state codec behind the
 * playground's Copy link. encodeShare / decodeShare must round-trip
 * unicode and newlines, emit base64url only (safe in a fragment), and
 * reject anything malformed instead of throwing.
 *
 * Run: node --experimental-strip-types scripts/check-bench-state.mjs
 */
import { encodeShare, decodeShare } from '../src/lib/share-state.ts'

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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// ---- round-trips ----------------------------------------------------------
const ascii = { source: 'hello = Hello, {$name}!', args: '{}', presetId: 'default' }
const encoded = encodeShare('ftl', ascii)
assert(encoded.startsWith('ftl~'), 'encodeShare prefixes the syntax token', encoded)
assert(/^ftl~[A-Za-z0-9_-]+$/.test(encoded), 'encodeShare emits base64url only', encoded)
const decoded = decodeShare(`#${encoded}`)
assert(decoded !== null && decoded.syntax === 'ftl', 'decodeShare reads the syntax token')
assert(decoded !== null && same(decoded.state, ascii), 'decodeShare round-trips the state')

const unicode = {
  source: '# 日本語 ✓\nhello = Привет, { $name }! {"\\u2014"}\n',
  args: '{ "name": "Ada" }',
  locale: 'ja',
  presetId: '',
}
const roundTripped = decodeShare(`#${encodeShare('mf2', unicode)}`)
assert(roundTripped !== null && same(roundTripped.state, unicode), 'round-trip preserves unicode, quotes and newlines')

// ---- malformed input is null, never a throw -------------------------------
const empty = decodeShare('#ftl')
assert(empty === null, 'a bare #syntax has no payload')
assert(decodeShare('') === null, 'the empty hash has no payload')
assert(decodeShare('#ftl~!!!') === null, 'invalid base64url is rejected')
assert(decodeShare('#FTL~aGk') === null, 'an uppercase syntax token is rejected')
assert(decodeShare('#ftl~aGk') === null, 'a payload that is not JSON is rejected')

if (failures > 0) {
  console.error(`\nbench state: ${failures} failure(s) of ${checks}`)
  process.exit(1)
}
console.log(`\nbench state: all ${checks} checks passed`)
