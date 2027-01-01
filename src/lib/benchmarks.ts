/*
 * The head-to-head benchmark numbers the site publishes — one source for
 * every page that quotes them. Measured with `cargo bench --bench head2head
 * --bench cold` (rhoella-rs benches/head2head.rs and benches/cold.rs,
 * rhoella/rhoella#396, rhoella-rs#103) at rhoella 0.3.79 against fluent-rs
 * 0.17 on 2026-12-31: the bench gate's post-merge run on GitHub Actions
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
  measured: '2026-12-31',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  rustc: '1.101.0',
  rhoella: '0.3.79',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head --bench cold',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/head2head.rs',
  // Median of the criterion estimate; "parse → bundle" builds the bundle
  // from the source the way a host does at start-up, "format" renders one
  // message from that bundle.
  rows: [
    { group: 'parse → bundle', bench: '8 messages (282 B)', rhoella: '1.02 µs', fluent: '1.17 µs' },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', rhoella: '54.84 µs', fluent: '79.79 µs' },
    { group: 'format', bench: 'variables — Hello, { $who }!', rhoella: '31 ns', fluent: '47 ns' },
    { group: 'format', bench: 'plural select — { $count -> [one] … *[other] … }', rhoella: '94 ns', fluent: '250 ns', note: 'the CLDR rules compile once into a condition tree in the context layer (rhoella-rs#101)' },
    { group: 'format', bench: 'term reference — { -term }', rhoella: '39 ns', fluent: '44 ns' },
    { group: 'format', bench: 'term with an argument — { -term(param: "x") }', rhoella: '65 ns', fluent: '76 ns' },
    { group: 'cold start', bench: 'parse the file + format one message', rhoella: '1.23 µs', fluent: '1.33 µs' },
  ] as BenchmarkRow[],
}

/*
 * The eight-engine board (rhoella-rs#124, extended by #146): rhoella against
 * fluent-rs, the ICU4X formatters, the JS Fluent engines (fluent.js,
 * intl-messageformat) and the newer rivals (FormatJS's Rust formatters,
 * the JS messageformat 4 MF2 polyfill) on the same sources, from the
 * `fourway` job of the bench gate (run 53047105041 on rhoella 0.3.79,
 * 2026-12-31; Node 22; icu 2.4.0, @fluent/bundle 0.19.1,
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
  measured: '2026-12-31',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  engines: 'rhoella 0.3.79 · fluent-rs 0.17 · ICU4X icu 2.4.0 (compiled data) · @fluent/bundle 0.19.1 · intl-messageformat 13.1.0 · formatjs_icu_messageformat 0.4.0 · formatjs_intl 2.3.0 · messageformat 4.1.0 · Node 22',
  command: 'ruby tools/fourway.rb',
  harness: 'https://github.com/rhoella/rhoella-rs/tree/main/benches/fourway',
  rows: [
    { label: 'parse → bundle — 8 messages (282 B)', rhoella: '1.19 µs', fluent: '1.23 µs', fluentjs: '6.12 µs', formatjsIcu: '5.59 µs', formatjsIntl: '14.33 µs', messageformat: '55.69 µs' },
    { label: 'parse → bundle — 200 messages (15.9 KB)', rhoella: '56.94 µs', fluent: '82.28 µs', fluentjs: '263 µs', formatjsIcu: '85.9 µs', formatjsIntl: '179 µs', messageformat: '1.09 ms' },
    { label: 'format — variables: Hello, { $who }!', rhoella: '37 ns', fluent: '44 ns', fluentjs: '143 ns', intlMessageformat: '116 ns', formatjsIcu: '174 ns', formatjsIntl: '244 ns', messageformat: '127 ns' },
    { label: 'format — plural select', rhoella: '108 ns', fluent: '248 ns', fluentjs: '1.28 µs', intlMessageformat: '1.17 µs', formatjsIcu: '590 ns', formatjsIntl: '416 ns', messageformat: '38.41 µs' },
    { label: 'format — term reference: { -term }', rhoella: '47 ns', fluent: '47 ns', fluentjs: '177 ns' },
    { label: 'format — term with an argument: { -term(param: "x") }', rhoella: '77 ns', fluent: '83 ns', fluentjs: '197 ns' },
    { label: 'cold start — parse the file + format one message', rhoella: '1.33 µs', fluent: '1.38 µs', fluentjs: '6.12 µs', intlMessageformat: '6.2 µs', formatjsIcu: '972 ns', formatjsIntl: '2.61 µs', messageformat: '5.51 µs' },
    { label: 'plural category — "1", en (rhoella primitive vs ICU4X)', rhoella: '52 ns', fluent: '', icu4x: '7 ns' },
    { label: 'number format — 1234567.89, en-US (rhoella primitive vs ICU4X)', rhoella: '134 ns', fluent: '', icu4x: '56 ns' },
    { label: 'list format — a, b, c, en (rhoella primitive vs ICU4X)', rhoella: '60 ns', fluent: '', icu4x: '29 ns' },
    { label: 'collation compare — "résumé" vs "resume", en (rhoella vs ICU4X)', rhoella: '418 ns', fluent: '', icu4x: '171 ns' },
  ] as FourwayRow[],
}
