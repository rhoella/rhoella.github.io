/*
 * The MessageFormat 2 implementation leaderboard (rhoella/rhoella#463):
 * rhoella's own score comes from the official suite report
 * (docs/messageformat2-conformance.json in rhoella/rhoella, regenerated
 * and byte-checked in CI); the landscape rows quote dated public
 * sources — every status names the URL it can be checked against.
 * Verified 2026-12-31.
 */
export interface Mf2Leg {
  leg: string
  runtime: string
  runner: string
  href: string
}

const REPO = 'https://github.com/rhoella/rhoella/blob/main'
const RS = 'https://github.com/rhoella/rhoella-rs/blob/main'
const TS = 'https://github.com/rhoella/rhoella-ts/blob/main'
const PY = 'https://github.com/rhoella/rhoella-py/blob/main'

/** The four runtimes that run the vendored official suite themselves. */
export const MF2_LEGS: Mf2Leg[] = [
  {
    leg: 'Ruby (reference)',
    runtime: 'reference engine',
    runner: 'tools/mf2_conformance.rb',
    href: `${REPO}/tools/mf2_conformance.rb`,
  },
  {
    leg: 'Rust',
    runtime: 'core',
    runner: 'tests/mf2_suite.rs',
    href: `${RS}/tests/mf2_suite.rs`,
  },
  {
    leg: 'TypeScript',
    runtime: 'Node + WebAssembly',
    runner: 'test_mf2_suite.ts',
    href: `${TS}/test_mf2_suite.ts`,
  },
  {
    leg: 'Python',
    runtime: 'pure Python + PyO3',
    runner: 'test_mf2_suite.py',
    href: `${PY}/test_mf2_suite.py`,
  },
]

export interface Mf2LandscapeRow {
  implementation: string
  status: string
  checked: string
  sources: { label: string; href: string }[]
}

const link = (label: string, href: string) => ({ label, href })

/** Where the specification and the other implementations stand. */
export const MF2_LANDSCAPE: Mf2LandscapeRow[] = [
  {
    implementation: 'Unicode MessageFormat 2 (the specification)',
    status:
      'Stable since CLDR 47 (2025-03-13), refined through CLDR 48 and 49 — “Unicode MessageFormat”.',
    checked: '2026-12-31',
    sources: [
      link('spec README (pinned commit)', 'https://github.com/unicode-org/message-format-wg/blob/f7de92a0593b2700e57bddc28233f17ea0876549/spec/README.md'),
      link('unicode-org/message-format-wg', 'https://github.com/unicode-org/message-format-wg'),
      link('CLDR 47', 'https://cldr.unicode.org/downloads/cldr-47'),
    ],
  },
  {
    implementation: 'ICU 79 — C++ and Java',
    status:
      'The C++ and Java implementations of MessageFormat 2.0 are updated to CLDR 49; part of the API remains technology preview (ICU 79, 2026-10-22).',
    checked: '2026-12-31',
    sources: [link('ICU 79 release notes', 'https://unicode-org.github.io/icu/download/79.html')],
  },
  {
    implementation: 'ICU4X — icu_experimental::messageformat',
    status:
      'Parser rebuild in progress: functions, options and attributes (#8789); declarations and quoted patterns (#9025); `.match` parsing (#9066, opened 2026-12-24).',
    checked: '2026-12-31',
    sources: [
      link('PR #8789', 'https://github.com/unicode-org/icu4x/pull/8789'),
      link('PR #9025', 'https://github.com/unicode-org/icu4x/pull/9025'),
      link('PR #9066', 'https://github.com/unicode-org/icu4x/pull/9066'),
    ],
  },
  {
    implementation: 'JavaScript — messageformat 4.1',
    status:
      'The Intl.MessageFormat polyfill (4.1, October 2026); it also compiles ICU MessageFormat (MF1) and Fluent.',
    checked: '2026-12-31',
    sources: [link('Locize: MessageFormat 2 and i18next, 2026', 'https://www.locize.com/blog/messageformat-2-i18next')],
  },
  {
    implementation: 'FormatJS — intl-messageformat 13.1',
    status: 'MF1 only (13.1.0 released 2026-12-29).',
    checked: '2026-12-31',
    sources: [
      link('intl-messageformat 13.1.0 release', 'https://github.com/formatjs/formatjs/releases/tag/intl-messageformat%4013.1.0'),
    ],
  },
  {
    implementation: 'TC39 Intl.MessageFormat',
    status:
      'The proposal README records Stage 1; the tracking issue is titled “This proposal is stuck”; industry reporting notes roughly a dozen organisations using MF2 in production would likely be required to advance it. No browser ships it.',
    checked: '2026-12-31',
    sources: [
      link('proposal README', 'https://github.com/tc39/proposal-intl-messageformat'),
      link('issue #49', 'https://github.com/tc39/proposal-intl-messageformat/issues/49'),
      link('Locize: MessageFormat 2 and i18next, 2026', 'https://www.locize.com/blog/messageformat-2-i18next'),
    ],
  },
  {
    implementation: 'Adoption — i18next-mf2',
    status:
      'Early: the i18next-mf2 plugin (on messageformat 4.1 since October 2026) had about 47 weekly npm downloads in early October 2026, far behind the MF1 i18next-icu plugin.',
    checked: '2026-12-31',
    sources: [link('Locize: MessageFormat 2 and i18next, 2026', 'https://www.locize.com/blog/messageformat-2-i18next')],
  },
]

/** The evidence links for rhoella's own row. */
export const MF2_REPORT = {
  json: `${REPO}/docs/messageformat2-conformance.json`,
  markdown: `${REPO}/docs/messageformat2-conformance.md`,
  vendorSuite: 'https://github.com/rhoella/rhoella/tree/main/testsuite/mf2',
  migration: '/specs/mf2-migration/',
  spec: '/specs/messageformat2/',
}
