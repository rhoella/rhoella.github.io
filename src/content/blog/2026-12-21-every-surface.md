---
author: "Rhoella Team"
title: "Every surface: CLI, fuzzing, schemas, MessageFormat 2, the CST and wasm"
description: "The engine's last edges: the CLI, differential fuzzing, JSON Schemas, MessageFormat 2, collation options, a streaming CST, Ruby API objects, rhoella/wasm and the grammars."
categories: ["release", "recap"]
---

What was left to build after the Fluent engine and the sealed locale layer? Two long days closed the remaining backlog and the edges around it (December 19–20). Issues #254–#271 shipped the engine's remaining surfaces, #293 reshaped the Ruby API around objects, and #266 folded the WebAssembly core into the `rhoella` package itself. The versions that carry it: **rhoella gem 0.3.64**, **Rust core 0.3.61**, **TypeScript 0.3.59**, **Python 0.3.57**, and `rhoella-cldr` **0.2.43**.

## The CLI

The gem now ships a `rhoella` executable (gem 0.3.59):

    $ rhoella lint catalog.ftl
    $ rhoella validate catalog.ftl --locale en
    $ rhoella cldr verify
    $ rhoella cldr locales

`lint` parses FTL and reports the parser's error records. `validate` cross-checks undefined references, duplicate ids and `NUMBER(...)` select keys against the sealed CLDR plural categories. `cldr verify` checks the sealed package's seals. Lesson 7 of [the guide](/guide#lesson-7) walks through it.

The command line exists because a catalog author needs the engine's answers without writing a script. `--locale` turns the plural-category check for `NUMBER(...)` selectors on. `--cldr PATH` (or `RHOELLA_CLDR_DATA`) points it at a sealed package outside the install. `lint` and `validate` never render — the same engine boundary: a formatter is a CST concern. The exit code is the signal a script reads: 1 when a resource has parser errors.

## Fuzzing, schemas, the gate

- **Differential fuzzing** (#264): a deterministic FTL generator
  (SplitMix64) records the Ruby reference's construction errors,
  `has_message` answers and format results as a corpus the Rust,
  TypeScript and Python legs replay (`testsuite/fuzz/corpus.json`); an
  all-locales CLDR sweep covers 31 surfaces × 96 locales. The fuzzer
  found the zero-length string-literal crash — fixed in all legs
  (gem 0.3.60).
- **JSON Schemas** (#265): `rhoella-cldr` 0.2.43 carries a draft 2020-12
  schema per artifact family (48 family schemas plus manifest, delta,
  collation-root and shared defs); `verify_cldr.rb` embeds the schema
  gate over all 1,316 sealed artifacts.
- **Performance gate** (#268): criterion benches for the CLDR surfaces,
  and borrow-based lookup caches — plural-category ~577 → ~19 µs,
  unit-name 1.85 ms → 37 µs, number-format 232 → 25 µs.

We built the fuzzer so it does not assert what the reference should answer. It records what the reference did answer and makes the other three legs replay it, so a disagreement is a leg bug rather than a debated expectation. When a replay differs, the harness delta-shrinks the input to a minimal case and prints it with the seed that produced it. A finding is then a one-line reproduction you can paste into an issue. The schemas close the other direction: the sealed package's own shape is checked before anything reads it. The PR CI runs a small seed budget; a weekly workflow runs the wide range.

## MessageFormat 2, collation options, the CST

- **MessageFormat 2 — the v1 core subset** (#269): `Rhoella.mf2_format`
  / `Rhoella::MF2` — a second message language beside Fluent: simple and
  complex messages, `.input` / `.local`, placeholders, quoted literals,
  the mapped `:number` / `:string` / `:spellout` / `:ordinal` registry,
  67 oracle cases. The [formats page](/formats/) is the comparison with
  Fluent.
- **Collation runtime options** (#270): `strength:`, `case_level:`,
  `case_first:`, `numeric:` and `ignore_punctuation:` over the sealed
  tailorings, plus `Rhoella::Collation.search` — the ICU-gated oracle.
- **The CST and the incremental parser** (#271): `Rhoella::CST.parse`
  returns a lossless, span-carrying tree (`comment` / `blank` /
  `message` / `junk` entries, attributes with spans), `CST.print`
  round-trips and `CST::Stream` (feed / finish) parses chunk by chunk —
  the prerequisites for a formatter and an editor LSP.

MessageFormat 2 is a second parser and evaluator. It has its own default function registry over the sealed CLDR number, currency and date data, so `Rhoella.mf2_format` does not route through the Fluent engine. The [formats page](/formats/) sets the two side by side, so you can compare them. Collation's new options — strength levels, case level, case-first, numeric digit ordering and punctuation-ignoring sorting — run over the sealed tailorings, with an ICU-gated oracle pinning the option sets. The CST is the other half of the parser: a tree that keeps spans and comments, so a formatter can print what it parsed and a language server can answer about a file while it is being typed.

## Ruby API objects (#293)

Every locale-data surface now returns a `Rhoella::Record`: a `Hash` subclass readable as attributes (`Rhoella.week_data("en").first_day`, `Rhoella.number_format("hi").symbols.decimal`), nested records and arrays of records included, with `[]`, `dig`, `keys`, `to_h` and `to_json` still working and a sealed record still frozen. The CST returns `Document` / `Entry` / `Attribute` / `Diagnostic` structs. Gem **0.3.64**.

We made `Rhoella::Record` a `Hash` subclass rather than a new type, so the whole existing API keeps working. `record["first_day"]`, `dig`, `keys`, `to_h` and `to_json` are still there. A key that collides with a Hash method name stays reachable through `[]`, and a sealed record stays frozen. Code that already indexed the data now reads through an attribute; code that did not care is unchanged.

## rhoella/wasm — the WebAssembly core inside the package (#266)

- The Rust core compiles to WebAssembly with wasm-bindgen for browsers
  and edge runtimes. The crate moved to the TypeScript runtime's repo
  (`rhoella-ts` `crates/wasm`), and the core gained the in-memory CLDR
  data source — `load_cldr_data_text` / `set_artifact_text`, Rust
  **0.3.61** — so a host without a filesystem supplies the sealed
  package from strings, seal-verified.
- It ships in the one `rhoella` npm package as the `rhoella/wasm` export
  (`rhoella` **0.3.59**): `WasmBundle` (Fluent), `mf2_format` (MF2) and
  the CLDR seam (`set_cldr_manifest` / `add_cldr_artifact`). `prepack`
  builds it; the release workflow smokes it before publishing.
- The bench on [the playground](/playground/#wasm) runs the same build.

The wasm core is the same Rust core, compiled for a runtime with no filesystem. The sealed package travels as strings through the seam — `set_cldr_manifest` / `add_cldr_artifact` — and every artifact is seal-verified the same way. The package's `prepack` builds it and the release workflow smokes it before a publish, so the browser build cannot lag the native one.

## The grammars (#292)

Both message languages are carried by the shared grammar registries, contributed from rhoella:

- [parsanol/grammars](https://github.com/parsanol/grammars) — a deep
  PARG grammar for each language (`grammars/fluent.parg`,
  `grammars/mf2.parg`, with sealed artifacts and corpora replayed on
  the Rust and TypeScript engines), and the Semalume lite-tier tokenizer
  grammars with their suites (`lite/grammars/fluent.parg`,
  `lite/grammars/mf2.parg`).
- [semalume/grammars](https://github.com/semalume/grammars) — the `mf2`
  language (`languages/mf2`: semantic scopes, manifest, a 52-case
  token-stream corpus drawn from rhoella's MF2 oracle) and the Fluent
  formatting model (`formatting/fluent.smlf`).

## Compatibility and limitations

This wave ships the v1 core subset of MessageFormat 2: 67 oracle cases cover simple and complex messages, `.input` / `.local`, placeholders, quoted literals and the mapped function registry. It is not the full specification yet. The CST is a tree, not a formatter: `CST.print` round-trips what it parsed, but this wave adds no canonical formatter. The wasm core exposes the Fluent bundle, MF2 and the CLDR text seam; it does not read a filesystem. The CLI's `lint` and `validate` never render. Older legs without the versions above lack the new surfaces.

## What the wave means for your toolchain

Read together, these are the edges an engine needs to be built on: a command line for catalog authors, a fuzzer and a schema gate so the semantics are held by machinery rather than by hand-run cases, a second message language, a syntax tree with spans and a streaming parser, the same core in WebAssembly for the browser, and grammars that carry both languages into the shared registries. The next layer — a formatter built on the CST, an editor that reads it — no longer needs new engine internals to start.

You will find everything on the [versions page](/versions/), the contracts in the [specifications](/specs/), and the comparison on the [formats page](/formats/).
