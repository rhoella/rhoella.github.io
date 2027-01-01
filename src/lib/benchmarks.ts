/*
 * The head-to-head benchmark numbers the site publishes — one source for
 * every page that quotes them. Measured with `cargo bench --bench head2head
 * --bench cold` (rhoella-rs benches/head2head.rs and benches/cold.rs,
 * rhoella/rhoella#396, rhoella-rs#103) at rhoella 0.3.81 against fluent-rs
 * 0.17 on 2027-01-01: the bench gate's post-merge run on GitHub Actions
 * (ubuntu-latest runner, x86_64, rustc 1.101.0), criterion defaults (100
 * samples × 5 s after a 3 s warm-up, median estimates). Both engines go
 * through their message-level bundle API on the same sources (en-US,
 * isolation marks off, the same arguments) and the bench refuses to
 * measure unless the two produce identical strings for every message.
 * Re-run the command and update this file to refresh (tools/bench_refresh.rb
 * prints this block from the gate's artifact; docs/benchmarks.md is the
 * methodology).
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
  rhoella: '0.3.81',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head --bench cold',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/head2head.rs',
  // Median of the criterion estimate; "parse → bundle" builds the bundle
  // from the source the way a host does at start-up, "format" renders one
  // message from that bundle.
  rows: [
    { group: 'parse → bundle', bench: '8 messages (282 B)', rhoella: '1.46 µs', fluent: '1.91 µs' },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', rhoella: '55.56 µs', fluent: '126 µs' },
    { group: 'format', bench: 'variables — Hello, { $who }!', rhoella: '63 ns', fluent: '69 ns' },
    { group: 'format', bench: 'plural select — { $count -> [one] … *[other] … }', rhoella: '169 ns', fluent: '412 ns', note: 'the CLDR rules compile once into a condition tree in the context layer (rhoella-rs#101)' },
    { group: 'format', bench: 'term reference — { -term }', rhoella: '68 ns', fluent: '73 ns' },
    { group: 'format', bench: 'term with an argument — { -term(param: "x") }', rhoella: '106 ns', fluent: '125 ns' },
    { group: 'cold start', bench: 'parse the file + format one message', rhoella: '1.51 µs', fluent: '2.16 µs' },
  ] as BenchmarkRow[],
}

/*
 * The eight-engine board (rhoella-rs#124, extended by #146): rhoella against
 * fluent-rs, the ICU4X formatters, the JS Fluent engines (fluent.js,
 * intl-messageformat) and the newer rivals (FormatJS's Rust formatters,
 * the JS messageformat 4 MF2 polyfill) on the same sources, from the
 * `fourway` job of the bench gate (run 53124063777 on rhoella 0.3.81,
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
  engines: 'rhoella 0.3.81 · fluent-rs 0.17 · ICU4X icu 2.4.0 (compiled data) · @fluent/bundle 0.19.1 · intl-messageformat 13.1.0 · formatjs_icu_messageformat 0.4.0 · formatjs_intl 2.3.0 · messageformat 4.1.0 · Node 22',
  command: 'ruby tools/fourway.rb',
  harness: 'https://github.com/rhoella/rhoella-rs/tree/main/benches/fourway',
  rows: [
    { label: 'parse → bundle — 8 messages (282 B)', rhoella: '1.43 µs', fluent: '1.86 µs', fluentjs: '9.73 µs', formatjsIcu: '8.59 µs', formatjsIntl: '20.25 µs', messageformat: '97.02 µs' },
    { label: 'parse → bundle — 200 messages (15.9 KB)', rhoella: '55.8 µs', fluent: '118 µs', fluentjs: '420 µs', formatjsIcu: '131 µs', formatjsIntl: '271 µs', messageformat: '1.73 ms' },
    { label: 'format — variables: Hello, { $who }!', rhoella: '64 ns', fluent: '74 ns', fluentjs: '257 ns', intlMessageformat: '194 ns', formatjsIcu: '318 ns', formatjsIntl: '423 ns', messageformat: '220 ns' },
    { label: 'format — plural select', rhoella: '165 ns', fluent: '407 ns', fluentjs: '2.31 µs', intlMessageformat: '1.94 µs', formatjsIcu: '969 ns', formatjsIntl: '744 ns', messageformat: '91.09 µs' },
    { label: 'format — term reference: { -term }', rhoella: '72 ns', fluent: '75 ns', fluentjs: '326 ns' },
    { label: 'format — term with an argument: { -term(param: "x") }', rhoella: '114 ns', fluent: '136 ns', fluentjs: '364 ns' },
    { label: 'cold start — parse the file + format one message', rhoella: '1.56 µs', fluent: '2.2 µs', fluentjs: '10.15 µs', intlMessageformat: '10.39 µs', formatjsIcu: '1.66 µs', formatjsIntl: '3.96 µs', messageformat: '8.77 µs' },
    { label: 'plural category — "1", en (rhoella primitive vs ICU4X)', rhoella: '59 ns', fluent: '', icu4x: '10 ns' },
    { label: 'number format — 1234567.89, en-US (rhoella primitive vs ICU4X)', rhoella: '221 ns', fluent: '', icu4x: '86 ns' },
    { label: 'list format — a, b, c, en (rhoella primitive vs ICU4X)', rhoella: '92 ns', fluent: '', icu4x: '49 ns' },
    { label: 'collation compare — "résumé" vs "resume", en (rhoella vs ICU4X)', rhoella: '639 ns', fluent: '', icu4x: '251 ns' },
  ] as FourwayRow[],
}
