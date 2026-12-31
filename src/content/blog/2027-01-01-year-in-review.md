---
author: "Rhoella Team"
title: "The Rhoella team wishes the community a happy New Year: 2026 in review and the 2027 programme"
description: "Rhoella's first months in the open: a Fluent engine that answers byte-identically in four runtimes, the whole CLDR locale layer sealed, 83 MB of data packed into a 7 MB Rust crate, MessageFormat 2, a lossless CST, rhoella/wasm, the shared grammars — and the 2027 programme, its acceptance criteria and its boundaries."
categories: ["announcement", "recap"]
---

As 2026 closes and 2027 begins, the Rhoella team thanks everyone who
read the specifications, tried the playground, ran the four runtimes,
opened issues and contributed to the fleet during the year, and wishes
the community a happy New Year. The project went public on 9 December
2026 as one Fluent semantic behind Ruby, Rust, TypeScript and Python with
a checksum-sealed CLDR layer; in the weeks that followed, the locale
layer reached the full CLDR surface, the Rust crate learned to carry it
under the registry's upload cap, MessageFormat 2 and a lossless CST
joined the engine, the WebAssembly core moved into the `rhoella` package
itself, both message languages were contributed to the shared grammar
registries, and the year closed with the 0.3.104 / 0.3.78 / 0.3.77 /
0.3.75 release wave. This post reviews that record, states the 2027
programme with its acceptance criteria, and records the boundaries that
remain.

## 2026 in review

### Announcing Rhoella

[The announcement](/blog/2026-12-09-announcing-rhoella/) set the terms
the year has kept: a minimal, disciplined implementation of
[Fluent](https://projectfluent.org) that renders translation labels and
proves the same semantics in Ruby, Rust, TypeScript and Python. The name
is from the Greek ῥοία (*rhoía*), a stream — well-formed labels, in every
script, through every runtime, arriving byte-identical.

The design choices that followed from being born in normative publishing
were stated on the first day and have not moved. The data is optional
and pinned: the engine ships code, and the locale layer is a separate
checksummed package, because deployments are often sealed and offline.
The error law is two-tier: a locale the package lacks answers `nil`, a
damaged package or an unknown vocabulary raises a named `CldrError`, and
nothing falls back to another locale's conventions. Punctuation
traditions — East Asian spacing and marks that generic i18n stacks do
not model — are overridable configuration, not hard-coded assumptions.

### The whole locale layer, sealed

Over four days (15–18 December) the sealed locale layer grew from a
handful of families into the full CLDR surface. `rhoella-cldr` moved
through **27 releases** (0.2.12 → 0.2.38), the engine followed in
lockstep on all four legs, and **30 extension issues** closed along the
way. The package seals **1,307 artifacts** at CLDR 49 — about 84 MB of
JSON, every file digested in `manifest.json`, every change recorded in
`delta.json` — and the specification behind it (`locale-data-package.md`)
grew to 7,146 words.

What the layer answers now is a working description of what a locale
is: dates, numbers, plural ranges, seventeen calendars and numbering
systems; locale canonicalization, `maximize_locale` / `minimize_locale`,
parent overrides and matching distances; territory and subdivision
containment, zone aliases and the Windows zone mapping; character
fallbacks, emoji annotations and derived emoji sequences; grammatical
features, unit gender and the person-names graph; units, currencies and
their patterns. Every family landed the same way: the Ruby reference
decides, the Rust core implements, the TypeScript and Python legs
reproduce it, and each wave generates an oracle the four legs replay
byte-identically. A change that cannot reproduce the oracle does not
land. The package is optional by design — a host that only formats
messages does not carry a locale database it never reads — and every
artifact read verifies its SHA-256 seal before the JSON is parsed, with
no trust on first use.

### 80 MiB of CLDR in a 7 MB crate

The `rhoella-cldr` Rust crate embeds the sealed tree at compile time so
a binary needs no filesystem at runtime. By 0.2.38 the tree was 83 MB,
and the previous crate packaged to **10,615,435 bytes** — 129,675 bytes
over crates.io's 10,485,760-byte cap, answered with `413 Payload Too
Large`.

The data could not shrink: every artifact is checksum-sealed and the
manifest is the contract. So the packaging changed instead. A
deterministic tar of the sealed `data/` tree — sorted entries, fixed
mtime, uid/gid 0, no uname/gname, header checksums recomputed — is
compressed with `zstd -19` to **7,257,465 bytes** and committed as
`rust/payload.tar.zst`. `build.rs` reverses it at compile time into
`OUT_DIR` and generates the `include_bytes!` table. The runtime loader
is unchanged: the same sealed bytes, the same SHA-256 verification, the
same manifest seal. The payload is reproducible byte for byte, so it can
be diffed and gated like any other committed artifact, and 0.2.38
published with the same sealed data as the RubyGems, npm and PyPI
wrappers.

### The last extension surfaces

On 19 December the final four extension families landed in one wave
(rhoella#248–#251): `rhoella-cldr` 0.2.38 and the four legs at the same
release line, with a 123-case oracle pinning all of it. The four are the
surfaces the sealed package had listed but not answered: the BCP 47
`-u-` keyword parser (`locale_keywords`), CLDR's segmentation metadata
with its SentenceBreak suppressions, the units' grammatical gender and
case-qualified patterns, and the annotations for derived emoji. Each is
a lookup over the same sealed package the rest of the layer reads,
resolved through the same subtag ladder and bound by the same error law.

### MessageFormat 2, the CST, rhoella/wasm and the grammars

Two days at the end of the year (19–20 December) closed the remaining
surfaces in issues #254–#271. The gem gained a CLI — `rhoella lint`,
`rhoella validate`, `rhoella cldr verify`, `rhoella cldr locales` — and
differential fuzzing: a deterministic FTL generator records the Ruby
reference's answers as a corpus the Rust, TypeScript and Python legs
replay, and an all-locales CLDR sweep covers 31 surfaces × 96 locales.
The fuzzer found the zero-length string-literal crash, fixed in all four
legs. JSON Schemas followed: 48 family schemas plus manifest, delta,
collation-root and shared definitions, with a schema gate over every
sealed artifact. A performance gate turned borrow-based lookup caches
into measured numbers: plural-category lookup ~577 → ~19 µs, unit-name
1.85 ms → 37 µs, number-format 232 → 25 µs.

Three surfaces are new capability rather than speed. **MessageFormat 2**
arrived as the v1 core subset — `Rhoella.mf2_format` / `Rhoella::MF2`,
its own default function registry over the sealed CLDR number, currency
and date data, and 462 of 462 cases of the official unicode-org
conformance suite passing on all four legs. **The CST** returns a
lossless, span-carrying tree (`CST.parse`, `CST.print`) and a streaming
parser (`CST::Stream`) — the prerequisites for a formatter and an
editor. And **`rhoella/wasm`** put the Rust core in the `rhoella` npm
package itself, with an in-memory CLDR data source so a host without a
filesystem supplies the sealed package as strings, seal-verified. The
same wave reshaped the Ruby API around `Rhoella::Record` objects and
contributed both message languages to the shared grammars: deep PARG
grammars for Fluent and MF2 in `parsanol/grammars`, and the MF2 language
and Fluent formatting model in `semalume/grammars`.

### The last release of the year

The wave-3 bundle closed the year on 31 December: **gem 0.3.104**,
**Rust core 0.3.78**, **TypeScript 0.3.77**, **Python 0.3.75**,
**`rhoella-cldr` 0.2.52**, and the testsuite through v0.1.24. It added
the Fluent `DATETIME` builtin and the extended `NUMBER` options
(`signDisplay`, significant digits, percent/currency/unit, scientific,
engineering and compact notation, numbering systems, grouping) — 299 of
299 replayed oracle cases shared with MessageFormat 2; Unicode text
segmentation (`grapheme_boundaries`, `word_boundaries`,
`sentence_boundaries`, `line_break_opportunities`, `segment`) over the
CLDR 49.1 rule chains and the UCD 18.0.0 property tables, with a
281-case oracle; CLDR transforms and unit conversion — 7 new surfaces
including `transliterate` over 265 of 380 CLDR transforms and exact
rational unit conversion; and editor support: `rhoella-lsp` over stdio
JSON-RPC, tree-sitter grammars for Fluent and MF2, and a VS Code
language extension. Twelve new surfaces took the shared matrix to
**179 surfaces, 133 of them shared across all four runtimes**.

The same release line published the ICU4X differential harness: 78,205
cases compared against ICU4X 2.4.0 compiled data, 77,550 agreeing and
655 differing, all 655 ruled by 9 documented causes and none
unexplained. The sealed package grew to 1,322 artifacts across 57 family
schemas, and the site now publishes the conformance board, the
benchmark board and every leg's version from CI artifacts.

## The 2027 programme

The 2027 work was opened on 31 December as a 22-item backlog with
priority order, scope and acceptance criteria on each item, and the
completion umbrella is rhoella/rhoella#472. Its definition of done is
explicit: every P0 and P1 item shipped in all four legs where applicable
— Ruby reference and oracle first, then the Rust core, TypeScript and
Python, with byte-identical oracle replay — with docs updated and the
site (versions, conformance board, benchmarks) refreshed from CI
artifacts; releases out with GitHub Release objects and a green fleet
release audit; P2 items closed as done or explicitly deferred with a
recorded decision; and owner-gated items implemented and prepared with
the exact owner command reported.

The priority order is recorded per item:

- **P0 — data and the core surfaces.** The CLDR 49 new data features
  (rhoella-cldr#176) and the final Unicode 18 UAX #29 / UAX #14 rules
  (rhoella-cldr#177); the PluralRules findings, sign in `n`, range
  semantics and the pt-PT collapse (rhoella#462); the ICU4X primitive
  performance gap on plural, number, list and collation (rhoella-rs#143);
  the MessageFormat 2 adoption kit and public conformance leaderboard
  (rhoella#463); and publishing the npm platform packages with the VS
  Code Marketplace / Open VSX listings (rhoella-ts#120, owner action).
- **P1 — the edges around the engine.** The `rhoella-mcp` server over
  the Rust core (rhoella-rs#144); XLIFF 2.2 round-trip with the
  plural/gender/select module (rhoella#464); the ICU MessageFormat 1 →
  MF2/Fluent migration converter (rhoella#465); CLDR 50 readiness with
  an upstream watch and dry-run bakes (rhoella-cldr#178); LSP
  completeness and editor distribution (rhoella-rs#145); the new rivals
  on the benchmark board (rhoella-rs#146); trust signals — SLSA v1.1
  provenance, OpenSSF Scorecard, ClusterFuzzLite, cargo vet,
  `SECURITY.md` (rhoella#466); the Fluent 2.0 upstream watch
  (rhoella#467); the UAX #14/#29 DFA fast path (rhoella-cldr#179); and
  the CLDR 49.1 audit (rhoella-cldr#180).
- **P2 — later or watch.** UTS #61 notes (rhoella#468), a
  `wasm32-wasip3` (WASI 0.3) component build (rhoella-ts#121), ECMA-402
  alignment (rhoella#469), deferred transforms and Ractor NFC/NFKC
  (rhoella#470), and a decision only on additional runtimes — Go, Dart,
  Kotlin (rhoella#471).

Several items moved on the same day. `rhoella-cldr` 0.2.53 to 0.2.55
published the CLDR 49 new data and the 49.1 audit, the Unicode 18 rule
revisions (GB9c, LB12a, `Line_Break`), and the UAX #14/#29 break-DFA
tables; merged into the repositories and awaiting their next releases
are the PluralRules fixes, the MF2 adoption kit, the ICU MF1 migration
converter, the ICU4X primitive performance work, the `rhoella-mcp`
server, and the SLSA provenance / OpenSSF Scorecard trust signals. The
umbrella keeps the remaining items open with their acceptance criteria,
and the owner-gated side — npm trusted publishers for the platform
packages and the Marketplace / Open VSX tokens — stays an owner action,
prepared with the exact command on the issue.

## The boundaries

The team also states what remains outside the current work. The number
boundary did not move: numbers render in
[plurimath](https://rubygems.org/gems/plurimath), and rhoella owns the
CLDR configuration and the localized vocabulary; wherever a pattern
carries `{0}` or `{1}`, the placeholder is the host's to fill. The
locale layer remains optional — core Fluent resolution never touches it
— and where the package answers, the error law is absolute: a locale it
lacks is `nil`, a damaged package is a `CldrError`, and nothing falls
back to English.

The 2027 backlog is not a claim of completion. The P2 items are a
decision and a watch list, not a delivery list: additional runtime legs
are not planned in this cycle, ECMA-402 alignment is not done, XLIFF 2.2
is not done, and the WASI 0.3 component is in review rather than
released. Publishing the platform npm packages and the editor listings
waits on owner credentials, so no page claims them available. On the
benchmark side, the comparison board and the ICU4X harness publish what
they measured, including the 655 of 78,205 ICU4X cases that differ, all
ruled by documented causes; the board's other rivals are an open item,
not presented as measured. And the 2027 programme is tracked in the
public repositories: an item is done when its acceptance criteria are
green in CI on all four legs and its documentation and site pages have
landed, not before.

## Thank you

Rhoella is a small fleet with a large debt to the projects it stands on:
Unicode CLDR and the UAX specifications, the Fluent project and its
upstream fixtures, the ICU comparison harnesses, and every reader who
ran the playground or opened an issue in the first weeks. To everyone
who read a draft, reproduced a failure and contributed a change: thank
you. The team wishes the community a happy New Year and a productive
2027.

## Where to start

- The engine in your runtime: [Ruby](/start/ruby/), [Rust](/start/rust/),
  [Node](/start/node/), [browser](/start/browser/), [Python](/start/python/)
  and the [command line](/start/cli/)
- The sealed locale data: [the data page](/data/) and the
  [specifications](/specs/)
- Formats, compared: [Fluent and MessageFormat 2](/formats/) and
  [MessageFormat 2 in five minutes](/mf2/)
- Try it live: [the playground](/playground/) and [the wasm bench](/playground/#wasm)
- The evidence: [conformance](/conformance/), [benchmarks](/benchmarks/)
  and [the shipped versions](/versions/)
- The 2027 programme: [rhoella/rhoella#472](https://github.com/rhoella/rhoella/issues/472)
  and the rhoella organisation on GitHub
