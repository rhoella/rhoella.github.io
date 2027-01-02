/*
 * The conformance numbers the site publishes — one source for every
 * page that quotes a count, each with the artifact it can be checked
 * against. Counts reflect rhoella-testsuite v0.1.33 and
 * `ruby tools/run_behavior.rb` at rhoella 0.3.109; the MessageFormat 2
 * numbers are `ruby tools/mf2_conformance.rb` over the unicode-org suite
 * at commit f7de92a0593b (docs/messageformat2-conformance.md, rhoella
 * 0.3.91 — the full specification, 462/462; since rhoella#411 every leg
 * runs the suite itself: rhoella-rs 0.3.66, rhoella-ts 0.3.65,
 * rhoella-py 0.3.63).
 */
export const CONFORMANCE = {
  parserFixtures: 39,
  behaviorAsserts: 175,
  behaviorSkipped: 4,
  resolutionVectors: 113,
  coreVectors: 57,
  errorVectors: 8,
  parseErrorVectors: 48,
  punctuationProfiles: 11,
  punctuationLookups: 52,
  testLayers: 3,
  runtimes: 4,
  // MessageFormat 2 — the official unicode-org/message-format-wg suite
  // (test/tests/*.json, 16 files) at commit f7de92a0593b:
  mf2SuiteCommit: 'f7de92a0593b',
  mf2SuiteFiles: 16,
  mf2SuiteCases: 462,
  mf2CasesPass: 462,
  mf2StringCases: 259,
  mf2PartsCases: 20,
  mf2ErrorCases: 462,
  // Every runtime leg runs the official suite itself (rhoella#411): the
  // Ruby reference, the Rust core, TypeScript and Python — 462/462 each.
  mf2SuiteLegs: 4,
  mf2OracleCases: 182,
  // The CLDR family oracles generated from the Ruby reference and
  // replayed byte-identically by the Rust, TypeScript and Python legs
  // (docs/comparison-board.md in rhoella/rhoella).
  oracleFamilies: 43,
  oracleCases: 89005,
  sweepCases: 3264,
  surfaces: 193,
} as const

export const EVIDENCE = {
  testsuite: 'https://github.com/rhoella/rhoella-testsuite',
  fixtures: 'https://github.com/rhoella/rhoella-testsuite/tree/main/upstream/fixtures',
  behavior: 'https://github.com/rhoella/rhoella-testsuite/tree/main/upstream/behavior',
  vectors: 'https://github.com/rhoella/rhoella-testsuite/tree/main/semantics/expected',
  manifest: 'https://github.com/rhoella/rhoella-testsuite/blob/main/manifest.json',
  importNotes: 'https://github.com/rhoella/rhoella-testsuite/blob/main/upstream/IMPORT.md',
  behaviorRunner: 'https://github.com/rhoella/rhoella/blob/main/tools/run_behavior.rb',
  conformanceRunner: 'https://github.com/rhoella/rhoella/blob/main/tools/run_conformance.rb',
  vectorGenerator: 'https://github.com/rhoella/rhoella/blob/main/tools/gen_vectors.rb',
  mf2Conformance: 'https://github.com/rhoella/rhoella/blob/main/docs/messageformat2-conformance.md',
  mf2ConformanceRunner: 'https://github.com/rhoella/rhoella/blob/main/tools/mf2_conformance.rb',
  mf2SuiteLegs: {
    ruby: 'https://github.com/rhoella/rhoella/blob/main/tools/mf2_conformance.rb',
    rust: 'https://github.com/rhoella/rhoella-rs/blob/main/tests/mf2_suite.rs',
    typescript: 'https://github.com/rhoella/rhoella-ts/blob/main/test_mf2_suite.ts',
    python: 'https://github.com/rhoella/rhoella-py/blob/main/test_mf2_suite.py',
  },
  mf2SuiteVendored: 'https://github.com/rhoella/rhoella/tree/main/testsuite/mf2',
  ci: {
    ruby: 'https://github.com/rhoella/rhoella/blob/main/.github/workflows/ci.yml',
    rust: 'https://github.com/rhoella/rhoella-rs/blob/main/.github/workflows/ci.yml',
    typescript: 'https://github.com/rhoella/rhoella-ts/blob/main/.github/workflows/ci.yml',
    python: 'https://github.com/rhoella/rhoella-py/blob/main/.github/workflows/ci.yml',
  },
} as const
