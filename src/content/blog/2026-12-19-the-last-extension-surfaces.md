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

## The wave's numbers

- `rhoella-cldr` **0.2.38** — 1,307 artifacts sealed, +79 added (the
  derived-annotation family and `segmentations.json`) and 50 changed (the
  units files), delta against 0.2.37.
- **123-case oracle** (`extensions-oracle.json`) reproduced by the Ruby
  reference, the Rust core, the pure TS/Python readers and the native
  bindings.
- Specification: `docs/locale-data-package.md` now **7,146 words**.

Everything is on the [versions page](/versions/), and the contracts are
in the [specifications](/specs/).
