---
author: "Rhoella Team"
title: "Announcing Rhoella: well-formed labels, flowing"
description: "One Fluent semantic across four runtimes, a checksum-sealed CLDR layer, and punctuation traditions as overridable config — the localization engine for normative publishing."
categories: ["announcement"]
---

Rhoella is a localization engine for normative publishing: a minimal,
disciplined implementation of [Fluent](https://projectfluent.org) (FTL)
that renders translation labels for standards documents, together with
the sealed locale-data layer and the East-Asian punctuation traditions
that no generic i18n stack models. It runs natively in Ruby, Rust,
TypeScript, and Python — and it proves the same semantics in all four.

The name is from the Greek ῥοία (*rhoía*), a stream: text flowing —
well-formed labels, in every script, through every runtime, arriving
byte-identical.

## Why we built it

Metanorma renders ISO, IEC, ITU, and national-body standards: clause
headings, terms, figure and table captions, notes, boilerplate —
localized into dozens of languages. In a normative artifact, a wrong
plural category, a mis-collated index, or a Simplified-Chinese mark in
a Traditional-Chinese document is not a cosmetic bug; it is a defect in
the document. A clause label that reads "Clauses 5" in an English
standard, or a note caption that pluralizes wrongly in the Japanese
edition, is an error in a document whose readers rely on it as
authoritative text, and no amount of surrounding correctness repairs
the reader's trust once the label is visibly wrong.

And the engine cannot fix what it cannot see: it has to
fail loudly, never silently fall back to another locale's conventions.
A localization stack's most dangerous failure mode is the quiet one —
a missing string resolved from the wrong language, a plural category
guessed, a punctuation convention substituted — because the output
still looks like a finished document. Rhoella's design rule is that
those cases are named errors, visible at the point where they occur.

The toolchain also runs sealed: Metanorma ships as offline binaries
(tebako payloads), so localization cannot fetch anything at runtime.
Data must be pinned, checksummed, and served from the package itself.
This constraint eliminates the architecture most i18n stacks assume —
a service, a CDN, a runtime fetch of updated locale data — and demands
the opposite: the locale data is part of the artifact, verified like
code. The constraint also shapes the error taxonomy: in an offline
binary there is no operator watching a dashboard when a locale fetch
fails, so the only place a failure can surface is the rendering
pipeline itself, and the taxonomy is designed for that reader — the
pipeline author, holding a build log, who needs the error to say which
locale, which artifact, and which check failed.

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

The strings Rhoella renders are the connective tissue of a standards
document. The launch example is clause counting with plural selection:

```ftl
clause-count = { NUMBER($n) ->
  [one] Clause { $n }
 *[other] Clauses { $n }
}
```

and the same shape carries the rest of the document's captions: a note
label renders as `label-note = Note {$n} to entry`, and a
cross-reference to a note in another clause renders as
`label-xref = {$parent}, Note {$n} to entry` — two messages whose
agreement is the difference between a document that cites itself
correctly and one that does not. The engine surfaces Fluent's full
resolution model for these messages: messages, terms, attributes,
multiline patterns, placeables and references, selectors, bounded
resolution with cycles and missing references as named errors, isolated
raw format, and case transform with fluent-rs semantics.

The locale surfaces sit behind the sealed data layer: CLDR plural
categories, RBNF spellout and ordinals, calendar symbols, list patterns,
the number configuration — number rendering itself stays with plurimath,
which owns formula and quantity typesetting — display names, units in
long, short, and narrow forms with per-quantity and per-plural-category
patterns, quotation delimiters, and UCA collation with root tables plus
per-locale tailorings.

Two engine-level decisions complete the surface. The bare engine
registers no builtins: in the core Fluent path, `NUMBER` and its
companions come from the per-bundle registry the host declares, which
keeps the engine's core small and its semantics inspectable — a host
that wants no locale functions at all resolves pure Fluent, and a host
that wants them declares exactly the registry its documents use. And
the isolation characters that Fluent places around placeables are
preserved in output as the specification defines, so a rendered label
carries the same bidirectional-text protections a browser-side Fluent
deployment would produce, which matters when a document mixes
left-to-right and right-to-left scripts in one line.

## One semantic, four runtimes

Rhoella's discipline is conformance **by execution, not by promise**.
Conformance is enforced in three published layers. The first imports the
upstream Fluent parser fixtures — thirty-nine of them, verbatim from the
projectfluent repository — with a committed classification manifest that
records, per fixture, whether Rhoella is conformant, partial, or
deliberately lenient, so even the gaps are data rather than folklore.
The second layer imports the fluent-rs behavior fixtures — one hundred
and twenty-eight resolution assertions covering cycles, isolation,
attribute references, and case transform — so the engine's semantics are
checked against the reference implementation's observable behavior, not
against a prose description of it. The third layer is Rhoella's own: the
Ruby reference implementation generates the resolution vectors that
every sibling runtime vendors at a pinned ref
and reproduces in its own CI — byte-identical strings and JSON, or the
build fails. The conformance suite is itself a published, versioned
artifact; sibling repositories diff
against it verbatim in CI, so no runtime keeps private fixtures and
none can drift quietly.

The four legs: the Ruby reference and gem, with the Rust core embedded
through the magnus extension and the pure-Ruby path selectable with
`RHOELLA_ENGINE=ruby`; the Rust core, the production engine; a
wasm-deployable pure TypeScript core — the one that powers the
playground on this site — with a native binding for Node; and a pure
Python core with a PyO3 mirror. Same
errors, same isolation, same raw format, same resolution order.

The ownership among the legs is stated so that contributors know where
semantics are decided: the Ruby reference is the arbiter, the Rust core
is the production engine, and the TypeScript and Python cores are
semantics-carrying implementations rather than bindings — each one
implements the model, and each one proves itself against the same
vectors rather than delegating the question to a native library. A
binding cannot drift, but an implementation can, and the vector
discipline exists precisely because two of the four legs are
implementations.

## The sealed locale layer

The engine ships code only. The locale data is a separate package,
[rhoella-cldr](https://github.com/rhoella/rhoella-cldr): CLDR baked
offline into checksum-sealed JSON with a manifest and a delta, at a
pinned CLDR release. At
runtime the data resolves lazily — explicit path, then installed
package, then environment variable — every artifact is verified against its digest
before use, and corruption raises a named error rather than rendering
against whatever bytes happen to be present. The layer's version floor
is declared like any dependency's: the engine declares which data
release it requires, and an installation whose data lags the engine's
floor is refused rather than tolerated.

Collation is the layer's hardest surface, and it is gated like the
code. Per-locale collation output is checked
against ICU as the oracle, and the root UCA tables are
proven against the Unicode conformance test pairs — hundreds of
thousands of them — in CI, so a mis-collated index is caught where it
is produced rather than by a reader of a printed index.

## Punctuation traditions as configuration

This is the part no other stack does. A Rhoella punctuation profile is
authored from the primary sources — JIS Z 8301 (附属書 H) and 公用文作成の
考え方 for Japanese, GB/T 15834—2011 for Simplified Chinese, the Taiwan
and Hong Kong conventions for Traditional, CLDR quotation delimiters
with the ISO House Style for English — as l10n *config* a renderer
reads, never glyph tables. Profiles are keyed by written-language code
(`jpn-Jpan`, `zho-Hans`, `zho-Hant-TW`, `zho-Hant-HK`, `eng-Latn`);
traditions are nameable variants (`jis` / `koumbun`, `gbt15834`); and a
document can override any construct by form name or structure.

The security property is structural rather than procedural: a
Traditional-Chinese document cannot inherit a Simplified-Chinese
mapping, because script-crossing requests are refused by construction,
not by convention. And the profiles are verifiable artifacts: canonical-JSON digests make every runtime's
resolved profile byte-comparable against the same vectors, so the
punctuation a Japanese standard ships with is provably the punctuation
the profile defines, in every runtime that rendered any part of it.

## How Rhoella differs

| Instead of | Rhoella |
|---|---|
| Four Fluent implementations hoping they agree | One arbiter generating vectors; four runtimes proving parity in CI |
| Loose CLDR data that drifts silently | A sealed, checksummed, lazy data package — corruption fails loudly |
| ICU monolith via per-platform native bindings | Small engines in each runtime's own language; one optional native core; wasm-ready |
| Hand-rolled punctuation rules per pipeline | Authored traditions, sealed, nameable, overridable, digest-verified across runtimes |
| Release-by-faith | Platforms-first gem publishing (a version never resolves ahead of its builds), OIDC trusted publishing, and a daily audit that fails if any registry drifts from its release |

## In the standards pipeline

Rhoella's consumer in the Metanorma toolchain is the internationalization
layer of the rendering stack: the isodoc i18n gem depends on Rhoella and
rhoella-cldr at declared version floors, and renders its labels through
the engine. The dependency floors are published as part of the contract:
a rendering stack that upgrades its engine knows which data release it
must carry with it, and the pairing is enforced at install time rather
than discovered at render time. The connection runs one level deeper, to the labeling side
of the pipeline: the LADL labeling engine's label catalogs carry Fluent
patterns, and the patterns resolve through Rhoella at render time — one
pipeline in which a document's labels are computed by one engine and
localized by another, with the handoff as data in both directions.

The release discipline extends through the matrix: the versions page
records, per runtime and per package, which builds back each published
version, so a pipeline can see at a glance that the version it resolved
has its platform builds behind it.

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
install hint. Current published versions are 0.3.10 on RubyGems, 0.3.8
on crates.io and npm, and 0.3.7 on PyPI, with rhoella-cldr at 0.2.7 —
all under the BSD 2-Clause license, all published platforms-first.

Source, issues, and the conformance vectors live in the
[rhoella organization](https://github.com/rhoella); the shipped
version matrix is on the [versions page](/versions/). A standards
document's labels are its most-read strings, repeated on every page and
cited in every reference — and they now flow through an engine that can
prove, in every runtime that touches them, that they arrived well-formed:
same plural category, same collation order, same punctuation tradition,
byte for byte, in every language the document ships in.
