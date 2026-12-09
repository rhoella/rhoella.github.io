---
author: "Rhoella Team"

title: "Rhoella: a minimal Fluent engine for Metanorma"
description: "One implementation semantic, four runtimes, and generated conformance vectors — Fluent translation labels for Metanorma, done properly."
---

Rhoella is a minimal Fluent (FTL) engine built for Metanorma's localization needs — from the Greek ῥοία, a stream: well-formed labels, flowing.

One implementation semantic, four runtimes. The Ruby reference implementation is the arbiter: it generates the conformance vectors that every sibling runtime — Python, Rust, and TypeScript with a wasm-deployable pure core — vendors at a pinned ref and runs in its own parity CI. Conformance is by execution, not by promise.

The engine covers the Fluent subset Metanorma needs: messages, terms, attributes, multiline patterns, placeables, and references. Source, issues, and the conformance vectors live in the [rhoella organization](https://github.com/rhoella).

## What ships today

- **The four runtimes**, at their current releases: [rhoella](https://rubygems.org/gems/rhoella) 0.3.9 for Ruby (the reference, with the Rust core inside), [rhoella-rs](https://crates.io/crates/rhoella) 0.3.6, [rhoella](https://www.npmjs.com/package/rhoella) 0.3.6 for TypeScript, and [rhoella](https://pypi.org/project/rhoella/) 0.3.5 for Python — byte-identical on the conformance suite, each publishing only after every platform build precedes its source artifact.
- **The sealed locale layer** ([rhoella-cldr](https://github.com/rhoella/rhoella-cldr) 0.2.7): CLDR 49 plural rules, RBNF spellout, calendars, list patterns, UCA collation tailorings, display names, units, and per-locale delimiters — checksum-sealed and read lazily.
- **The construct-typed punctuation profiles**: ja (JIS Z 8301 and 公用文), zh-CN, Traditional Chinese (Taiwan and Hong Kong), and English — authored grammar over constructs, sealed, with document-level overrides.
- **The conformance suite** ([rhoella-testsuite](https://github.com/rhoella/rhoella-testsuite) v0.1.8): the upstream Fluent parse fixtures, the fluent-rs behavior fixtures, generated resolution vectors, and a daily audit that fails loudly if any registry drifts from its release.

