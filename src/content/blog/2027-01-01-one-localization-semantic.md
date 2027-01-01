---
author: "Rhoella Team"
title: "One localization semantic, everywhere — the 2027 wave"
description: "The SOTA-2027 wave landed: a faster core and a closed ICU4X gap, rhoella-mcp for agents and editors, LSP completion and semantic tokens, XLIFF 2.2 and an ICU MessageFormat 1 migrator, a rhoella-wasi WebAssembly component, an Intl.MessageFormat adapter, segmentation, transforms and unit conversion, SLSA provenance and Scorecard trust signals — with the conformance board and benchmark board carrying the evidence."
categories: ["release", "announcement"]
---

The 2027 wave is out: **rhoella gem 0.3.105**, **Rust core 0.3.79**,
**TypeScript 0.3.78**, **Python 0.3.76**, and `rhoella-cldr` **0.2.56**.
The theme of this wave is the one we opened the project with, now true
end to end: *one localization semantic, everywhere* — the same message
renders the same bytes in Ruby, Rust, TypeScript (Node and the browser
WebAssembly core) and Python, over one sealed, checksum-verified CLDR
layer that needs no ICU at runtime.

Everything below is on the [conformance board](/conformance/) and the
[benchmark board](/benchmarks/) with its reproduction command — the
numbers live there, not in a blog post.

## Try it

- [Get started](/start/) — a quickstart per runtime: Ruby, Rust, Node,
  browser, Python, and the CLI/editor tools.
- [The sealed data package](/data/) — what is inside `rhoella-cldr`, the
  subset builder, and the verified on-demand loaders for browser, Node,
  Python and Ruby.
- [Why rhoella](/why/) — the positioning and the honest comparison.

## MessageFormat 2, verified in every runtime

rhoella implements the full Unicode MessageFormat 2 specification, and
the official `unicode-org/message-format-wg` suite is run by every
runtime itself — the [MF2 conformance leaderboard](/conformance/mf2/)
carries rhoella's per-runtime evidence next to the current state of the
other implementations. This wave adds two bridges:

- **`rhoella/intl-messageformat`** (TypeScript): an `Intl.MessageFormat`-
  shaped adapter over rhoella's MF2 engine (`new MessageFormat(...)`,
  `.format()`, `.formatToParts()`, `.resolvedOptions()`), tested against
  the official suite through the adapter itself.
- **`rhoella migrate icu-mf1`**: a converter from ICU MessageFormat 1 to
  MessageFormat 2 or Fluent, with a loss report for every construct it
  cannot express exactly. The mapping tables and limits are in
  [Migrating ICU MessageFormat 1](/specs/icu-mf1-migration/), and the
  command works in both the gem executable and the standalone `rhoella`
  binary.

## Agents, editors and catalogs

- **`rhoella-mcp`** — an MCP server over the Rust core (stdio JSON-RPC,
  current protocol revision plus the classic handshake): lint, validate,
  format, extract, segment, collate, transliterate, convert units, verify
  a CLDR package, and report the engine's conformance facts — tools an
  editor, an agent or a localization pipeline can call directly.
- **The language server grew up**: completion, signature help, semantic
  tokens and workspace symbols join hover, definition, references,
  rename, code actions and formatting; MessageFormat 2 gets an outline
  and `$variable` rename. The release archives carry `rhoella`,
  `rhoella-lsp` and `rhoella-mcp`, and the VS Code extension ships a
  universal VSIX plus platform-bundled variants.
- **XLIFF 2.2 round-trip** — `rhoella xliff export|import` speaks XLIFF
  2.2 Core and the Plural, Gender, and Select module (`pgs:1.0`), with a
  strict reader and a loud refusal for anything it cannot map exactly.
  See [the XLIFF specification](/specs/xliff/).

## A WebAssembly component for WASI hosts

**`rhoella-wasi`** is the rhoella core built for `wasm32-wasip3`: a
WebAssembly component that reads line-delimited JSON requests over
stdin/stdout and renders Fluent and MessageFormat 2 messages, segments
text, transliterates and converts units against a sealed CLDR package
preopened by the WASI host. The browser `rhoella/wasm` and the
[playground](/playground/) stay the wasm-bindgen path.

## The locale layer, still sealed

The CLDR package stays optional, checksum-sealed and verifiable. This
wave moved the edge cases:

- **Unicode 18 rules** — the segmentation rules carry the final UAX #29
  GB9c and UAX #14 LB12a texts as provenance-recorded overrides, and the
  UCD 18.0.0 break tests now pass with no rulings against them; the core
  also gained a break-DFA fast path over the published automaton tables.
- **Transforms** — UnicodeSet string elements, `Any-Title`, `\xHH`
  escapes and the width inverse bring the supported CLDR transform count
  up, verified against CLDR's own ICU test data.
- **Unit conversion, collation, segmentation, dates, plurals, RBNF** —
  the whole surface in all four runtimes with byte-identical oracles.

## Fast, and honest about it

The core's primitive formatters (plural rules, numbers, lists,
collation) were the one place rivals led. This wave closed that gap, and
the [benchmark board](/benchmarks/) now runs an **eight-engine board**:
rhoella, fluent-rs, ICU4X, fluent.js, intl-messageformat, FormatJS's
Rust formatters, and the JavaScript `messageformat` 4 polyfill — with an
identical-output precheck before any number is recorded, and the rows
where another engine is faster printed beside the rows where rhoella
leads. The differential gates against ICU and against ICU4X — every
difference ruled, none undocumented — sit on the [conformance
board](/conformance/).

## Trust signals

Release artifacts from every leg now carry **SLSA build provenance**
(`gh attestation verify <file> --repo rhoella/<repo>`), each repository
runs **OpenSSF Scorecard** and has a `SECURITY.md`, and the core keeps
its Miri, sanitizer, fuzzing, mutation-testing and `cargo deny` gates.
The full picture — what is in place, how to verify it, and what is
recorded as not in place — is the new [assurance
specification](/specs/assurance/).

## For the Ruby faithful

Moving a gem off `twitter_cldr` 6.x? The new [migrating from
twitter_cldr](/specs/twitter-cldr-migration/) guide maps the APIs,
shows before/after code, and names what rhoella does not try to
provide (numbers still render in plurimath — the number-boundary
ruling).

---

Every claim above is linked to a page that states how to check it.
Start at [Get started](/start/), read the [specifications](/specs/), or
try the engine in the [playground](/playground/) — and if a number
moves, it moves on the board first.
