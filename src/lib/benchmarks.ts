/*
 * The head-to-head benchmark numbers the site publishes — one source for
 * every page that quotes them. Measured with `cargo bench --bench head2head`
 * (rhoella-rs benches/head2head.rs, rhoella/rhoella#396) at rhoella 0.3.63
 * against fluent-rs 0.17 on 2026-12-27: criterion median estimates, short
 * sampling (20 samples × 3 s, 1 s warm-up). Both engines go through their
 * message-level bundle API on the same sources (en-US, isolation marks
 * off, the same arguments) and the bench refuses to measure unless the two
 * produce identical strings for every message. Re-run the command and
 * update this file to refresh.
 */
export interface BenchmarkRow {
  group: string
  bench: string
  rhoella: string
  fluent: string
  note?: string
}

export const BENCHMARKS = {
  measured: '2026-12-27',
  host: 'Apple M1 Max (arm64), macOS 14.7',
  rustc: '1.100.1',
  rhoella: '0.3.63',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head -- --warm-up-time 1 --measurement-time 3 --sample-size 20',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/head2head.rs',
  // Median of the criterion estimate; "parse → bundle" builds the bundle
  // from the source the way a host does at start-up, "format" renders one
  // message from that bundle.
  rows: [
    { group: 'parse → bundle', bench: '8 messages (255 B)', rhoella: '8.9 µs', fluent: '9.6 µs' },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', rhoella: '432 µs', fluent: '470 µs' },
    { group: 'format', bench: 'variables — Hello, { $who }!', rhoella: '403 ns', fluent: '364 ns' },
    { group: 'format', bench: 'plural select — { $count -> [one] … *[other] … }', rhoella: '27.3 µs', fluent: '1.39 µs', note: 'the CLDR-backed plural evaluation: tracked as a perf issue' },
    { group: 'format', bench: 'term reference — { -term }', rhoella: '429 ns', fluent: '833 ns' },
    { group: 'format', bench: 'term with an argument — { -term(param: "x") }', rhoella: '344 ns', fluent: '1.03 µs' },
    { group: 'cold start', bench: 'parse the file + format one message', rhoella: '17.8 µs', fluent: '11.0 µs' },
  ] as BenchmarkRow[],
}
