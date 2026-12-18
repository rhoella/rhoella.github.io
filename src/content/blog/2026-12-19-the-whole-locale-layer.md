---
author: "Rhoella Team"
title: "The whole locale layer, sealed"
description: "Twenty-seven data releases in four days: the optional rhoella-cldr package now carries the full CLDR surface — 1,307 checksum-sealed artifacts at CLDR 49 — and every one of them answers byte-identically in Ruby, Rust, TypeScript, and Python."
categories: ["locale-data", "recap"]
---

Over four days (December 15–18), the sealed locale layer grew from a
handful of families into the full CLDR surface. `rhoella-cldr` moved
through **27 releases** (0.2.12 → 0.2.38), the engine followed in
lockstep on all four legs (the last patch wave: gem 0.3.54, Rust core
0.3.51, TypeScript 0.3.51, Python 0.3.50), and **30 extension issues**
closed along the way.

The package now seals **1,307 artifacts** at CLDR 49 — about 84 MB of
JSON, every file digested in `manifest.json`, every change recorded in
`delta.json`. The specification behind it (`docs/locale-data-package.md`)
grew to **7,146 words**.

## What the layer answers now

The job of the layer is the same as on day one — the engine ships code,
the data is an optional, checksum-verified package — but the vocabulary
is now a working description of what a locale *is*:

- **Dates and numbers** — date and time patterns and skeletons,
  relative dates, date-interval formats, day-period rules (the
  midnight-spanning intervals and their TR35 am/pm fallback), the
  territory's calendar preferences and time data, week data (first day,
  minimal days, weekend bounds), the seventeen CLDR calendars (gregorian
  plus the sixteen non-gregorian tables), plural ranges, currency
  fraction metadata, and the numbering-systems registry.
- **Locales and identities** — locale-alias canonicalization (the
  ordered Alias Rules loop, the Territory Exception through likely
  subtags), `maximize_locale` / `minimize_locale`, parent-locale
  overrides, TR35 language-matching distances, the BCP 47 keyword
  registry (`u` and `t` extensions), and the `-u-` keyword parser
  (`locale_keywords`).
- **Geography** — territory containment and its inverse, subdivision
  containment (413 containers, 5,046 subdivisions), the subdivision and
  zone aliases, and the Windows zone-name mapping (142 names, 505
  territory entries).
- **Text and emoji** — character fallbacks (169 code points and their
  ordered substitutes), emoji annotations (78 locales, 138,598 entries),
  the derived annotations (skin-tone and gender sequences — 77 locales,
  167,512 entries), and the segmentations record with its SentenceBreak
  suppressions (`sentence_suppressions("en")` → 151 entries).
- **Grammar and names** — grammatical features (61 locales' case and
  gender lists, the derivations and person-list policies), unit gender
  and the case-qualified unit patterns, and the person-names graph
  (`person_name_order`, `person_name_pattern`, 95 locales).
- **Units, currencies, and the rest of the existing surface** — units and
  their compounds, unit preferences and measurement data, currency
  names, symbols, and patterns.

A few calls, straight from the reference:

```ruby
Rhoella.canonical_locale("en-UK")                    # => "en-GB"
Rhoella.language_match_distance("en-AU", "en-GB")    # => 3
Rhoella.territory_containers("US")                   # => ["021", "UN"]
Rhoella.windows_zone("Eastern Standard Time", "CA")  # => ["America/Toronto", "America/Iqaluit"]
Rhoella.numbering_system("arab")["digits"]           # => "٠١٢٣٤٥٦٧٨٩"
Rhoella.person_name_order("ja")                      # => "surnameFirst"
Rhoella.person_name_pattern("en")                    # => "{given-informal} {surname}"
Rhoella.emoji_annotation("😀", "en")
# => {"default" => ["cheerful", "cheery", "face", ...], "tts" => ["grinning face"]}
Rhoella.unit_gender("length-kilometer", "de")        # => "masculine"
Rhoella.unit_grammatical_pattern("length-kilometer", count: "other",
                                 locale: "de", grammatical_case: "dative")
# => "{0} Kilometern"
```

## Four legs, one oracle

Each family landed the same way. The Ruby reference and the Rust core
gained the surface first, then the napi addon and the PyO3 binding, then
the pure TypeScript and Python readers mirroring them. Every wave
generated an oracle from the reference — a JSON file of hand-picked and
swept cases (up to 5,464 of them) — and every leg's test suite answers
to that same oracle, comparing byte-identical strings and JSON. The
shared fixture is copied into each repository, so no runtime keeps
private expectations and no runtime can drift quietly.

The error law held throughout: a miss through the subtag ladder is
`nil` (or `None`/`null`), while a missing or corrupted data package is a
named `CldrError`. No surface falls back to English.

## The boundary still holds

The number boundary did not move: numbers render in
[plurimath](https://rubygems.org/gems/plurimath), and rhoella owns only
the CLDR config and the localized vocabulary. Wherever a pattern carries
`{0}` or `{1}`, the placeholder stays the host's to fill. The layer
remains optional: core Fluent resolution never touches it, and the
sealed package verifies every artifact against its digest on read.

The full contracts live in the
[specifications](/specs/) (`locale-data-package.md`, `number-format.md`,
`dates.md`, `units-and-currencies.md`, `locale-surfaces.md`), and the
current versions of every package are on the
[versions page](/versions/).
