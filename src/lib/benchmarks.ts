/*
 * The head-to-head benchmark numbers the site publishes — one source for
 * every page that quotes them. Measured with `cargo bench --bench head2head
 * --bench cold` (rhoella-rs benches/head2head.rs and benches/cold.rs,
 * rhoella/rhoella#396, rhoella-rs#103) at rhoella 0.3.67 against fluent-rs
 * 0.17 on 2026-12-28: the bench gate's post-merge run on GitHub Actions
 * (ubuntu-latest runner, x86_64, rustc 1.101.0), criterion defaults (100
 * samples × 5 s after a 3 s warm-up, median estimates). Both engines go
 * through their message-level bundle API on the same sources (en-US,
 * isolation marks off, the same arguments) and the bench refuses to
 * measure unless the two produce identical strings for every message.
 * Re-run the command and update this file to refresh.
 */
export interface BenchmarkRow {
  group: string
  bench: string
  rhoella: string
  fluent: string
  note?: string
}

export const BENCHMARKS = {
  measured: '2026-12-28',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  rustc: '1.101.0',
  rhoella: '0.3.67',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head --bench cold',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/head2head.rs',
  // Median of the criterion estimate; "parse → bundle" builds the bundle
  // from the source the way a host does at start-up, "format" renders one
  // message from that bundle.
  rows: [
    { group: 'parse → bundle', bench: '8 messages (255 B)', rhoella: '2.15 µs', fluent: '1.65 µs' },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', rhoella: '102 µs', fluent: '121 µs' },
    { group: 'format', bench: 'variables — Hello, { $who }!', rhoella: '92 ns', fluent: '79 ns' },
    { group: 'format', bench: 'plural select — { $count -> [one] … *[other] … }', rhoella: '243 ns', fluent: '416 ns', note: 'the CLDR rules compile once into a condition tree in the context layer (rhoella-rs#101)' },
    { group: 'format', bench: 'term reference — { -term }', rhoella: '111 ns', fluent: '132 ns' },
    { group: 'format', bench: 'term with an argument — { -term(param: "x") }', rhoella: '115 ns', fluent: '175 ns' },
    { group: 'cold start', bench: 'parse the file + format one message', rhoella: '2.48 µs', fluent: '2.00 µs' },
  ] as BenchmarkRow[],
}
