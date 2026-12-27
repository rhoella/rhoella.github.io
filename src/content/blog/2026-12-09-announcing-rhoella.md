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
the package itself. The constraint also shapes the error taxonomy: in
an offline binary there is no operator watching a dashboard when a
locale fetch fails, so the only place a failure can surface is the
rendering pipeline itself, and the taxonomy is designed for that
reader — the pipeline author, holding a build log, who needs the error
to say which locale, which artifact, and which check failed.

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

## What the engine localizes

The strings Rhoella renders are the connective tissue of a document.
The clause counter with plural selection shows the shape:

```ftl
clause-count = { NUMBER($n) ->
  [one] Clause { $n }
 *[other] Clauses { $n }
}
```

and the same shape carries the rest: a note caption renders as
`label-note = Note {$n} to entry`, and a cross-reference to a note in
another clause renders as `label-xref = {$parent}, Note {$n} to entry` —
two messages whose agreement is the difference between a document that
cites itself correctly and one that does not. The count of distinct
label kinds a standards document carries is larger than it looks:
figures and tables with shared counters, formulas, term entries,
annexes and their subclauses, ordered-list items at several depths,
footnote markers, and the boilerplate banners every edition repeats —
each one a message that must pluralize, order, and punctuate correctly
in every language the edition ships in, and each one a place where a
hand-rolled format string would silently get one of those wrong.

Two engine-level decisions complete the surface. The bare engine
registers no builtins: `NUMBER` and its companions come from the
per-bundle registry the host declares, which keeps the core small and
its semantics inspectable — a host that wants no locale functions at
all resolves pure Fluent, and a host that wants them declares exactly
the registry its documents use. And the isolation characters that
Fluent places around placeables are preserved in output as the
specification defines, so a rendered label carries the same
bidirectional-text protections a browser-side Fluent deployment would
produce — which matters wherever a document mixes left-to-right and
right-to-left scripts in one line, and which a label formatter that
interpolates raw strings silently drops.

## One semantic, four runtimes

Rhoella's discipline is conformance **by execution, not by promise**,
enforced in three published layers. The first imports the upstream
Fluent parser fixtures — thirty-nine of them, verbatim from the
projectfluent repository — with a committed classification manifest
that records, per fixture, whether Rhoella is conformant, partial, or
deliberately lenient, so even the gaps are data rather than folklore.
The second imports the fluent-rs behavior fixtures — one hundred and
twenty-eight resolution assertions covering cycles, isolation,
attribute references, and case transform — so the engine's semantics
are checked against the reference implementation's observable behavior,
not against a prose description of it. The third layer is Rhoella's
own: the Ruby reference implementation is the arbiter, and it generates the
resolution vectors that every sibling runtime vendors at a pinned ref
and reproduces in its own CI — byte-identical strings and JSON, or the
build fails. The conformance suite is itself a published, versioned
artifact; sibling repositories diff
against it verbatim in CI, so no runtime keeps private fixtures and
none can drift quietly.

The four legs: the Ruby reference and gem (with the Rust core inside
through magnus; no runtime dependencies), the Rust core (dependency-
free beyond serde), a wasm-deployable pure TypeScript core — the one
that powers the playground on this site — with a native binding, and a
pure Python core with a PyO3 mirror. Same
errors, same isolation, same raw format, same resolution order. The
TypeScript and Python cores are semantics-carrying implementations
rather than bindings: each one implements the model and proves itself
against the same vectors rather than delegating the question to a
native library, and the vector discipline exists precisely because two
of the four legs are implementations.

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
offline into checksum-sealed JSON with a manifest and a delta, at a
pinned CLDR release. The delta matters for distribution: the manifest
describes the full baked state, and the delta layer carries what
changed from the previous release, so an installation that already
holds one sealed release can reach the next without re-downloading the
whole corpus — under the same digests, so the shortcut is as
verifiable as the full artifact. At
runtime the data resolves lazily (explicit path → installed package →
environment variable), every artifact is verified against its digest
before use, and corruption raises a named error. The layer's version
floor is declared like any dependency's: the engine declares which data
release it requires, and an installation whose data lags the engine's
floor is refused rather than tolerated. Collation is gated
per-locale against ICU as the oracle, and the root UCA tables are
proven against the Unicode ConformanceTest pairs — hundreds of
thousands of them — in CI, so a mis-collated index is caught where it
is produced rather than by a reader of a printed index.

## Punctuation traditions as configuration

This is the part no other stack does. A Rhoella punctuation profile is
authored from the primary sources — JIS Z 8301 (附属書 H) and 公用文作成の
考え方 for Japanese, GB/T 15834—2011 for Simplified Chinese, the Taiwan and
Hong Kong traditions for Traditional, CLDR quotation delimiters
with the ISO House Style for English — as l10n *config* a renderer
reads, never glyph tables. Profiles are keyed by written-language code
(`jpn-Jpan`, `zho-Hans`, `zho-Hant-TW`, `zho-Hant-HK`, `eng-Latn`);
traditions are nameable variants (`jis` / `koumbun`, `gbt15834`); and a
document can override any construct by form name or structure. A Hant
tag can never inherit the Simplified mapping — script-crossing refusals
are by construction. Canonical-JSON digests make every runtime's
resolved profile byte-verifiable against the same vectors.

## In the pipeline

Rhoella's consumer in the Metanorma toolchain is the internationalization
layer of the rendering stack: the isodoc i18n gem depends on Rhoella and
rhoella-cldr at declared version floors and renders its labels through
the engine. The dependency floors are published as part of the
contract: a rendering stack that upgrades its engine knows which data
release it must carry with it, and the pairing is enforced at install
time rather than discovered at render time. The connection runs one level deeper, to the labeling side
of the pipeline: the LADL labeling engine's label catalogs carry Fluent
patterns, and the patterns resolve through Rhoella at render time — one
pipeline in which a document's labels are computed by one engine and
localized by another, with the handoff as data in both directions. The
resolved strings are ordinary data, and any pipeline that renders
localized labels can consume the same output the same way.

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
install hint. At publication the versions were 0.3.10 on RubyGems, 0.3.8
on crates.io and npm, and 0.3.7 on PyPI, with rhoella-cldr at 0.2.7 —
all BSD-2-Clause, all published platforms-first; the [versions page](/versions/)
carries the current matrix. The release
discipline behind those numbers is part of the engine's contract with
its embedders: a version that appears in a registry has its platform
builds behind it, the publish path runs on trusted publishing, and a
daily audit fails the project if any registry's copy drifts from its
release — so a sealed binary that resolves `rhoella` today resolves
the same bytes tomorrow.

```ftl
clause-count = { NUMBER($n) ->
  [one] Clause { $n }
 *[other] Clauses { $n }
}
```

## A first catalog

The shortest way to see the whole contract is a two-message catalog.
This is the resource the site's [get-started page](/start/) runs — its
outputs are computed by the engine at build time, not transcribed:

```ftl
hello = Hello, { $name }!
welcome = Welcome to { -brand }.
-brand = Rhoella
  .tagline = the flow engine
```

Formatting `hello` with `name` set to `Ada` returns `Hello, Ada!` from
the Ruby reference, and the same two calls return the same strings from
`new Bundle()` in TypeScript, `Bundle()` in Python, and `Bundle::new` in
Rust:

```ruby
require "rhoella"

bundle = Rhoella::Bundle.new
bundle.add_resource(<<~FTL)
  hello = Hello, { $name }!
  welcome = Welcome to { -brand }.
  -brand = Rhoella
    .tagline = the flow engine
FTL

bundle.format("hello", { "name" => "Ada" })   # => "Hello, Ada!"
bundle.format("welcome")                       # => "Welcome to Rhoella."
```

Two things in that snippet are the engine's character in miniature. The
second call takes no argument at all: `welcome` refers to the term
`-brand`, and the term resolves inside the message, so a brand name is
written once and every message that cites it agrees — the same
discipline a standard's boilerplate needs. And in the first call
`{ $name }` is a placeable, which the engine wraps in the isolation
characters the Fluent specification prescribes: invisible in the
output, load-bearing wherever a line mixes left-to-right and
right-to-left script. The [guide](/guide) walks the syntax through
seven lessons, each one a resource, a format call, and the output the
call returns.

## Status, honestly stated

The engine is small on purpose, and its boundaries are part of the
contract rather than a gap in it. Four of them matter to an adopter.

**Numbers do not render here.** Rhoella owns the localization
*configuration* for numbers — the CLDR symbols, patterns, and grouping
sizes a locale declares — and hands them to a renderer; the arithmetic
and the publication conventions live in
[plurimath](https://rubygems.org/gems/plurimath). Wherever a sealed
pattern carries `{0}` or `{1}`, filling the placeholder is the host's
job.

**Punctuation is configuration, not an algorithm.** A profile says which
marks a written language uses for each construct and where the
terminator goes; rhoella holds no punctuation algorithm and never
rewrites an author's prose. The renderer realizes the text.

**The locale data is optional, and its absence is loud.** Without
`rhoella-cldr`, core Fluent resolution — messages, variables, `NUMBER`,
exact-string selects — works untouched, and the first locale-surface
call raises a named error that says what to install. A locale the
package lacks answers `nil` through the subtag ladder; a broken package,
a checksum mismatch, or an unknown variant raises. Nothing falls back to
English.

**A spellout rule the evaluator does not implement raises.** The RBNF
subset renders the baked rule shapes and fails loudly on anything else,
rather than approximating a number in a way no reader would notice.

Source, issues, and the conformance vectors live in the
[rhoella organization](https://github.com/rhoella); the shipped
version matrix is on the [versions page](/versions/). A document's
labels are its most-read strings, repeated on every page and cited in
every reference — and they now flow through an engine that can prove,
in every runtime that touches them, that they arrived well-formed:
same plural category, same collation order, same punctuation
tradition, byte for byte, in every language the document ships in and
every runtime that renders it.
