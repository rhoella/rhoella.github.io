/*
 * The head-to-head benchmark numbers the site publishes — one source for
 * every page that quotes them. Measured with `cargo bench --bench head2head
 * --bench cold` (rhoella-rs benches/head2head.rs and benches/cold.rs,
 * rhoella/rhoella#396, rhoella-rs#103) at rhoella 0.3.78 against fluent-rs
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
  rhoella: '0.3.78',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head --bench cold',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/head2head.rs',
  // Median of the criterion estimate; "parse → bundle" builds the bundle
  // from the source the way a host does at start-up, "format" renders one
  // message from that bundle.
  rows: [
    { group: 'parse → bundle', bench: '8 messages (282 B)', rhoella: '1.79 µs', fluent: '1.86 µs' },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', rhoella: '84.19 µs', fluent: '125 µs' },
    { group: 'format', bench: 'variables — Hello, { $who }!', rhoella: '54 ns', fluent: '78 ns' },
    { group: 'format', bench: 'plural select — { $count -> [one] … *[other] … }', rhoella: '232 ns', fluent: '417 ns', note: 'the CLDR rules compile once into a condition tree in the context layer (rhoella-rs#101)' },
    { group: 'format', bench: 'term reference — { -term }', rhoella: '65 ns', fluent: '76 ns' },
    { group: 'format', bench: 'term with an argument — { -term(param: "x") }', rhoella: '105 ns', fluent: '121 ns' },
    { group: 'cold start', bench: 'parse the file + format one message', rhoella: '2.14 µs', fluent: '2.2 µs' },
  ] as BenchmarkRow[],
}

/*
 * The four-way board (rhoella-rs#124): rhoella against fluent-rs, the
 * ICU4X formatters and the JS Fluent engines on the same sources, from
 * the `fourway` job of the bench gate (run 52954844704 on rhoella 0.3.78,
 * 2026-12-31; Node 22; icu 2.4.0, @fluent/bundle 0.19.1,
 * intl-messageformat 13.1.0). The harness asserts identical output from
 * every engine for every row before any number is reported. Rows marked
 * ICU4X compare rhoella's CLDR primitives with ICU4X's (matched CLDR
 * release, different APIs); "(×)" is that engine's time divided by
 * rhoella's.
 */
export interface FourwayRow {
  label: string
  rhoella: string
  fluent: string
  icu4x?: string
  fluentjs?: string
  intlMessageformat?: string
}

export const FOURWAY = {
  measured: '2026-12-31',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  engines: 'rhoella 0.3.78 · fluent-rs 0.17 · ICU4X icu 2.4.0 (compiled data) · @fluent/bundle 0.19.1 · intl-messageformat 13.1.0 · Node 22',
  command: 'ruby tools/fourway.rb',
  harness: 'https://github.com/rhoella/rhoella-rs/tree/main/benches/fourway',
  rows: [
    { label: 'parse → bundle — 8 messages (282 B)', rhoella: '1.31 µs', fluent: '1.35 µs', fluentjs: '7.04 µs' },
    { label: 'parse → bundle — 200 messages (15.9 KB)', rhoella: '64.04 µs', fluent: '90.96 µs', fluentjs: '301 µs' },
    { label: 'format — variables: Hello, { $who }!', rhoella: '42 ns', fluent: '52 ns', fluentjs: '173 ns', intlMessageformat: '123 ns' },
    { label: 'format — plural select', rhoella: '162 ns', fluent: '274 ns', fluentjs: '1.54 µs', intlMessageformat: '1.36 µs' },
    { label: 'format — term reference: { -term }', rhoella: '53 ns', fluent: '51 ns', fluentjs: '199 ns' },
    { label: 'format — term with an argument: { -term(param: "x") }', rhoella: '73 ns', fluent: '88 ns', fluentjs: '225 ns' },
    { label: 'cold start — parse the file + format one message', rhoella: '1.48 µs', fluent: '1.63 µs', fluentjs: '7.1 µs', intlMessageformat: '7.16 µs' },
    { label: 'plural category — "1", en (rhoella primitive vs ICU4X)', rhoella: '109 ns', fluent: '', icu4x: '11 ns' },
    { label: 'number format — 1234567.89, en-US (rhoella primitive vs ICU4X)', rhoella: '480 ns', fluent: '', icu4x: '65 ns' },
    { label: 'list format — a, b, c, en (rhoella primitive vs ICU4X)', rhoella: '3.08 µs', fluent: '', icu4x: '38 ns' },
    { label: 'collation compare — "résumé" vs "resume", en (rhoella vs ICU4X)', rhoella: '9.4 µs', fluent: '', icu4x: '215 ns' },
  ] as FourwayRow[],
}
