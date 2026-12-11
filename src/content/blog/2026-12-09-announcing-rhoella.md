---
author: "Rhoella Team"
title: "Announcing Rhoella: well-formed labels, flowing"
description: "One Fluent semantic across four runtimes, a checksum-sealed CLDR layer, and punctuation traditions as overridable config — the localization engine born in normative publishing, at home anywhere labels flow."
categories: ["announcement"]
---

Rhoella is a localization engine: a minimal, disciplined implementation
of [Fluent](https://projectfluent.org) (FTL) that renders translation
labels — born in normative publishing, where the labels are standards
documents, and usable anywhere else localized labels flow. It ships
with the sealed locale-data layer and the East-Asian punctuation
traditions that no generic i18n stack models. It runs natively in
Ruby, Rust, TypeScript, and Python — and it proves the same semantics
in all four.

The name is from the Greek ῥοία (*rhoía*), a stream: text flowing —
well-formed labels, in every script, through every runtime, arriving
byte-identical.

## Why we built it

Rhoella was born in Metanorma, which renders ISO, IEC, ITU, and
national-body standards: clause headings, terms, figure and table
captions, notes, boilerplate — localized into dozens of languages. The
same shape serves anything else that renders localized labels —
documentation, product UIs, generated feeds — but wherever the output
is an artifact people rely on, a wrong plural category, a mis-collated
index, or a Simplified-Chinese mark in a Traditional-Chinese document
is not a cosmetic bug; it is a defect in the document. And the engine
cannot fix what it cannot see: it has to fail loudly, never silently
fall back to another locale's conventions.

Deployments are often sealed and offline — Metanorma ships as tebako
binaries, and embedded uses want the same: localization cannot fetch
anything at runtime. Data must be pinned, checksummed, and served from
the package itself.

Nothing we could adopt provided that whole shape:

- **Fluent implementations are per-language** (fluent-rs, @fluent/bundle,
  and friends): the same syntax, but divergent resolution semantics —
  and no executable conformance contract shared between them. Two
  runtimes "speaking Fluent" can disagree about cycles, isolation,
  attribute references, or case transform, and nothing tells you.
- **CLDR libraries ship data loosely coupled to code** (twitter_cldr,
  ICU bindings, raw cldr-json consumers): data versions drift from code
  versions, a corrupted or stale copy renders quietly, and the calling
  code has no way to verify what it just read.
- **Punctuation is modeled by nobody.** The Japanese JIS and 公用文
  conventions, GB/T 15834—2011 for Simplified Chinese, the Taiwan and
  Hong Kong traditions for Traditional — every i18n stack treats these
  as out of scope, so every document pipeline hand-rolls them, wrongly.

## One semantic, four runtimes

Rhoella's discipline is conformance **by execution, not by promise**.
The Ruby reference implementation is the arbiter: it generates the
resolution vectors that every sibling runtime vendors at a pinned ref
and reproduces in its own CI — byte-identical strings and JSON, or the
build fails. The conformance suite is itself a published, versioned
artifact (the upstream Fluent parse fixtures, the fluent-rs behavior
fixtures, generated semantics vectors); sibling repositories diff
against it verbatim in CI, so no runtime keeps private fixtures and
none can drift quietly.

The four legs: the Ruby reference and gem (with the Rust core inside
through magnus; no runtime dependencies), the Rust core (dependency-
free beyond serde), a wasm-deployable pure TypeScript core with a
native napi binding, and a pure Python core with a PyO3 mirror. Same
errors, same isolation, same raw format, same resolution order.

## What the engine can do

- **Fluent resolution**: messages, terms, attributes, multiline
  patterns, placeables and references, selectors, bounded resolution
  with cycles and missing references as named errors, isolated raw
  format, and case transform with fluent-rs semantics (TEXT elements
  only, never literals).
- **Locale surfaces** behind the sealed layer: CLDR plural categories,
  RBNF spellout and ordinals, calendar symbols, list patterns, the
  number config (rendering stays with plurimath), display names, units
  in long/short/narrow with per/plural-category patterns, quotation
  delimiters, and UCA collation — root plus per-locale tailorings.
- **Punctuation profiles**: authored grammar over a fixed construct
  inventory, nameable variants, document-level overrides.
- **Failure you can see**: checksum mismatches, missing locales,
  script-crossing requests, and unknown variants are all named errors.

## The sealed locale layer

The engine ships code only. The locale data is a separate package,
[rhoella-cldr](https://github.com/rhoella/rhoella-cldr): CLDR baked
offline into checksum-sealed JSON with a manifest and a delta. At
runtime the data resolves lazily (explicit path → installed package →
environment variable), every artifact is verified against its digest
before use, and corruption raises a named error. Collation is gated
per-locale against ICU as the oracle, and the root UCA tables are
proven against the Unicode ConformanceTest pairs — hundreds of
thousands of them — in CI.

## Punctuation traditions as configuration

This is the part no other stack does. A Rhoella punctuation profile is
authored from the primary sources — JIS Z 8301 (附属書 H) and 公用文作成の
考え方 for Japanese, GB/T 15834—2011 for Simplified Chinese, the Taiwan
and Hong Kong conventions for Traditional, CLDR quotation delimiters
with the ISO House Style for English — as l10n *config* a renderer
reads, never glyph tables. Profiles are keyed by written-language code
(`jpn-Jpan`, `zho-Hans`, `zho-Hant-TW`, `zho-Hant-HK`, `eng-Latn`);
traditions are nameable variants (`jis` / `koumbun`, `gbt15834`); and a
document can override any construct by form name or structure. A Hant
tag can never inherit the Simplified mapping — script-crossing refusals
are by construction. Canonical-JSON digests make every runtime's
resolved profile byte-verifiable against the same vectors.

## How Rhoella differs

| Instead of | Rhoella |
|---|---|
| Four Fluent implementations hoping they agree | One arbiter generating vectors; four runtimes proving parity in CI |
| Loose CLDR data that drifts silently | A sealed, checksummed, lazy data package — corruption fails loudly |
| ICU monolith via per-platform native bindings | Small engines in each runtime's own language; one optional native core; wasm-ready |
| Hand-rolled punctuation rules per pipeline | Authored traditions, sealed, nameable, overridable, digest-verified across runtimes |
| Release-by-faith | Platforms-first gem publishing (a version never resolves ahead of its builds), OIDC trusted publishing, and a daily audit that fails if any registry drifts from its release |

## Getting started

```bash
gem install rhoella        # Ruby — the reference, with the Rust core inside
cargo add rhoella          # Rust — the production core
npm install rhoella        # TypeScript/Node — pure core, native when built
pip install rhoella        # Python — pure core, native when built
```

Add the optional sealed data package (`rhoella-cldr` on the same
registries) and the locale surfaces resolve; without it, core Fluent
resolution still works and the locale functions raise the named
install hint.

```ftl
clause-count = { NUMBER($n) ->
  [one] Clause { $n }
 *[other] Clauses { $n }
}
```

Source, issues, and the conformance vectors live in the
[rhoella organization](https://github.com/rhoella); the shipped
version matrix is on the [versions page](/versions/). Labels flow
onward — Metanorma ships them as structured NewsML-G2 feeds, and any
pipeline can consume the same resolved strings.
