/*
 * The head-to-head benchmark numbers the site publishes — one source for
 * every page that quotes them. Measured with `cargo bench --bench head2head
 * --bench cold` (rhoella-rs benches/head2head.rs and benches/cold.rs,
 * rhoella/rhoella#396, rhoella-rs#103) at rhoella 0.3.82 against fluent-rs
 * 0.17 on 2027-01-01: the bench gate's post-merge run on GitHub Actions
 * (ubuntu-latest runner, x86_64, rustc 1.101.0), criterion defaults (100
 * samples × 5 s after a 3 s warm-up, median estimates). Both engines go
 * through their message-level bundle API on the same sources (en-US,
 * isolation marks off, the same arguments) and the bench refuses to
 * measure unless the two produce identical strings for every message.
 * Re-run the command and update this file to refresh (tools/bench_refresh.rb
 * prints this block from the gate's artifact; docs/benchmarks.md is the
 * methodology). The CI paired cross-engine gate (examples/paired.rs, thread
 * CPU time) is the authoritative bar: it passed all seven rows ≤ fluent-rs
 * on this tree; single criterion runs carry runner noise on the ns rows.
 */
export interface BenchmarkRow {
  group: string
  bench: string
  rhoella: string
  fluent: string
  note?: string
}

export const BENCHMARKS = {
  measured: '2027-01-01',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  rustc: '1.101.0',
  rhoella: '0.3.82',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head --bench cold',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/head2head.rs',
  // Median of the criterion estimate; "parse → bundle" builds the bundle
  // from the source the way a host does at start-up, "format" renders one
  // message from that bundle.
  rows: [
    { group: 'parse → bundle', bench: '8 messages (282 B)', rhoella: '977 ns', fluent: '1.27 µs' },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', rhoella: '38.2 µs', fluent: '94.65 µs' },
    { group: 'format', bench: 'variables — Hello, { $who }!', rhoella: '49 ns', fluent: '49 ns' },
    { group: 'format', bench: 'plural select — { $count -> [one] … *[other] … }', rhoella: '107 ns', fluent: '252 ns', note: 'the CLDR rules compile once into a condition tree in the context layer (rhoella-rs#101)' },
    { group: 'format', bench: 'term reference — { -term }', rhoella: '54 ns', fluent: '48 ns' },
    { group: 'format', bench: 'term with an argument — { -term(param: "x") }', rhoella: '76 ns', fluent: '83 ns' },
    { group: 'cold start', bench: 'parse the file + format one message', rhoella: '1.02 µs', fluent: '1.46 µs' },
  ] as BenchmarkRow[],
}

/*
 * The eight-engine board (rhoella-rs#124, extended by #146): rhoella against
 * fluent-rs, the ICU4X formatters, the JS Fluent engines (fluent.js,
 * intl-messageformat) and the newer rivals (FormatJS's Rust formatters,
 * the JS messageformat 4 MF2 polyfill) on the same sources, from the
 * `fourway` job of the bench gate (run 53151096130 on rhoella 0.3.82,
 * 2027-01-01; Node 22; icu 2.4.0, @fluent/bundle 0.19.1,
 * intl-messageformat 13.1.0, formatjs_icu_messageformat 0.4.0,
 * formatjs_intl 2.3.0, messageformat 4.1.0). The harness asserts
 * identical output from every engine for every row before any number is
 * reported. Rows marked ICU4X compare rhoella's CLDR primitives with
 * ICU4X's (matched CLDR release, different APIs); "(×)" is that engine's
 * time divided by rhoella's.
 */
export interface FourwayRow {
  label: string
  rhoella: string
  fluent: string
  icu4x?: string
  fluentjs?: string
  intlMessageformat?: string
  formatjsIcu?: string
  formatjsIntl?: string
  messageformat?: string
}

export const FOURWAY = {
  measured: '2027-01-01',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  engines: 'rhoella 0.3.82 · fluent-rs 0.17 · ICU4X icu 2.4.0 (compiled data) · @fluent/bundle 0.19.1 · intl-messageformat 13.1.0 · formatjs_icu_messageformat 0.4.0 · formatjs_intl 2.3.0 · messageformat 4.1.0 · Node 22',
  command: 'ruby tools/fourway.rb',
  harness: 'https://github.com/rhoella/rhoella-rs/tree/main/benches/fourway',
  rows: [
    { label: 'parse → bundle — 8 messages (282 B)', rhoella: '1.06 µs', fluent: '1.5 µs', fluentjs: '7.5 µs', formatjsIcu: '6.66 µs', formatjsIntl: '15.29 µs', messageformat: '64.79 µs' },
    { label: 'parse → bundle — 200 messages (15.9 KB)', rhoella: '44.33 µs', fluent: '92.1 µs', fluentjs: '295 µs', formatjsIcu: '109 µs', formatjsIntl: '208 µs', messageformat: '1.22 ms' },
    { label: 'format — variables: Hello, { $who }!', rhoella: '51 ns', fluent: '59 ns', fluentjs: '172 ns', intlMessageformat: '142 ns', formatjsIcu: '213 ns', formatjsIntl: '284 ns', messageformat: '145 ns' },
    { label: 'format — plural select', rhoella: '126 ns', fluent: '339 ns', fluentjs: '1.7 µs', intlMessageformat: '1.5 µs', formatjsIcu: '750 ns', formatjsIntl: '539 ns', messageformat: '50.46 µs' },
    { label: 'format — term reference: { -term }', rhoella: '59 ns', fluent: '58 ns', fluentjs: '221 ns' },
    { label: 'format — term with an argument: { -term(param: "x") }', rhoella: '92 ns', fluent: '99 ns', fluentjs: '238 ns' },
    { label: 'cold start — parse the file + format one message', rhoella: '1.12 µs', fluent: '1.78 µs', fluentjs: '7.61 µs', intlMessageformat: '6.92 µs', formatjsIcu: '1.28 µs', formatjsIntl: '3.11 µs', messageformat: '6.08 µs' },
    { label: 'plural category — "1", en (rhoella primitive vs ICU4X)', rhoella: '46 ns', fluent: '', icu4x: '8 ns' },
    { label: 'number format — 1234567.89, en-US (rhoella primitive vs ICU4X)', rhoella: '36 ns', fluent: '', icu4x: '66 ns' },
    { label: 'list format — a, b, c, en (rhoella primitive vs ICU4X)', rhoella: '56 ns', fluent: '', icu4x: '40 ns' },
    { label: 'collation compare — "résumé" vs "resume", en (rhoella vs ICU4X)', rhoella: '244 ns', fluent: '', icu4x: '185 ns' },
  ] as FourwayRow[],
}
