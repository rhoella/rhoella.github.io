---
author: "Rhoella Team"
title: "The last extension surfaces: keywords, segments, gender, derived emoji"
description: "The last four CLDR extension families — locale keywords, segmentations, unit gender and derived emoji annotations — land in rhoella-cldr 0.2.38 and all four runtimes."
categories: ["release"]
---

What does the `-u-` in `de-u-co-phonebk` actually mean? You can now ask the engine: `Rhoella.locale_keywords` parses the BCP 47 Unicode extension for you.

The last of the extension candidates shipped in one wave (rhoella#248–#251): `rhoella-cldr` **0.2.38** and the four legs at gem **0.3.54**, Rust **0.3.51**, TypeScript **0.3.51** and Python **0.3.50**. A 123-case oracle pins all of it.

These four are the extension candidates the sealed package had listed but not yet answered: the BCP 47 `-u-` keyword list, CLDR's segmentation metadata, the units' grammatical gender and case patterns, and the annotations for derived emoji. Each is a lookup surface over the same sealed package the rest of the locale layer reads. They resolve through the same subtag ladder and carry a SHA-256 digest per artifact. They follow the same two-tier error law: a locale the package lacks answers `nil`; a damaged package or an unknown variant raises `CldrError`. Nothing falls back to English.

## The `-u-` keyword parser: `locale_keywords`

`Rhoella.locale_keywords(locale)` reads the BCP 47 Unicode extension out of a locale id. You get the `u` singleton and its key/type pairs as a plain map:

```ruby
Rhoella.locale_keywords("de-u-co-phonebk")          # => {"co" => "phonebk"}
Rhoella.locale_keywords("en-US-u-ca-gregory-nu-latn") # => {"ca" => "gregory", "nu" => "latn"}
Rhoella.locale_keywords("en-u-ca-islamic-civil")    # => {"ca" => "islamic-civil"}
Rhoella.locale_keywords("de-u-kr")                  # => {"kr" => true}
Rhoella.locale_keywords("en-x-u-foo")               # => nil  (private use, not a -u- extension)
Rhoella.locale_keywords("en")                       # => nil
```

A valueless key becomes `true`, and a multi-subtag value is joined with `-`. The parser only accepts the extension when the first singleton subtag is `u`. That is why `en-x-u-foo` is private use, not a keyword list.

We sealed the keyword registry behind it a release earlier (`bcp47-keywords.json`, rhoella#242). It carries the 29 `u`-extension keywords — `ca` calendar, `co` collation, `nu` numbering system, `tz` time zone, among them — and the 8 `t`-extension keywords, with their descriptions, aliases and deprecated values. `Rhoella.bcp47_keyword(key)` reads one record from that registry. Ask what a key means, or read a locale id a user wrote into a document, without a hand-rolled parser.

## Segmentations: `segmentations` / `sentence_suppressions`

CLDR's segmentation metadata now rides in the seal as `data/segmentations.json`. It holds the 12 locales' break-type records — SentenceBreak, LineBreak, WordBreak, GraphemeClusterBreak — with their `standard` suppression lists, `variables` and `segment_rules`:

```ruby
Rhoella.sentence_suppressions("en")     # => ["L.P.", "Alt.", "E.G.", ...] — 151 entries
Rhoella.sentence_suppressions("de-AT")  # => 241 entries (de through the subtag ladder)
Rhoella.sentence_suppressions("ja")     # => nil
Rhoella.segmentations("ja").keys        # => ["GraphemeClusterBreak", "LineBreak", "SentenceBreak", "WordBreak"]
```

The suppression list lets a sentence splitter stop guessing. CLDR names the abbreviations whose period does not end a sentence in that language (`L.P.`, `Alt.`, `E.G.`, …), and the record carries the break-type rules beside them. One global artifact covers the twelve locales CLDR ships, so one read answers for all of them. When you ask for `ja`, there is no SentenceBreak standard list, and you get `nil` rather than another language's abbreviations.

## Units with grammar: `unit_gender` / `unit_grammatical_pattern`

The `units/<locale>.json` entries now carry the per-unit grammatical gender and the case-qualified patterns. A German unit can agree with its number *and* its case:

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

The count category falls back to `other` where a case table has no entry for the category. An unlisted case is `nil`, the same as everywhere else in the layer. 45 locales carry the gender data; the case tables cover 15 case values across the locales that declare them.

The unit files already carried the count forms. What was missing was the grammatical gender a sentence needs when it agrees with the number, and the case a language puts the unit into. German is the proof. `length-kilometer` is masculine while `duration-hour` is feminine. The dative plural is `{0} Kilometern` where the genitive is `{0} Kilometers`. And an unlisted case is `nil`: the pattern is absent, not approximated.

## Derived emoji annotations

The derived-annotation family — the skin-tone and gender sequences — is sealed per locale as `data/annotations-derived/<locale>.json`: 77 locales, 167,512 entries.

```ruby
Rhoella.emoji_derived_annotations("en").length   # => 2386
Rhoella.emoji_derived_annotations("en-AU").length # => 670
Rhoella.emoji_derived_annotation("👋🏻", "en")["tts"]
# => ["waving hand: light skin tone"]
Rhoella.emoji_derived_annotation("😀", "en")     # => nil — base emoji live in emoji_annotation
```

The per-key lookup walks the subtag ladder, mirroring the base `emoji_annotation` contract.

The base emoji keep their annotations in the existing `emoji_annotation` family. The derived table is for the sequences CLDR derives from them — the skin-tone and gender variants. Seventy-seven locales are sealed, 167,512 entries in all, and the lookup walks the subtag ladder per key. `en-AU` carries a partial override map of 670 entries over `en`'s 2,386. A locale that overrides a few annotations inherits the rest instead of repeating the table. A base-only emoji (`😀`) is `nil` here. It is not missing: it lives in the base annotation table.

## The wave's numbers

- `rhoella-cldr` **0.2.38** — 1,307 artifacts sealed, +79 added (the derived-annotation family and `segmentations.json`) and 50 changed (the units files), delta against 0.2.37.
- **123-case oracle** (`extensions-oracle.json`) reproduced by the Ruby reference, the Rust core, the pure TS/Python readers and the native bindings.
- Specification: `docs/locale-data-package.md` now **7,146 words**.

## Compatibility and limitations

The new families arrive with `rhoella-cldr` 0.2.38 and the engine versions named above. An older package does not carry them, and an older leg does not expose the new functions. The package stays optional: core Fluent resolution never reads it.

A miss through the subtag ladder is `nil`; an unknown variant raises `CldrError`. The segmentation metadata covers the twelve locales CLDR ships, and the gender and case data cover only the locales that declare them — 45 for gender. A locale outside those sets gets `nil`, not a borrowed answer.

## How the wave is pinned

Each family landed the way every earlier one did. The Ruby reference generates `extensions-oracle.json` — 123 cases across the keyword parser, the segmentations and their suppressions, unit gender, the case-qualified unit patterns, and the derived annotations. The Rust core, the pure TypeScript and Python readers, and the native bindings each replay that same file, comparing byte-identical strings and JSON in CI. The fixture lives in each repository, so no runtime keeps private expectations and none can drift quietly.

With these four families in the seal, the last of the CLDR extension candidates is answered: one manifest, one SHA-256 digest per artifact, one reading law, and the same answer in all four runtimes. You will find the new functions on the existing API — `Rhoella.locale_keywords`, `Rhoella.segmentations`, `Rhoella.sentence_suppressions`, `Rhoella.unit_gender`, `Rhoella.unit_grammatical_pattern`, `Rhoella.emoji_derived_annotation` and `Rhoella.emoji_derived_annotations` — in the gem whose engine wave this is, and in the Rust, TypeScript and Python packages that replayed the oracle.

Upgrade `rhoella-cldr` to 0.2.38 and the engine to the versions above (`gem install rhoella-cldr -v 0.2.38`, or the equivalent for your runtime). Everything is on the [versions page](/versions/), and the contracts are in the [specifications](/specs/) — see the [locale data package](/specs/locale-data-package/) and [locale surfaces](/specs/locale-surfaces/) specs.
