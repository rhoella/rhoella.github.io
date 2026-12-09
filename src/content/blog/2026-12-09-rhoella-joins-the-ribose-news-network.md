---
author: "Rhoella Team"

title: "Rhoella: a minimal Fluent engine for Metanorma"
description: "One implementation semantic, four runtimes, and generated conformance vectors — Fluent translation labels for Metanorma, done properly."
---

Rhoella is a minimal Fluent (FTL) engine built for Metanorma's localization needs — from the Greek ῥοία, a stream: well-formed labels, flowing.

One implementation semantic, four runtimes. The Ruby reference implementation is the arbiter: it generates the conformance vectors that every sibling runtime — Python, Rust, and TypeScript with a wasm-deployable pure core — vendors at a pinned ref and runs in its own parity CI. Conformance is by execution, not by promise.

The engine covers the Fluent subset Metanorma needs: messages, terms, attributes, multiline patterns, placeables, and references. Source, issues, and the conformance vectors live in the [rhoella organization](https://github.com/rhoella).
