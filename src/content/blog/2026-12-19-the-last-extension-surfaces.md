---
author: "Rhoella Team"
title: "The last extension surfaces: keywords, segments, gender, derived emoji"
description: "The final four extension families landed — the BCP 47 -u- keyword parser, the segmentations and sentence suppressions, the units' grammatical gender and case patterns, and the derived emoji annotations — across rhoella-cldr 0.2.38 and all four legs."
categories: ["release"]
---

The last of the extension candidates shipped in one wave (rhoella#248–#251):
`rhoella-cldr` **0.2.38** and the four legs at gem **0.3.54**, Rust
**0.3.51**, TypeScript **0.3.51**, and Python **0.3.50**. A 123-case
oracle pins all of it.

The four are the extension candidates the sealed package had listed but
not yet answered: the BCP 47 `-u-` keyword list, CLDR's segmentation
metadata, the units' grammatical gender and case patterns, and the
annotations for derived emoji. Each is a lookup surface over the same
sealed package the rest of the locale layer reads — resolved through the
same subtag ladder, sealed with a SHA-256 digest per artifact, and bound
by the same two-tier error law: a locale the package lacks answers
`nil`, a damaged package or an unknown variant raises `CldrError`, and
nothing falls back to English.

## The `-u-` keyword parser: `locale_keywords`

`Rhoella.locale_keywords(locale)` reads the BCP 47 Unicode extension out
of a locale id — the `u` singleton and its key/type pairs — as a plain
map:

```ruby
Rhoella.locale_keywords("de-u-co-phonebk")          # => {"co" => "phonebk"}
Rhoella.locale_keywords("en-US-u-ca-gregory-nu-latn") # => {"ca" => "gregory", "nu" => "latn"}
Rhoella.locale_keywords("en-u-ca-islamic-civil")    # => {"ca" => "islamic-civil"}
Rhoella.locale_keywords("de-u-kr")                  # => {"kr" => true}
Rhoella.locale_keywords("en-x-u-foo")               # => nil  (private use, not a -u- extension)
Rhoella.locale_keywords("en")                       # => nil
```

A valueless key becomes `true`, a multi-subtag value is joined with
`-`, and the parser only accepts the extension when the first singleton
subtag is `u` — `en-x-u-foo` is private use, not a keyword list.

The keyword registry behind it was sealed a release earlier
(`bcp47-keywords.json`, rhoella#242): the 29 `u`-extension keywords —
`ca` calendar, `co` collation, `nu` numbering system, `tz` time zone,
among them — and the 8 `t`-extension keywords, with their descriptions,
aliases and deprecated values. `Rhoella.bcp47_keyword(key)` reads one
record from that registry, so a caller can ask what a key means and a
locale id written by a user or carried in a document can be read
without a hand-rolled parser.

## Segmentations: `segmentations` / `sentence_suppressions`

CLDR's segmentation metadata now rides in the seal as
`data/segmentations.json` — the 12 locales' break-type records
(SentenceBreak, LineBreak, WordBreak, GraphemeClusterBreak) with their
`standard` suppression lists, `variables`, and `segment_rules`.

```ruby
Rhoella.sentence_suppressions("en")     # => ["L.P.", "Alt.", "E.G.", ...] — 151 entries
Rhoella.sentence_suppressions("de-AT")  # => 241 entries (de through the subtag ladder)
Rhoella.sentence_suppressions("ja")     # => nil
Rhoella.segmentations("ja").keys        # => ["GraphemeClusterBreak", "LineBreak", "SentenceBreak", "WordBreak"]
```

The suppression list is what lets a sentence splitter stop guessing:
CLDR names the abbreviations whose period does not end a sentence in
that language (`L.P.`, `Alt.`, `E.G.`, …), and the segmentation record
carries the break-type rules beside them — sentence, line, word, and
grapheme-cluster breaks, with their variables and segment rules. It is
one global artifact covering the twelve locales CLDR ships, so one read
answers for all of them; a locale with no SentenceBreak standard list —
`ja` — answers `nil` instead of borrowing another language's
abbreviations.

## Units with grammar: `unit_gender` / `unit_grammatical_pattern`

The `units/<locale>.json` entries now carry the per-unit grammatical
gender and the case-qualified patterns, so a German unit can agree with
its number *and* its case:

```ruby
Rhoella.unit_gender("length-kilometer", "de")   # => "masculine"
Rhoella.unit_gender("duration-hour", "de")      # => "feminine"
Rhoella.unit_gender("length-kilometer", "en")   # => nil

Rhoella.unit_grammatical_pattern("length-kilometer", count: "other",
                                 locale: "de", grammatical_case: "dative")
# => "{0} Kilometern"
Rhoella.unit_grammatical_pattern("length-kilometer", count: "one",
                                 locale: "de", grammatical_case: "genitive")
# => "{0} Kilometers"
Rhoella.unit_grammatical_pattern("length-kilometer", count: "other",
                                 locale: "de", grammatical_case: "nope")
# => nil
```

The count category falls back to `other` where a case table has no entry
for the category, and an unlisted case is `nil` — same as everywhere
else in the layer. 45 locales carry the gender data; the case tables
cover 15 case values across the locales that declare them.

The unit files already carried the count forms; what was missing was the
grammatical gender a sentence needs when it agrees with the number, and
the case a language puts the unit into. German is the proof:
`length-kilometer` is masculine while `duration-hour` is feminine, and
the dative plural is `{0} Kilometern` where the genitive is
`{0} Kilometers`. An unlisted case is `nil` — the pattern is absent,
not approximated.

## Derived emoji annotations

The derived-annotation family — the skin-tone and gender sequences — is
sealed per locale as `data/annotations-derived/<locale>.json`: 77
locales, 167,512 entries.

```ruby
Rhoella.emoji_derived_annotations("en").length   # => 2386
Rhoella.emoji_derived_annotations("en-AU").length # => 670
Rhoella.emoji_derived_annotation("👋🏻", "en")["tts"]
# => ["waving hand: light skin tone"]
Rhoella.emoji_derived_annotation("😀", "en")     # => nil — base emoji live in emoji_annotation
```

The per-key lookup walks the subtag ladder, mirroring the base
`emoji_annotation` contract.

The base emoji keep their annotations in the existing `emoji_annotation`
family; the derived table is for the sequences CLDR derives from them —
the skin-tone and gender variants. Seventy-seven locales are sealed,
167,512 entries in all, and the lookup walks the subtag ladder per key:
`en-AU` carries a partial override map of 670 entries over `en`'s 2,386,
so a locale that overrides a few annotations inherits the rest instead
of repeating the table. A base-only emoji (`😀`) is `nil` here — it is
not missing, it lives in the base annotation table.

## The wave's numbers

- `rhoella-cldr` **0.2.38** — 1,307 artifacts sealed, +79 added (the
  derived-annotation family and `segmentations.json`) and 50 changed (the
  units files), delta against 0.2.37.
- **123-case oracle** (`extensions-oracle.json`) reproduced by the Ruby
  reference, the Rust core, the pure TS/Python readers and the native
  bindings.
- Specification: `docs/locale-data-package.md` now **7,146 words**.

## How the wave is pinned

Each family landed the way every earlier one did: the Ruby reference
generates `extensions-oracle.json` — 123 cases across the keyword
parser, the segmentations and their suppressions, unit gender, the
case-qualified unit patterns, and the derived annotations — and the Rust
core, the pure TypeScript and Python readers, and the native bindings
each replay that same file, comparing byte-identical strings and JSON in
CI. The fixture lives in each repository, so no runtime keeps private
expectations and none can drift quietly.

With these four families in the seal, the last of the CLDR extension
candidates is answered: one manifest, one SHA-256 digest per artifact,
one reading law, and the same answer in all four runtimes. The new
functions answer on the existing API — `Rhoella.locale_keywords`,
`Rhoella.segmentations`, `Rhoella.sentence_suppressions`,
`Rhoella.unit_gender`, `Rhoella.unit_grammatical_pattern`,
`Rhoella.emoji_derived_annotation` and
`Rhoella.emoji_derived_annotations` — in the gem whose engine wave this
is, and in the Rust, TypeScript and Python packages that replayed the
oracle.

Everything is on the [versions page](/versions/), and the contracts are
in the [specifications](/specs/).
