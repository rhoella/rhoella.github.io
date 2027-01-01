/*
 * The conformance / comparison board (rhoella/rhoella-rs#126): every row
 * names the tool or artifact it can be checked against. The source of
 * truth is `docs/comparison-board.md` in rhoella/rhoella, which quotes
 * the generators' and gates' own output; this file mirrors it for the
 * site. Numbers that live in @/lib/conformance are interpolated there.
 */
export interface BoardLink {
  label: string
  href: string
}

export interface BoardRow {
  measure: string
  result: string
  evidence: BoardLink[]
}

export interface BoardSection {
  id: string
  title: string
  intro: string
  rows: BoardRow[]
}

const REPO = 'https://github.com/rhoella/rhoella/blob/main'
const RS = 'https://github.com/rhoella/rhoella-rs/blob/main'

const link = (label: string, href: string): BoardLink => ({ label, href })

export const BOARD_SECTIONS: BoardSection[] = [
  {
    id: 'mf2',
    title: 'MessageFormat 2 — the official Unicode conformance suite',
    intro:
      'The unicode-org/message-format-wg suite (test/tests/*.json, 16 files, commit f7de92a0593b) is vendored byte for byte and every leg runs it itself. Where the spec and the other implementations stand is on the MF2 conformance leaderboard.',
    rows: [
      {
        measure: 'Official suite, all cases',
        result: '462 / 462 in each of the four legs (Ruby, Rust, TypeScript, Python)',
        evidence: [
          link('messageformat2-conformance.md', `${REPO}/docs/messageformat2-conformance.md`),
          link('messageformat2-conformance.json', `${REPO}/docs/messageformat2-conformance.json`),
          link('MF2 leaderboard', '/conformance/mf2/'),
          link('vendored suite', 'https://github.com/rhoella/rhoella/tree/main/testsuite/mf2'),
        ],
      },
      {
        measure: 'String / parts / error assertions',
        result: '259 / 259 strings · 20 / 20 parts · 462 / 462 errors (in order)',
        evidence: [link('tools/mf2_conformance.rb', `${REPO}/tools/mf2_conformance.rb`)],
      },
      {
        measure: 'MF2 semantic oracle (non-suite cases, four legs)',
        result: '185 cases, byte-identical',
        evidence: [link('tools/mf2_oracle.rb', `${REPO}/tools/mf2_oracle.rb`)],
      },
      {
        measure: 'Adoption and migration guide',
        result: 'what MF2 is, the dated ecosystem status, and the ICU MF1 / Fluent translation tables',
        evidence: [link('mf2-migration.md', '/specs/mf2-migration/')],
      },
    ],
  },
  {
    id: 'fluent',
    title: 'Fluent — upstream conformance and behaviour',
    intro:
      'The fluent-rs behaviour fixtures and the upstream parser fixtures, run in every runtime’s CI with a count gate.',
    rows: [
      {
        measure: 'fluent-rs behaviour suite (upstream pin 0f87afbb, 17 fixtures)',
        result: '175 asserts pass, 4 skipped (1 whole-suite bomb + 3 documented upstream flags)',
        evidence: [
          link('tools/run_behavior.rb', `${REPO}/tools/run_behavior.rb`),
          link('behavior manifest', 'https://github.com/rhoella/rhoella-testsuite/blob/main/upstream/behavior/manifest.json'),
          link('RUNTIME-CONTRACT.md', `${REPO}/RUNTIME-CONTRACT.md`),
        ],
      },
      {
        measure: 'Upstream Fluent parser fixtures',
        result: '39 fixtures match the manifest',
        evidence: [link('tools/run_conformance.rb', `${REPO}/tools/run_conformance.rb`)],
      },
      {
        measure: 'Semantics vectors (four legs, byte-identical)',
        result: 'core 57 · errors 8 · parse-errors 48 · punctuation 11 profiles / 52 lookups',
        evidence: [link('testsuite/semantics/expected', 'https://github.com/rhoella/rhoella-testsuite/tree/main/semantics/expected')],
      },
      {
        measure: 'Fluent default-function oracle (NUMBER options, DATETIME)',
        result: '299 cases (166 NUMBER + 133 DATETIME), replayed by every leg',
        evidence: [link('tools/fluent_functions_oracle.rb', `${REPO}/tools/fluent_functions_oracle.rb`)],
      },
    ],
  },
  {
    id: 'cldr',
    title: 'CLDR family oracles — the Ruby reference is the arbiter',
    intro:
      'Every locale-surface oracle is generated from the Ruby reference (sealed CLDR 49.1.0) and asserted byte-identically by the Rust, TypeScript and Python legs.',
    rows: [
      {
        measure: 'CLDR family oracles',
        result: '43 oracle families, 89,005 cases — the 40-family CLDR table in the comparison board (78,747 cases) plus the 2027-01 case-mapping (8,737), catalog-workflow (25) and supplementary-register (1,496) oracles',
        evidence: [link('docs/comparison-board.md', `${REPO}/docs/comparison-board.md`)],
      },
      {
        measure: 'CLDR sweep across the public surface',
        result: '3,264 cases (34 surfaces × 96 locales)',
        evidence: [link('testsuite/fuzz/sweep.json', 'https://github.com/rhoella/rhoella-testsuite/tree/main')],
      },
      {
        measure: 'Cross-leg surface parity matrix',
        result: '193 surfaces (rhoella-testsuite v0.1.33)',
        evidence: [link('tools/surface_manifest.rb', `${REPO}/tools/surface_manifest.rb`)],
      },
      {
        measure: 'Sealed package verification',
        result: '1,332 artifacts + 727 baked binaries, manifest SHA-256 seals, 67 family schemas',
        evidence: [link('tools/verify_cldr.rb', 'https://github.com/rhoella/rhoella-cldr/blob/main/tools/verify_cldr.rb')],
      },
    ],
  },
  {
    id: 'icu',
    title: 'ICU gates — ICU is the independent oracle (Node Intl, full ICU)',
    intro:
      'These gates drive ICU through Node’s Intl (Node v24.24.0, ICU 78.3, bundled CLDR 48.0 vs the baked CLDR 49.1.0) and compare rhoella’s engine and config against it. Differences must match a documented ruling — an undocumented difference fails the gate.',
    rows: [
      {
        measure: 'Collation, per-locale tailorings (Intl.Collator)',
        result: '36 locales, 948,060 pairs — 0 strict disagreements, 0 lost distinctions',
        evidence: [
          link('tools/collation_gate_tailored.rb', `${REPO}/tools/collation_gate_tailored.rb`),
          link('docs/collation.md', `${REPO}/docs/collation.md`),
        ],
      },
      {
        measure: 'Collation runtime options (sensitivity, numeric, case-first, ignore punctuation)',
        result: '12 option sets × 1,540 pairs + 16 search vectors — 0 strict, 0 lost',
        evidence: [link('tools/collation_options_oracle.rb', `${REPO}/tools/collation_options_oracle.rb`)],
      },
      {
        measure: 'UCA 16.0.0 root collation (CollationTest)',
        result: '206,311 pairs in rhoella-rs (tests/collation.rs)',
        evidence: [link('tests/collation.rs', `${RS}/tests/collation.rs`)],
      },
      {
        measure: 'Intl.PluralRules differential',
        result: '58,560 cases — 58,064 pass, 496 ruled drift (CLDR 49.1 vs ICU’s CLDR 48.0), 0 findings, 0 undocumented',
        evidence: [
          link('tools/intl_differential_gate.rb', `${REPO}/tools/intl_differential_gate.rb`),
          link('docs/intl-differential.md', `${REPO}/docs/intl-differential.md`),
        ],
      },
      {
        measure: 'Intl.NumberFormat + DisplayNames differential',
        result: '9,984 cases — 9,747 pass, 237 ruled drift, 0 undocumented',
        evidence: [link('tools/intl_differential_gate.rb', `${REPO}/tools/intl_differential_gate.rb`)],
      },
      {
        measure: 'Intl.DateTimeFormat + DisplayNames differential',
        result: '6,058 cases — 5,201 pass, 723 ruled drift, 134 ruled boundary, 0 undocumented',
        evidence: [link('tools/intl_differential_gate.rb', `${REPO}/tools/intl_differential_gate.rb`)],
      },
      {
        measure: 'Node Intl.Segmenter differential + UCD 18.0.0 break tests',
        result: 'Intl.Segmenter 3,248 cases (10 ruled ICU dictionary differences, 3 ruled icu-gb9c-revision — ICU 78.3 is Unicode 17) · UCD 18.0.0 break tests 22,655 cases — 0 ruled (grapheme 853/853, word 1,944/1,944, sentence 512/512, line 19,346/19,346; Unicode 18 overrides in rhoella-cldr 0.2.54/0.2.56) · 0 undocumented',
        evidence: [
          link('tools/segmentation_gate.rb', `${REPO}/tools/segmentation_gate.rb`),
          link('tools/line_break_gate.rb', `${REPO}/tools/line_break_gate.rb`),
          link('docs/segmentation.md', `${REPO}/docs/segmentation.md`),
        ],
      },
      {
        measure: 'ICU uconv transliteration gate',
        result: 'uconv gate 108 cases — 105 agree, 3 ruled, 0 undocumented (ICU 78.3 / CLDR 48.0) · CLDR ICU testData cross-check: 191 files, 238,748 cases, 238,531 pass, 217 documented (CLDR data/test inconsistency 215, pre-existing 2)',
        evidence: [
          link('tools/transforms_gate.rb', `${REPO}/tools/transforms_gate.rb`),
          link('docs/transforms.md', `${REPO}/docs/transforms.md`),
        ],
      },
    ],
  },
  {
    id: 'icu4x',
    title: 'ICU4X differential harness — the Rust-space rival',
    intro:
      'rhoella-rs/benches/icu4x runs rhoella against ICU4X 2.4 (icu 2.4.0, compiled data CLDR 49.0.0) over fixed corpora on the four overlapping CLDR surfaces. Every difference must match a documented cause in the harness taxonomy; an undocumented difference fails --check.',
    rows: [
      {
        measure: 'Plural category — 304 numbers × 96 locales × cardinal + ordinal',
        result: '58,368 cases — 58,261 agree, 107 ruled (icu4x-sr-latn-lookup)',
        evidence: [link('benches/icu4x/src/plural.rs', `${RS}/benches/icu4x/src/plural.rs`)],
      },
      {
        measure: 'Collation order — root + 63 tailorings × 417 strings (order compared, not keys)',
        result: '64 cases — 63 agree, 1 ruled (fr-ca-backwards-secondary)',
        evidence: [link('benches/icu4x/src/collation.rs', `${RS}/benches/icu4x/src/collation.rs`)],
      },
      {
        measure: 'Date skeleton output shape — 9 skeletons × 96 locales × 2 instants',
        result: '1,343 cases — 1,035 agree, 308 ruled (icu4x-surface-gap 288, semantic-skeleton-length 18, semantic-skeleton-order 2)',
        evidence: [link('benches/icu4x/src/date_shape.rs', `${RS}/benches/icu4x/src/date_shape.rs`)],
      },
      {
        measure: 'Display names — 80 languages + 36 scripts + 78 territories × 95 locales',
        result: '18,430 cases — 18,418 agree, 12 ruled (icu4x-data-gap: the English script name “Thai” is absent in ICU4X)',
        evidence: [link('benches/icu4x/src/names.rs', `${RS}/benches/icu4x/src/names.rs`)],
      },
      {
        measure: 'Total, with the expected-difference taxonomy',
        result: '78,205 cases — 77,777 agree, 428 differ, all 428 ruled across 6 causes, 0 undocumented',
        evidence: [
          link('docs/icu4x-differential.md', `${REPO}/docs/icu4x-differential.md`),
          link('the icu4x CI job', `${RS}/.github/workflows/bench.yml`),
        ],
      },
    ],
  },
]
