---
author: "Rhoella Team"
title: "Every surface: the CLI, fuzzing, schemas, MessageFormat 2, the CST, rhoella/wasm and the grammars"
description: "The SOTA 2027 wave landed across the fleet — a CLI, differential fuzzing, JSON Schemas, a performance gate, MessageFormat 2, collation options and a streaming CST; then the Ruby API objects (Rhoella::Record), the WebAssembly core inside the rhoella package, and the Fluent and MessageFormat 2 grammars contributed to parsanol/grammars and semalume."
categories: ["release", "recap"]
---

Two long days closed the SOTA 2027 backlog and finished the edges
around it (December 19–20). Issues #254–#271 shipped the engine's
remaining surfaces, #293 reshaped the Ruby API around objects, and
#266 — after moving the WebAssembly crate to its runtime's repo — folded
the wasm core into the `rhoella` package itself. The current versions:
**rhoella gem 0.3.64**, **Rust core 0.3.61**, **TypeScript 0.3.59**,
**Python 0.3.57**, and `rhoella-cldr` **0.2.43**.

## The CLI

The gem now ships a `rhoella` executable (gem 0.3.59):

    $ rhoella lint catalog.ftl
    $ rhoella validate catalog.ftl --locale en
    $ rhoella cldr verify
    $ rhoella cldr locales

`lint` parses FTL and reports the parser's error records; `validate`
cross-checks undefined references, duplicate ids and `NUMBER(...)` select
keys against the sealed CLDR plural categories; `cldr verify` checks the
sealed package's seals. Lesson 7 of [the guide](/guide#lesson-7) walks
through it.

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

## Ruby API objects (#293)

Every locale-data surface now returns a `Rhoella::Record`: a `Hash`
subclass readable as attributes (`Rhoella.week_data("en").first_day`,
`Rhoella.number_format("hi").symbols.decimal`), nested records and
arrays of records included, with `[]`, `dig`, `keys`, `to_h` and
`to_json` still working and a sealed record still frozen. The CST returns
`Document` / `Entry` / `Attribute` / `Diagnostic` structs. Gem
**0.3.64**.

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

## The grammars (#292)

Both message languages are carried by the shared grammar registries,
contributed from rhoella:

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

Everything is on the [versions page](/versions/), the contracts are in
the [specifications](/specs/), and the comparison is on the
[formats page](/formats/).
