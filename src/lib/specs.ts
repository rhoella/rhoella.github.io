/*
 * The specification suite: the metadata for the twenty-three normative
 * contracts rendered under /specs/<slug>/ (synced from the rhoella
 * gem's docs/). Titles, word counts, the covers summary and the issue
 * that landed each contract live here; the markdown lives in
 * src/content/specs/.
 */
export interface SpecMeta {
  slug: string
  file: string
  title: string
  words: string
  covers: string
  issue: string | null
}

export const SPECS: SpecMeta[] = [
  {
    slug: 'native-engine',
    file: 'native-engine.md',
    title: 'The native engine',
    words: '1,922',
    covers: 'the magnus extension: load order and the Native.available?/active?/engine fallback, the platform gems (lib/rhoella/<major.minor>/rhoella_native.*, RUBY_CC_VERSION and the cross image built from docker/ — the official rake-compiler-dock 1.13.0 image (Ruby 4.1.0 final) plus the rb-sys Rust layer — the released-Ruby ABI-check note, the -linux-gnu / -linux-musl platform tagging, the built-gem assertion, the platform smoke gate on a runner that executes every gem, the pinned Rust toolchain and Rhoella::Native.build_info), the stable-API compiled fallback, the data-directory seeding seam, the Context architecture (Rhoella::Data shares the read-only artifacts by identity; Rhoella::Context owns the per-Ractor state; the no-setup worker contract, the eager-loaded worker constants (Ruby < 3.4), the main-only configuration guard, the explicit context: seam and the fresh-process 169-probe Ractor conformance spec) and the Ractor contract.',
    issue: null,
  },
  {
    slug: 'cli',
    file: 'cli.md',
    title: 'The rhoella command line',
    words: '1,304',
    covers: 'the rhoella executable (gem and standalone Rust binary): lint, validate (--locale, --cldr), fmt (--check, --stdin), extract, qa (--source, --target, --source-locale, --target-locale, --json), diff (OLD NEW, --json), migrate icu-mf1 (ICU MessageFormat 1 → MF2/Fluent with the loss report), xliff export / xliff import, cldr verify and cldr locales, doctor; exit codes; package resolution.',
    issue: 'rhoella#267',
  },
  {
    slug: 'catalog-qa',
    file: 'catalog-qa.md',
    title: 'Catalog QA, diff and pseudo-localization',
    words: '1,463',
    covers: 'the localization workflow toolkit over the engine’s own Fluent parser and the target locale’s CLDR plural rules: qa_catalog(source, target, source_locale:, target_locale:) with its eleven finding codes — parse-error, missing-message, extra-message, missing-attribute, extra-attribute, identical-to-source, missing-variable, extra-variable, missing-term, extra-term, missing-plural-arm — and their deterministic three-phase order, diff_catalog(old, new) change records (added, removed, changed-value, added/removed/changed-attribute, variable/term/arm added/removed), pseudo_localize(text) (the 52-letter accent map), and the gem CLI rhoella qa / rhoella diff line and JSON output shapes and exit codes.',
    issue: 'rhoella#497',
  },
  {
    slug: 'fluent-engine',
    file: 'fluent-engine.md',
    title: 'The Fluent engine',
    words: '3,205',
    covers: 'the supported FTL subset (EBNF), the v3 line-machine parser with junk recovery, the AST/IR with UTF-16 surrogate-straddle pairing, the Bundle API and its Parser/Overriding error records, Formatter resolution (term isolation, cycles, the 1,000-placeable budget, use_isolating: false), the rhoella-testsuite conformance pipeline, the concrete syntax tree (Rhoella::CST: parse / print round-trip, the incremental CstStream, span-carrying diagnostics, and the Document / Entry / Attribute / Diagnostic objects), and the Fluent 2.0 upstream watch.',
    issue: null,
  },
  {
    slug: 'locale-data-package',
    file: 'locale-data-package.md',
    title: 'The sealed CLDR data package',
    words: '8,781',
    covers: 'the code/data boundary, manifest.json and delta.json schemas, the 1,332-artifact inventory at CLDR 49.1 (plus 727 sealed binary forms), the three-tier resolution order, SHA-256 verification on every read, the subtag ladder, the CLDR parent-locale overrides (parent_locale / collation_parent), the likely-subtags maximization/minimization (maximize_locale / minimize_locale), the measurement vocabulary (measurement_data), the locale-alias canonicalization (canonical_locale), the territory containment (territory_containment / territory_contains / territory_containers) and the subdivision containment (subdivision_contains / subdivision_container / subdivision_containment) and the character fallbacks (character_fallback / character_fallbacks) and the language matching (language_match_distance / language_matching) and the grammatical features (grammatical_features / grammatical_derivations / person_list_gender) and the emoji annotations (emoji_annotation / emoji_annotations) and the BCP 47 keyword registry and the subdivision/zone aliases (bcp47_keyword / bcp47_keywords / subdivision_alias / zone_alias) the person names (person_names / person_name_order / person_name_pattern) and the last extension surfaces (locale_keywords, segmentations, sentence_suppressions, unit_gender, unit_grammatical_pattern, emoji_derived_annotation, emoji_derived_annotations) and the cldr-misc families (locale_layout, context_transforms / context_transform, character_labels / character_label / character_label_pattern, typographic_names / typographic_name, exemplar_characters) and the numbers.json families (compact_decimal_formats / compact_decimal_pattern, currency_spacing, number_symbols_for) and the regional-grouping scope (rg_scope), the JSON Schemas (schemas/ — one draft 2020-12 schema per artifact family, tools/schema_check.rb, and the schema gate embedded in verify_cldr.rb), the two-tier error law, the one-command bake_all re-bake driver and the CLDR 50 migration checklist, the Unicode 18.0.0 case-mapping artifact (casing.json) and the supplementary register (script-metadata, territory-info, primary-zones, calendar-data, code-mappings, language-groups), and the offline bake / all-from-tag embed pipeline.',
    issue: 'rhoella#24',
  },
  {
    slug: 'messageformat2',
    file: 'messageformat2.md',
    title: 'MessageFormat 2 — the full specification',
    words: '1,572',
    covers: 'the whole Unicode MessageFormat 2 specification (.input/.local/.match, the full ABNF grammar with unquoted literals and the Unicode name classes, markup and attributes, the data-model validations, the default function registry :string :number :integer :percent :offset :currency :date :time :datetime :spellout :ordinal with intl-NumberFormat options over the sealed CLDR data, u:dir/u:id, the Default Bidi Strategy, the fallback shapes and the recoverable error list, the parts API, custom functions), the official unicode-org conformance suite at f7de92a0593b — vendored at testsuite/mf2/ and run by every runtime leg (462/462 in all four: the Ruby reference, the Rust core with its host-function registry, TypeScript with the value-returning host-handler contract, Python), the deterministic JSON report (schema rhoella-mf2-conformance/1, CI-gated by --check), the upstream watch (report-only), and the 185-case version-2 oracle as the byte-identical cross-leg check.',
    issue: 'rhoella#405',
  },
  {
    slug: 'mf2-migration',
    file: 'mf2-migration.md',
    title: 'MessageFormat 2 — what it is and how to migrate',
    words: '1,299',
    covers: 'the MessageFormat 2 adoption guide: what MF2 is (declarations, .match selection, functions, recoverable errors, the Default Bidi Strategy), where the ecosystem stands on 2026-12-31 with dated citations (the spec Stable since CLDR 47, ICU 79 technology preview, the ICU4X parser PRs, JavaScript messageformat 4.1, FormatJS intl-messageformat 13.1, TC39 Intl.MessageFormat issue #49, adoption data), why a complete four-runtime implementation matters, how to verify the score with the JSON report, and the translation tables from ICU MessageFormat (MF1) and Fluent (FTL) to MF2.',
    issue: 'rhoella#463',
  },
  {
    slug: 'icu-mf1-migration',
    file: 'icu-mf1-migration.md',
    title: 'Migrating ICU MessageFormat 1 → MessageFormat 2 / Fluent',
    words: '2,613',
    covers: 'Rhoella::Migrate.icu_mf1 and the rhoella migrate icu-mf1 CLI: the ICU MessageFormat 1 grammar supported (argument types number/date/time/plural/selectordinal/select/spellout/ordinal, styles and ::skeletons, offset:N, =N exact arms, # rebinding, ICU apostrophe quoting), the MF2 mapping (.input/.local/.match, offset → :offset subtract, selectordinal → select=ordinal, multi-selector matches) and the FTL mapping, the loss categories (severity, category, message), the 59-case corpus cross-checked against FormatJS intl-messageformat, and the limits.',
    issue: 'rhoella#465',
  },
  {
    slug: 'twitter-cldr-migration',
    file: 'twitter-cldr-migration.md',
    title: 'Migrating from twitter_cldr',
    words: '1,648',
    covers: 'the migration guide from twitter_cldr 6.x to rhoella + rhoella-cldr: install and data wiring, the number-boundary ruling, the verified API correspondence table (plurals, lists, dates, times, relative times, time zones, units, currencies, collation, transliteration, segmentation, names), before/after examples with outputs, what rhoella does not provide, the checklist, and the verify_cldr.rb --twitter (6.14) sweep.',
    issue: null,
  },
  {
    slug: 'xliff',
    file: 'xliff.md',
    title: 'XLIFF 2.2 round-trip',
    words: '2,209',
    covers: 'Rhoella::Xliff.export / .import and the rhoella xliff CLI: XLIFF 2.2 Core + the Plural, Gender, and Select module pgs:1.0 (OASIS CS01), the document shape (units per message value/attribute/term, notes from # comments, placeables, rh:format), the Fluent/MF2 select → pgs:switch/pgs:case mapping with exact-or-opaque losses, the strict pure-Ruby XML reader, the 26-case corpus, the vendored-corpus round-trip sweep, and the supported subset and limits.',
    issue: 'rhoella#464',
  },
  {
    slug: 'number-format',
    file: 'number-format.md',
    title: 'Numbers, plurals, RBNF',
    words: '4,382',
    covers: 'the number-boundary ruling, number_symbols and the derived number_format (grouping sizes, the percent/currency patterns), the NUMBER/SPELLOUT/ORDINAL/LIST builtins, the extended NUMBER option subset (signDisplay, significant digits, style percent/currency/unit with currencyDisplay/unitDisplay, notation scientific/engineering/compact with compactDisplay, numberingSystem, useGrouping — rhoella/rhoella#441), the TR35 plural-rule operands and grammar, the plural-ranges table (plural_range with the TR35 end-category default and the 4,932-case oracle), the numbering-systems registry (numbering_system / numbering_systems / default_numbering_system / other_numbering_systems; 78 numeric, 19 algorithmic; 312-case oracle), the RBNF evaluator subset with ruleset discovery, and the RBNF fraction subset (x.x / 0.x, fraction rule sets, decimal patterns).',
    issue: 'rhoella#35',
  },
  {
    slug: 'collation',
    file: 'collation.md',
    title: 'UCA 16 collation and tailorings',
    words: '3,256',
    covers: 'the root DUCET table and the 65 tailoring payloads (weights, prefixes, reorder maps, backwards secondary, case-first, shifted, suppressions), the UTS#10 element pipeline (NFD, cluster sort, S2.1.2/D33/D34 discontiguous contractions), the two sort-key wire encodings, the 206,311-pair UCA gate plus the ICU per-locale oracle, and the runtime collation options (strength levels, case level, case-first, numeric digit ordering, ignore punctuation) with the v2 sort-key encoding and the collation-based string search (the ICU-gated 12-option-set oracle).',
    issue: 'rhoella#27',
  },
  {
    slug: 'segmentation',
    file: 'segmentation.md',
    title: 'Unicode text segmentation',
    words: '2,747',
    covers: 'UAX #29 extended grapheme clusters, word boundaries and sentence boundaries and UAX #14 line-break opportunities over the sealed CLDR 49.1 segmentation rule chains (with the Unicode 18.0.0 rule overrides — GB9c and LB12a, rhoella-cldr 0.2.54/0.2.56) and the UCD 18.0.0 property tables, the rule interpreter (numeric id order, ignore/remap rules, textual variable inheritance, locale overrides for el, en-US-POSIX, ja, zh, zh-Hant), the five surfaces (grapheme_boundaries, word_boundaries, sentence_boundaries, line_break_opportunities, segment) and the code point offset convention, the 281-case oracle, the Node Intl.Segmenter + UCD break-test differential gates with their documented rulings (grapheme 853/853, 0 ruled), and the supported UnicodeSet subset vs the UTS #61 draft.',
    issue: 'rhoella#442',
  },
  {
    slug: 'transforms',
    file: 'transforms.md',
    title: 'CLDR transforms (transliteration)',
    words: '1,711',
    covers: 'the CLDR 49 transforms.json artifact (380 transforms: verbatim tRule text, direction, visibility, variant, draft, the alias index) and the UnicodeSet/property resolver (including UnicodeSet string elements), the rule interpreter (filters, variables, > / < / <> / | rules, anchors, quantifiers, \\xHH escapes, quoted backslashes, Any-Title), the surfaces (transforms, transform_lookup, transliterate), the 285-of-380 supported scope and the deferred chains, the 137-case oracle (20 lookups, 285-id supported list), the ICU uconv differential gate (105 agree / 3 ruled) and the CLDR ICU testData cross-check; UCD 18.0.0 normalization (NFC/NFD/NFKC/NFKD over the baked tables on every Ractor, the 1,259-case normalization oracle).',
    issue: 'rhoella#445',
  },
  {
    slug: 'case-mapping',
    file: 'case-mapping.md',
    title: 'Locale-aware case mapping',
    words: '1,056',
    covers: 'Unicode 18.0.0 full case mapping over the sealed rhoella-cldr casing.json and unicode-properties.json (rhoella-cldr 0.2.58): the simple mappings from UnicodeData, the 120 SpecialCasing entries with the conditional rules (Final_Sigma, After_Soft_Dotted, More_Above, Before_Dot, After_I) and the tr/az/lt language entries, the titlecase algorithm over the engine’s UAX #29 word boundaries, and full case folding (C+F, Turkic entries); the case_map(text, type, locale:) surface, the upper/lower/title/fold kinds and the unknown-type error, the 8,737-case oracle and the Node Intl differential gate (31,680 comparisons, 229 ruled).',
    issue: 'rhoella#496',
  },
  {
    slug: 'unit-conversion',
    file: 'unit-conversion.md',
    title: 'Unit conversion',
    words: '1,210',
    covers: 'the CLDR 49 unit-conversion.json artifact (prefixes, constants, quantities, 157 convertUnit factors with offsets, aliases, the Beaufort special case), exact conversion arithmetic and round-trips, the mixed-unit chains, applying the territory unit preferences (convert_unit_to_preferred), the surfaces (convert_unit, convert_unit_to_parts, convert_unit_to_preferred, unit_quantity), and the 600-case oracle and conversion-identity gate.',
    issue: 'rhoella#445',
  },
  {
    slug: 'ecma402-alignment',
    file: 'ecma402-alignment.md',
    title: 'ECMA-402 alignment',
    words: '1,278',
    covers: 'how rhoella’s CLDR data surfaces line up with ECMA-402 (Intl): the number-boundary view, the Intl.DurationFormat mapping (unit_pattern long/short/narrow, unit_sequence, duration_pattern hm/hms/ms, plural selection, numbering systems) with worked traces, the other ECMA-402 surfaces rhoella backs with data, the divergences (host algorithm, localeMatcher), and the TC39 ECMA-402 proposals watched (retrieved 2027-01-01).',
    issue: 'rhoella#469',
  },
  {
    slug: 'units-and-currencies',
    file: 'units-and-currencies.md',
    title: 'Units and currencies',
    words: '4,036',
    covers: 'the units artifact schema (three forms, the four compounds, the duration patterns and coordinate units), the dual-mode count resolver, the six unit/currency lookup functions plus the composed-unit vocabulary (unit_sequence, duration_pattern, coordinate_unit_name/pattern), the per-currency fraction metadata (currency_fraction — digits, rounding, cash digits/rounding; the 82-case oracle), the territory unit preferences (unit_preference / unit_preferences — the ranked unit lists with geq thresholds, the TR35 usage truncation toward default, 15 categories and 41 category-usage pairs; the 3,972-case oracle), the territory measurement system and paper size (measurement_data), CLDR’s narrow → standard → ISO-4217 symbol fallback chain, and the {0}/{1} host-substitution boundary.',
    issue: 'rhoella#72',
  },
  {
    slug: 'dates',
    file: 'dates.md',
    title: 'Calendars, date patterns, relative dates',
    words: '7,237',
    covers: 'the calendar symbol tables of the seventeen baked CLDR calendars (gregorian plus the sixteen non-gregorian calendars: months, days, dayPeriods, quarters, plain-key eras; the per-calendar quirks — empty chinese/dangi era maps, the hebrew 7-yeartype-leap key, the numeric japanese era keys), calendar_symbols(locale, calendar: :gregorian) with the loud unknown-calendar law and the 1,836-case calendar oracle, the twelve standard patterns and the availableFormats skeletons, the nine kept relative-date fields with locale-extensive offsets, the canonical integer-offset guard across i32 bindings, the weekday single-message law, the date interval formats (the greatest-difference maps with fallback composition), and the time zone names vocabulary (time_zone_name, time_zone_exemplar_city, metazone_name, time_zone_formats, time_zone_metazone — the format templates, metazone names, zone tables and the derived zone → metazone map, the 8,197-case oracle), and the week data vocabulary (week-data.json — the resolved weekData record per locale: region, first_day, min_days, weekend_start, weekend_end, week_of_preference; the 105-case oracle), and the supplemental calendar vocabulary (calendar-preferences.json — the territory’s ordered calendar list per locale; time-data.json — the hour-cycle preferred/allowed record; the 210-case oracle), and the day-period rules (day-period-rules.json — the format/selection from/before/at rule tables per locale; day_period / day_period_rules; the 1,523-case oracle), the Windows time zone mapping (windows-zones.json — windows_zone / windows_zones / windows_zone_name; the 1,102-case oracle), and the Fluent DATETIME builtin (ISO-8601 input, dateStyle/timeStyle, component skeletons, hour cycles, timeZoneName, day periods — rhoella/rhoella#441, the 133-case oracle).',
    issue: 'rhoella#75',
  },
  {
    slug: 'locale-surfaces',
    file: 'locale-surfaces.md',
    title: 'Display names, lists, delimiters',
    words: '2,393',
    covers: 'the display-name kinds — language/script/territory plus the setting vocabulary (keys, compound key@value types, code_pattern templates) — the 688-case + 306-case oracles, the recursive list-pair composition across the standard/short/narrow width variants with the ", " miss fallback, the CLDR delimiters family, and the boundary between delimiters and the authored punctuation profiles.',
    issue: 'rhoella#39',
  },
  {
    slug: 'supplementary-register',
    file: 'supplementary-register.md',
    title: 'CLDR supplementary register',
    words: '612',
    covers: 'the seven lookups over the six CLDR 49.1 supplemental artifacts (rhoella-cldr 0.2.58): script_metadata (184 scripts: rtl, has_case, shaping_req, id_usage, sample_char, rank, …), territory_info (258 territories, 1,630 language records), primary_zone (11 territories), calendar_data (18 calendars, 29 eras), code_mappings (492 codes: alpha3, fips10, numeric), language_group and language_groups (116 groups, 6,278 codes plus the by_language index); plain case-sensitive code lookups with no ladder and nil for unknown codes; the 1,496-case oracle.',
    issue: 'rhoella#498',
  },
  {
    slug: 'punctuation-profile',
    file: 'punctuation-profile.md',
    title: 'Punctuation profiles',
    words: '3,696',
    covers: 'the 20-construct grammar (terminator placement by scope, nesting ladders vs reuse, boundary-class spacing with the aki ruling), the provenance tiers, the ISO 24229 written-language identity, the full role vocabulary (pause, range, dash, ellipsis, boundary spacing) with explicit null where a tradition lacks a construct, and the pack-delegation mapping table.',
    issue: 'rhoella#90',
  },
  {
    slug: 'assurance',
    file: 'assurance.md',
    title: 'Assurance — trust signals and supply chain',
    words: '2,133',
    covers: 'how to verify the fleet: SLSA build provenance per repository (gh attestation verify for gems, the npm tarball, wheels, the .crate, release archives and VSIX), OpenSSF Scorecard and SECURITY.md, the CI assurance gates (Miri, ASan/TSan fuzz smoke, cargo-mutants, cargo deny, CycloneDX SBOM, fuzzing targets, vectors and oracle diffs, the Ractor sweep, the MF2 conformance check, the sealed-package verify/schema/delta/payload gates, the release audit), the sealed CLDR checksum model, the conformance and differential evidence, and the honestly recorded not-in-place list.',
    issue: 'rhoella#466',
  },
]

export const SPECS_BY_SLUG: Record<string, SpecMeta> = Object.fromEntries(
  SPECS.map((spec) => [spec.slug, spec]),
)

export const DOCS_BASE = 'https://github.com/rhoella/rhoella/blob/main/docs'
