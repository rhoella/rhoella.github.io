/*
 * The benchmark numbers the site publishes — one source for every page that
 * quotes them. Every block below comes from a CI artifact of the main-push
 * bench gate at rhoella 0.3.84 (run 53284582923, 2027-01-02): the x86_64
 * ubuntu-latest lane and the ubuntu-24.04-arm lane, the allocation report,
 * the scaling block, the four-way board and (for rhoella/wasm) the
 * rhoella-ts wasm-bench artifact of the 0.3.83 release push. Ratios are
 * comparable across runner generations; absolute times are not.
 */
export interface BenchmarkRow {
  group: string
  bench: string
  rhoella: string
  fluent: string
  note?: string
}

export interface BenchmarkTable {
  measured: string
  host: string
  rustc: string
  rhoella: string
  fluentRs: string
  command: string
  harness: string
  rows: BenchmarkRow[]
}

/*
 * The head-to-head benchmarks (rhoella-rs benches/head2head.rs and
 * benches/cold.rs, rhoella/rhoella#396, rhoella-rs#103): rhoella against
 * fluent-rs 0.17 through both engines' message-level bundle API on the same
 * sources (en-US, isolation marks off, the same arguments). The bench
 * refuses to measure unless the two produce identical strings for every
 * message. criterion defaults (100 samples × 5 s after a 3 s warm-up,
 * median estimates); the bench gate's main-push artifact
 * (bench-refresh-push, run 53284582923) is the source — tools/bench_refresh.rb
 * prints this block from the artifact; docs/benchmarks.md is the methodology.
 * The CI paired cross-engine gate (examples/paired.rs, thread CPU time) is
 * the authoritative bar: it passed all seven rows ≤ fluent-rs on this tree
 * (and on the arm64 lane), while single criterion runs carry runner noise on
 * the nanosecond rows.
 */
export const BENCHMARKS: BenchmarkTable = {
  measured: '2027-01-02',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  rustc: '1.101.0',
  rhoella: '0.3.84',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head --bench cold --bench scaling',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/head2head.rs',
  // Median of the criterion estimate; "parse → bundle" builds the bundle
  // from the source the way a host does at start-up, "format" renders one
  // message from that bundle.
  rows: [
    { group: 'parse → bundle', bench: '8 messages (282 B)', rhoella: '1.14 µs', fluent: '1.53 µs' },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', rhoella: '42.2 µs', fluent: '96.11 µs' },
    { group: 'format', bench: 'variables — Hello, { $who }!', rhoella: '60 ns', fluent: '62 ns' },
    { group: 'format', bench: 'plural select — { $count -> [one] … *[other] … }', rhoella: '135 ns', fluent: '333 ns', note: 'the CLDR rules compile once into a condition tree in the context layer (rhoella-rs#101)' },
    { group: 'format', bench: 'term reference — { -term }', rhoella: '62 ns', fluent: '59 ns' },
    { group: 'format', bench: 'term with an argument — { -term(param: "x") }', rhoella: '97 ns', fluent: '108 ns' },
    { group: 'cold start', bench: 'parse the file + format one message', rhoella: '1.11 µs', fluent: '1.79 µs' },
  ] as BenchmarkRow[],
}

/*
 * The same seven criterion rows measured on GitHub's hosted arm64 runner
 * (bench-arm64 in the bench gate, rhoella-rs#177; artifact
 * bench-refresh-push-arm64, run 53284582923). The release ships linux
 * aarch64 builds and arm64 servers run them; the paired cross-engine gate
 * passes all seven rows on this host too (ratios 0.62×–0.90×).
 */
export const BENCHMARKS_ARM64: BenchmarkTable = {
  measured: '2027-01-02',
  host: 'GitHub Actions ubuntu-24.04-arm runner (aarch64)',
  rustc: '1.101.0',
  rhoella: '0.3.84',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head --bench cold --bench scaling',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/head2head.rs',
  rows: [
    { group: 'parse → bundle', bench: '8 messages (282 B)', rhoella: '1.22 µs', fluent: '1.83 µs' },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', rhoella: '44.16 µs', fluent: '110 µs' },
    { group: 'format', bench: 'variables — Hello, { $who }!', rhoella: '58 ns', fluent: '69 ns' },
    { group: 'format', bench: 'plural select — { $count -> [one] … *[other] … }', rhoella: '177 ns', fluent: '355 ns', note: 'the CLDR rules compile once into a condition tree in the context layer (rhoella-rs#101)' },
    { group: 'format', bench: 'term reference — { -term }', rhoella: '65 ns', fluent: '74 ns' },
    { group: 'format', bench: 'term with an argument — { -term(param: "x") }', rhoella: '96 ns', fluent: '122 ns' },
    { group: 'cold start', bench: 'parse the file + format one message', rhoella: '1.29 µs', fluent: '2.2 µs' },
  ] as BenchmarkRow[],
}

/*
 * The counting-allocator profile (rhoella-rs examples/alloc_report.rs,
 * rhoella-rs#176; artifact alloc-report-push.json, run 53284582923): mean
 * allocations, reallocations and bytes per operation over 200 iterations,
 * rhoella against fluent-rs on the same sources (lower is better).
 */
export interface AllocSide {
  allocs: number
  reallocs: number
  bytes: number
}

export interface AllocRow {
  label: string
  rhoella: AllocSide
  fluent: AllocSide
}

export const ALLOC = {
  measured: '2027-01-02',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  iterations: 200,
  command: 'cargo run --profile bench --example alloc_report',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/examples/alloc_report.rs',
  rows: [
    { label: 'bundle (8 messages)', rhoella: { allocs: 8.0, reallocs: 0.0, bytes: 2578.0 }, fluent: { allocs: 28.0, reallocs: 1.0, bytes: 7680.0 } },
    { label: 'bundle (200 messages)', rhoella: { allocs: 3.0, reallocs: 0.0, bytes: 90772.0 }, fluent: { allocs: 813.0, reallocs: 207.0, bytes: 548220.0 } },
    { label: 'cold start (8 messages)', rhoella: { allocs: 9.0, reallocs: 0.0, bytes: 2610.0 }, fluent: { allocs: 31.0, reallocs: 2.0, bytes: 8592.0 } },
    { label: 'format one message', rhoella: { allocs: 1.1, reallocs: 0.0, bytes: 39.0 }, fluent: { allocs: 1.0, reallocs: 1.0, bytes: 24.0 } },
  ] as AllocRow[],
}

/*
 * The scaling and throughput series (rhoella-rs benches/scaling.rs,
 * rhoella-rs#176; artifact scaling-refresh-push.ts, run 53284582923):
 * parse → bundle at 8 / 200 / 2,000 / 20,000 messages (the head2head corpus
 * generator; bytes is the exact .ftl source size, MB/s = bytes per median
 * second at 10^6 bytes/s), and formatting every message of the 200-message
 * corpus per iteration (400 message definitions; per-message = median /
 * messages).
 */
export interface ScalingRow {
  group: string
  bench: string
  messages: number
  bytes: number
  rhoella: string
  fluent: string
  ratio: string
  rhoellaMBps: number
  fluentMBps: number
}

export interface ScalingFormatAllRow {
  group: string
  bench: string
  messages: number
  rhoella: string
  fluent: string
  ratio: string
  rhoellaPerMessage: string
  fluentPerMessage: string
}

export const SCALING = {
  measured: '2027-01-02',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  rustc: '1.101.0',
  rhoella: '0.3.84',
  fluentRs: '0.17.0',
  command: 'cargo bench --bench head2head --bench cold --bench scaling',
  harness: 'https://github.com/rhoella/rhoella-rs/blob/main/benches/scaling.rs',
  rows: [
    { group: 'parse → bundle', bench: '8 messages (282 B)', messages: 8, bytes: 282, rhoella: '1.07 µs', fluent: '1.59 µs', ratio: '0.67×', rhoellaMBps: 264.8, fluentMBps: 177.1 },
    { group: 'parse → bundle', bench: '200 messages (15.9 KB)', messages: 200, bytes: 15940, rhoella: '40.63 µs', fluent: '96.37 µs', ratio: '0.42×', rhoellaMBps: 392.3, fluentMBps: 165.4 },
    { group: 'parse → bundle', bench: '2,000 messages (171 KB)', messages: 2000, bytes: 171340, rhoella: '422 µs', fluent: '995 µs', ratio: '0.42×', rhoellaMBps: 406.0, fluentMBps: 172.2 },
    { group: 'parse → bundle', bench: '20,000 messages (1.83 MB)', messages: 20000, bytes: 1833340, rhoella: '7.78 ms', fluent: '12.59 ms', ratio: '0.62×', rhoellaMBps: 235.5, fluentMBps: 145.7 },
  ] as ScalingRow[],
  formatAll: { group: 'format all messages', bench: '200-message bundle (400 messages)', messages: 400, rhoella: '34.5 µs', fluent: '31.2 µs', ratio: '1.11×', rhoellaPerMessage: '86 ns', fluentPerMessage: '78 ns' } as ScalingFormatAllRow,
}

/*
 * The eight-engine board (rhoella-rs#124, extended by #146, #174 and #175):
 * rhoella against fluent-rs, the ICU4X formatters, the JS Fluent engines
 * (fluent.js, intl-messageformat) and the newer rivals (FormatJS's Rust
 * formatters, the JS messageformat 4 MF2 polyfill) on the same sources, from
 * the `fourway` job of the bench gate (artifact fourway-board, run
 * 53284582923 on rhoella 0.3.84, 2027-01-02; Node 22; icu 2.4.0,
 * @fluent/bundle 0.19.1, intl-messageformat 13.1.0,
 * formatjs_icu_messageformat 0.4.0, formatjs_intl 2.3.0, messageformat 4.1.0).
 * The harness asserts identical output from every engine for every row
 * before any number is reported (all 18 rows agree across 8 engines). Rows
 * marked ICU4X compare rhoella's CLDR primitives with ICU4X's (matched CLDR
 * release, different APIs); "(×)" in the harness's markdown is that
 * engine's time divided by rhoella's.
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
  measured: '2027-01-02',
  host: 'GitHub Actions ubuntu-latest runner (x86_64)',
  engines: 'rhoella 0.3.84 · fluent-rs 0.17 · ICU4X icu 2.4.0 (compiled data) · @fluent/bundle 0.19.1 · intl-messageformat 13.1.0 · formatjs_icu_messageformat 0.4.0 · formatjs_intl 2.3.0 · messageformat 4.1.0 · Node 22',
  command: 'ruby tools/fourway.rb',
  harness: 'https://github.com/rhoella/rhoella-rs/tree/main/benches/fourway',
  rows: [
    { label: 'parse → bundle — 8 messages (282 B)', rhoella: '1.4 µs', fluent: '1.81 µs', fluentjs: '9.5 µs', formatjsIcu: '8.45 µs', formatjsIntl: '19.31 µs', messageformat: '96.23 µs' },
    { label: 'parse → bundle — 200 messages (15.9 KB)', rhoella: '53.69 µs', fluent: '118 µs', fluentjs: '414 µs', formatjsIcu: '135 µs', formatjsIntl: '267 µs', messageformat: '1.7 ms' },
    { label: 'format — variables: Hello, { $who }!', rhoella: '64 ns', fluent: '71 ns', fluentjs: '264 ns', intlMessageformat: '197 ns', formatjsIcu: '261 ns', formatjsIntl: '398 ns', messageformat: '225 ns' },
    { label: 'format — plural select', rhoella: '170 ns', fluent: '421 ns', fluentjs: '2.19 µs', intlMessageformat: '1.87 µs', formatjsIcu: '972 ns', formatjsIntl: '698 ns', messageformat: '90.71 µs' },
    { label: 'format — term reference: { -term }', rhoella: '73 ns', fluent: '72 ns', fluentjs: '321 ns' },
    { label: 'format — term with an argument: { -term(param: "x") }', rhoella: '113 ns', fluent: '120 ns', fluentjs: '356 ns' },
    { label: 'cold start — parse the file + format one message', rhoella: '1.52 µs', fluent: '2.16 µs', fluentjs: '9.78 µs', intlMessageformat: '9.95 µs', formatjsIcu: '1.53 µs', formatjsIntl: '3.81 µs', messageformat: '8.54 µs' },
    { label: 'plural category — "1", en (rhoella primitive vs ICU4X)', rhoella: '56 ns', fluent: '', icu4x: '12 ns' },
    { label: 'number format — 1234567.89, en-US (rhoella primitive vs ICU4X)', rhoella: '49 ns', fluent: '', icu4x: '82 ns' },
    { label: 'list format — a, b, c, en (rhoella primitive vs ICU4X)', rhoella: '60 ns', fluent: '', icu4x: '48 ns' },
    { label: 'collation compare — "résumé" vs "resume", en (rhoella vs ICU4X)', rhoella: '97 ns', fluent: '', icu4x: '254 ns' },
    { label: 'case upper — 85-char ASCII sentence, en (rhoella primitive vs ICU4X)', rhoella: '60 ns', fluent: '', icu4x: '1.57 µs' },
    { label: 'case lower — 85-char ASCII sentence, en (rhoella primitive vs ICU4X)', rhoella: '63 ns', fluent: '', icu4x: '1.59 µs' },
    { label: 'case upper — "istanbul", tr — dotted İ (rhoella primitive vs ICU4X)', rhoella: '192 ns', fluent: '', icu4x: '160 ns' },
    { label: 'case fold — Straße, Fußgänger, İstanbul (rhoella primitive vs ICU4X)', rhoella: '188 ns', fluent: '', icu4x: '488 ns' },
    { label: 'grapheme boundaries — 208-char corpus: emoji ZWJ, flags, marks, Hangul (rhoella primitive vs ICU4X)', rhoella: '2.54 µs', fluent: '', icu4x: '2.55 µs' },
    { label: 'word boundaries — 232-char corpus: contractions, digits, punctuation (rhoella primitive vs ICU4X)', rhoella: '1.22 µs', fluent: '', icu4x: '3.59 µs' },
    { label: 'sentence boundaries — 195-char corpus: periods, questions, exclamations (rhoella primitive vs ICU4X)', rhoella: '964 ns', fluent: '', icu4x: '1.5 µs' },
  ] as FourwayRow[],
}

/*
 * The WebAssembly benchmark board (rhoella-ts bench/wasm-board.mjs,
 * rhoella-ts#140): the rhoella/wasm core (crates/wasm, wasm-bindgen nodejs
 * target) against @fluent/bundle (fluent.js) and intl-messageformat on the
 * four-way board's shared 8-message corpus; min-of-rounds wall time over
 * rotating batches, identical outputs asserted before timing (all 4 rows
 * agree across 3 engines). Artifact wasm-board from the rhoella-ts
 * wasm-bench run on the 0.3.83 release push (run 53287137195, 2027-01-02:
 * rhoella/wasm core 0.3.84, npm package rhoella 0.3.83).
 */
export interface WasmBoardRow {
  label: string
  rhoella: string
  fluentjs?: string
  intlMessageformat?: string
}

export const WASM_BOARD = {
  measured: '2027-01-02',
  core: 'rhoella 0.3.84 (npm package rhoella 0.3.83, wasm-bindgen nodejs target)',
  engines: 'Node v24.24.0 · @fluent/bundle 0.19.1 · intl-messageformat 13.1.0',
  host: 'GitHub Actions ubuntu-latest runner (x86_64) — AMD EPYC 9V74, Linux 7.0.0-1024-azure x64',
  command: 'node bench/wasm-board.mjs',
  harness: 'https://github.com/rhoella/rhoella-ts/tree/main/bench',
  rows: [
    { label: 'parse → bundle — 8 messages (282 B)', rhoella: '4.18 µs', fluentjs: '7.72 µs', intlMessageformat: '' },
    { label: 'format — variables: Hello, { $who }!', rhoella: '2.01 µs', fluentjs: '192 ns', intlMessageformat: '151 ns' },
    { label: 'format — plural select', rhoella: '2.21 µs', fluentjs: '1.73 µs', intlMessageformat: '1.61 µs' },
    { label: 'cold start — parse the file + format one message', rhoella: '5.75 µs', fluentjs: '7.25 µs', intlMessageformat: '7.38 µs' },
  ] as WasmBoardRow[],
}

/*
 * The ratio-over-releases trend: the seven head-to-head rows' rhoella /
 * fluent-rs ratios from the bench gate's post-merge run of each release
 * (the main-push bench-refresh-push artifact at the first successful run
 * of that version's bump commit: 0.3.78 run 52954844704, 0.3.79 run
 * 53047105041, 0.3.80 run 53100816378, 0.3.81 run 53124063777, 0.3.82 run
 * 53151096130, 0.3.83 run 53187770699, 0.3.84 run 53284582923). Ratios are
 * comparable across runner generations; absolute times are not.
 */
export const TREND = {
  columns: [
    'parse 8',
    'parse 200',
    'variables',
    'plural select',
    'term reference',
    'term + arg',
    'cold start',
  ],
  rows: [
    { release: '0.3.78', ratios: ['0.96×', '0.67×', '0.69×', '0.56×', '0.86×', '0.86×', '0.97×'] },
    { release: '0.3.79', ratios: ['0.87×', '0.69×', '0.67×', '0.38×', '0.89×', '0.86×', '0.92×'] },
    { release: '0.3.80', ratios: ['0.94×', '0.71×', '0.74×', '0.38×', '0.96×', '0.93×', '0.92×'] },
    { release: '0.3.81', ratios: ['0.77×', '0.44×', '0.92×', '0.41×', '0.94×', '0.85×', '0.7×'] },
    { release: '0.3.82', ratios: ['0.77×', '0.4×', '1.0×', '0.42×', '1.11×', '0.91×', '0.7×'] },
    { release: '0.3.83', ratios: ['0.77×', '0.45×', '0.89×', '0.43×', '0.93×', '0.86×', '0.68×'] },
    { release: '0.3.84', ratios: ['0.74×', '0.44×', '0.97×', '0.41×', '1.05×', '0.9×', '0.62×'] },
  ] as { release: string; ratios: string[] }[],
}
