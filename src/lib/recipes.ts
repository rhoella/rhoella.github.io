/*
 * The cookbook: short answers to common localization tasks, each a
 * real engine call whose output is computed at build time by the same
 * `rhoella/browser` the playground runs (with the sealed CLDR demo
 * subset attached). Nothing on the recipes page is transcribed by hand.
 */
import {
  Bundle,
  canonicalLocale,
  caseMap,
  convertUnit,
  convertUnitToPreferred,
  currencyName,
  currencyPattern,
  currencySymbol,
  dateIntervalPattern,
  datePattern,
  dateSkeleton,
  diffCatalog,
  displayName,
  graphemeBoundaries,
  languageGroups,
  languageMatchDistance,
  lineBreakOpportunities,
  list,
  maximizeLocale,
  mf2Format,
  minimizeLocale,
  numberFormat,
  ordinal,
  pluralCategory,
  pluralRange,
  primaryZone,
  pseudoLocalize,
  punctuation,
  qaCatalog,
  relativeDate,
  relativeTimePattern,
  scriptMetadata,
  segment,
  sentenceBoundaries,
  spellout,
  territoryInfo,
  transforms,
  transliterate,
  unitName,
  unitPattern,
  unitQuantity,
  unitSequence,
  weekData,
  wordBoundaries,
} from './rhoella-engine'

export type PlaygroundTarget = 'locale' | 'mf2' | 'ftl' | 'wasm'

export interface Recipe {
  id: string
  title: string
  description: string
  code: string
  run: () => string
  playground: PlaygroundTarget
}

export interface RecipeGroup {
  id: string
  title: string
  blurb: string
  recipes: Recipe[]
}

const lines = (...values: unknown[]) =>
  values.map((v) => (v === null || v === undefined ? 'null' : String(v))).join('\n')

export const RECIPE_GROUPS: RecipeGroup[] = [
  {
    id: 'plurals-lists',
    title: 'Plurals and lists',
    blurb: 'The CLDR plural vocabulary — categories, ranges, list joins, spellout and ordinals.',
    recipes: [
      {
        id: 'plural-category',
        title: 'The plural category of a number',
        description:
          'Cardinal rules by default; pass "ordinal" for the ordinal rules. A locale the package lacks falls through the subtag ladder.',
        code: `pluralCategory(1, "en-US")
pluralCategory(1, "ja")
pluralCategory(3, "en-US", "ordinal")`,
        run: () =>
          lines(
            pluralCategory(1, 'en-US'),
            pluralCategory(1, 'ja'),
            pluralCategory(3, 'en-US', 'ordinal'),
          ),
        playground: 'locale',
      },
      {
        id: 'plural-range',
        title: 'The plural category of a range',
        description:
          'The TR35 range-phrasing rule: the category a range start…end takes — "1–2 days" in Russian is [few].',
        code: `pluralRange(1, 2, "en-US")
pluralRange(1, 2, "ru")`,
        run: () => lines(pluralRange(1, 2, 'en-US'), pluralRange(1, 2, 'ru')),
        playground: 'locale',
      },
      {
        id: 'list-join',
        title: 'Join a list the locale’s way',
        description:
          'The locale’s list pattern — conjunction ("and", "or", "unit") and style ("standard", "short", "narrow"). The host localizes the items; rhoella joins them.',
        code: `list(["ISO", "IEC", "ITU"], { locale: "en-US" })
list(["ISO", "IEC", "ITU"], { locale: "en-US", style: "short" })
list(["ISO", "IEC", "ITU"], { locale: "en-US", conj: "or" })`,
        run: () =>
          lines(
            list(['ISO', 'IEC', 'ITU'], { locale: 'en-US' }),
            list(['ISO', 'IEC', 'ITU'], { locale: 'en-US', style: 'short' }),
            list(['ISO', 'IEC', 'ITU'], { locale: 'en-US', conj: 'or' }),
          ),
        playground: 'locale',
      },
      {
        id: 'spellout',
        title: 'Spell a number out',
        description: 'RBNF spellout over the sealed CLDR package, in the locale’s citation cardinal ruleset.',
        code: `spellout(42, { locale: "en-US" })
spellout(42, { locale: "ja" })`,
        run: () => lines(spellout(42, { locale: 'en-US' }), spellout(42, { locale: 'ja' })),
        playground: 'locale',
      },
      {
        id: 'ordinal',
        title: 'An ordinal',
        description: 'The ordinal surface over the locale’s citation ordinal ruleset.',
        code: `ordinal(3, { locale: "en-US" })`,
        run: () => ordinal(3, { locale: 'en-US' }),
        playground: 'locale',
      },
    ],
  },
  {
    id: 'numbers-dates',
    title: 'Numbers, dates and calendars',
    blurb: 'The number config, date patterns and skeletons, intervals, relative dates and week data.',
    recipes: [
      {
        id: 'number-config',
        title: 'The number config for a locale',
        description:
          'rhoella owns the config — symbols, patterns and grouping sizes; the number itself renders in plurimath. Here the de decimal, percent and currency patterns.',
        code: `JSON.stringify(numberFormat("de").patterns)`,
        run: () => JSON.stringify(numberFormat('de')?.patterns ?? null),
        playground: 'locale',
      },
      {
        id: 'date-pattern',
        title: 'A date pattern and a skeleton',
        description:
          'The twelve standard CLDR patterns (date/time/datetime × full/long/medium/short) and the availableFormats skeletons. The pattern is the host’s to apply.',
        code: `datePattern("en-US", "date", "long")
dateSkeleton("en-US", "yMMMd")
datePattern("de", "date", "long")`,
        run: () =>
          lines(
            datePattern('en-US', 'date', 'long'),
            dateSkeleton('en-US', 'yMMMd'),
            datePattern('de', 'date', 'long'),
          ),
        playground: 'locale',
      },
      {
        id: 'date-interval',
        title: 'A date interval pattern',
        description:
          'The skeleton’s pattern for the greatest difference — its {0} and {1} stay the host’s to fill. A component the skeleton lacks falls back to the locale’s intervalFormatFallback.',
        code: `dateIntervalPattern("en-US", "yMMMd", "day")`,
        run: () => dateIntervalPattern('en-US', 'yMMMd', 'day') ?? '',
        playground: 'locale',
      },
      {
        id: 'relative-date',
        title: 'Relative dates',
        description:
          'The named offsets (-1, 0, 1) render directly; any other count uses the relative-time pattern with its {0} placeholder.',
        code: `relativeDate("day", -1, "en-US")
relativeDate("day", 1, "en-US")
relativeTimePattern("day", 3, "en-US", "past")`,
        run: () =>
          lines(
            relativeDate('day', -1, 'en-US'),
            relativeDate('day', 1, 'en-US'),
            relativeTimePattern('day', 3, 'en-US', 'past'),
          ),
        playground: 'locale',
      },
      {
        id: 'week-data',
        title: 'Week data',
        description: 'The resolved week record: the region, the first day, minimum days, the weekend and week-of preference.',
        code: `weekData("en-GB").first_day
weekData("en-US").first_day`,
        run: () => lines(weekData('en-GB')?.['first_day'], weekData('en-US')?.['first_day']),
        playground: 'locale',
      },
    ],
  },
  {
    id: 'units-currencies',
    title: 'Units and currencies',
    blurb: 'Display names, per-count patterns, mixed-unit sequences and the currency vocabulary.',
    recipes: [
      {
        id: 'unit-name',
        title: 'A unit name and its pattern',
        description:
          'The CLDR unit identifiers are category-prefixed (length-meter). Patterns carry {0} — the host fills it with its rendered number.',
        code: `unitName("length-meter", "en-US")
unitName("length-meter", "en-US", "short")
unitPattern("length-meter", 1, "en-US")
unitPattern("length-meter", 2, "en-US")`,
        run: () =>
          lines(
            unitName('length-meter', 'en-US'),
            unitName('length-meter', 'en-US', 'short'),
            unitPattern('length-meter', 1, 'en-US'),
            unitPattern('length-meter', 2, 'en-US'),
          ),
        playground: 'locale',
      },
      {
        id: 'unit-sequence',
        title: 'A mixed-unit sequence',
        description: 'Join already-localized quantities with the locale’s unit list pattern at the form’s width.',
        code: `unitSequence(["1 h", "2 min", "3 s"], "de")`,
        run: () => unitSequence(['1 h', '2 min', '3 s'], 'de'),
        playground: 'locale',
      },
      {
        id: 'currency',
        title: 'A currency name, symbol and pattern',
        description:
          'The name, the symbol (CLDR’s narrow → standard → ISO-4217 fallback chain) and the pluralized amount pattern with its {0} placeholder.',
        code: `currencyName("USD", "en-US")
currencySymbol("JPY", "en-US")
currencyPattern("USD", 2, "en-US")`,
        run: () =>
          lines(
            currencyName('USD', 'en-US'),
            currencySymbol('JPY', 'en-US'),
            currencyPattern('USD', 2, 'en-US'),
          ),
        playground: 'locale',
      },
    ],
  },
  {
    id: 'locales-text',
    title: 'Locales, names and text',
    blurb: 'Display names, alias canonicalization, likely subtags, language matching and punctuation profiles.',
    recipes: [
      {
        id: 'display-name',
        title: 'Display names',
        description: 'Localized language, script and territory names — and a setting-key pattern for the code types.',
        code: `displayName("fr", "en-US")
displayName("fr", "de")
displayName("JP", "en-US", "territory")`,
        run: () =>
          lines(
            displayName('fr', 'en-US'),
            displayName('fr', 'de'),
            displayName('JP', 'en-US', 'territory'),
          ),
        playground: 'locale',
      },
      {
        id: 'canonical-locale',
        title: 'Canonicalize a locale',
        description: 'The CLDR alias rules: legacy or non-canonical tags become their canonical form.',
        code: `canonicalLocale("iw")
canonicalLocale("en-BU")`,
        run: () => lines(canonicalLocale('iw'), canonicalLocale('en-BU')),
        playground: 'locale',
      },
      {
        id: 'likely-subtags',
        title: 'Maximize and minimize a locale',
        description: 'Add the most likely script and region, or remove the redundant ones.',
        code: `maximizeLocale("zh-TW")
minimizeLocale("zh-Hant-TW")`,
        run: () => lines(maximizeLocale('zh-TW'), minimizeLocale('zh-Hant-TW')),
        playground: 'locale',
      },
      {
        id: 'language-match',
        title: 'Language-matching distance',
        description: 'The TR35 written-language distance between a desired and a supported tag.',
        code: `languageMatchDistance("en-AU", "en-GB")`,
        run: () => String(languageMatchDistance('en-AU', 'en-GB')),
        playground: 'locale',
      },
      {
        id: 'punctuation',
        title: 'A punctuation profile',
        description:
          'Authored profiles ship inside the engine (no data package needed): the construct grammar, terminator placement and the profile’s label.',
        code: `punctuation("jpn-Jpan").label`,
        run: () => String(punctuation('jpn-Jpan')?.['label'] ?? ''),
        playground: 'locale',
      },
    ],
  },
  {
    id: 'fluent-mf2',
    title: 'Fluent and MessageFormat 2',
    blurb: 'The two message formats: plural-category selects and builtins in FTL, and the MF2 v1 core.',
    recipes: [
      {
        id: 'fluent-plural-select',
        title: 'A Fluent plural select',
        description:
          'A numeric selector with no exact arm asks the locale’s CLDR plural category — the one Fluent path that reads the sealed data package.',
        code: `const bundle = new Bundle().addResource(\`items = { $n ->
    [one] One item.
   *[other] { $n } items.
}\`)
bundle.format("items", { n: 1 })
bundle.format("items", { n: 3 })`,
        run: () => {
          const bundle = new Bundle().addResource(`items = { $n ->
    [one] One item.
   *[other] { $n } items.
}`)
          return lines(bundle.format('items', { n: 1 }), bundle.format('items', { n: 3 }))
        },
        playground: 'ftl',
      },
      {
        id: 'fluent-builtins',
        title: 'The Fluent builtins',
        description: 'LIST joins through CLDR list patterns, NUMBER through the locale’s number symbols, SPELLOUT through RBNF.',
        code: `const bundle = new Bundle().addResource(\`joined = { LIST($items) }
n = { NUMBER($n) }\`)
bundle.format("joined", { items: ["ISO", "IEC", "ITU"] })
bundle.format("n", { n: 1234.5 })`,
        run: () => {
          const bundle = new Bundle().addResource(`joined = { LIST($items) }
n = { NUMBER($n) }`)
          return lines(
            bundle.format('joined', { items: ['ISO', 'IEC', 'ITU'] }),
            bundle.format('n', { n: 1234.5 }),
          )
        },
        playground: 'ftl',
      },
      {
        id: 'mf2-number',
        title: 'MF2 :number',
        description: 'The MessageFormat 2 :number function renders through the sealed CLDR number symbols and patterns.',
        code: `mf2Format("{1234.5 :number}", {}, "de")
mf2Format("{1234.5 :number minimumFractionDigits=2}", {}, "en-US")`,
        run: () =>
          lines(
            mf2Format('{1234.5 :number}', {}, 'de'),
            mf2Format('{1234.5 :number minimumFractionDigits=2}', {}, 'en-US'),
          ),
        playground: 'mf2',
      },
      {
        id: 'mf2-spellout',
        title: 'MF2 :spellout',
        description: 'The mapped :spellout and :ordinal functions reuse the engine’s RBNF surfaces.',
        code: `mf2Format("{42 :spellout}", {}, "en-US")
mf2Format("{3 :ordinal}", {}, "en-US")`,
        run: () =>
          lines(mf2Format('{42 :spellout}', {}, 'en-US'), mf2Format('{3 :ordinal}', {}, 'en-US')),
        playground: 'mf2',
      },
    ],
  },
  {
    id: 'text-tools',
    title: 'Segmentation, transliteration and units',
    blurb: 'The text tools: UAX #29 / UAX #14 boundaries, the CLDR transform rule engine over the 380-transform catalogue, and exact CLDR unit conversion.',
    recipes: [
      {
        id: 'grapheme-boundaries',
        title: 'Grapheme clusters',
        description:
          'UAX #29 extended grapheme clusters — an emoji ZWJ sequence or an Indic conjunct is one user-perceived character. Offsets are Unicode code-point offsets.',
        code: `graphemeBoundaries("a👍🏽b")
graphemeBoundaries("क्षत्रिय")
segment("a👍🏽b", "grapheme")`,
        run: () =>
          lines(
            JSON.stringify(graphemeBoundaries('a👍🏽b')),
            JSON.stringify(graphemeBoundaries('क्षत्रिय')),
            JSON.stringify(segment('a👍🏽b', 'grapheme')),
          ),
        playground: 'wasm',
      },
      {
        id: 'word-line-breaks',
        title: 'Words, sentences and line breaks',
        description:
          'Word and sentence boundaries (UAX #29) and line-break opportunities (UAX #14) — the Japanese locale rules give one opportunity per character with the small-kana prohibitions.',
        code: `segment("Hello, world! It's 3.14.", "word")
sentenceBoundaries("Hello world. Bye!")
lineBreakOpportunities("日本語のテキスト", "ja")
wordBoundaries("Hello, world!")`,
        run: () =>
          lines(
            JSON.stringify(segment("Hello, world! It's 3.14.", 'word')),
            JSON.stringify(sentenceBoundaries('Hello world. Bye!')),
            JSON.stringify(lineBreakOpportunities('日本語のテキスト', 'ja')),
            JSON.stringify(wordBoundaries('Hello, world!')),
          ),
        playground: 'wasm',
      },
      {
        id: 'transliteration',
        title: 'Transliteration',
        description:
          'The CLDR transform rule engine: Cyrillic-Latin, Hiragana-Latin and the Any-Title predefined operation, over the baked catalogue (380 transforms, 285 supported).',
        code: `transliterate("Привет мир", "Cyrillic-Latin")
transliterate("ひらがな", "Hiragana-Latin")
transliterate("hello world", "Any-Title")
transforms().filter((t) => t.supported).length`,
        run: () =>
          lines(
            transliterate('Привет мир', 'Cyrillic-Latin'),
            transliterate('ひらがな', 'Hiragana-Latin'),
            transliterate('hello world', 'Any-Title'),
            transforms().filter((t) => t.supported).length,
          ),
        playground: 'wasm',
      },
      {
        id: 'unit-conversion',
        title: 'Unit conversion',
        description:
          'Exact rational decimal conversion between CLDR unit ids, the locale’s preferred unit, and the unit’s quantity (“speed” for mile-per-hour).',
        code: `convertUnit("1", "kilometer", "meter")
convertUnit("100", "celsius", "fahrenheit")
convertUnitToPreferred("5", "kilometer", { locale: "en-US" })
unitQuantity("mile-per-hour")`,
        run: () =>
          lines(
            convertUnit('1', 'kilometer', 'meter'),
            convertUnit('100', 'celsius', 'fahrenheit'),
            JSON.stringify(convertUnitToPreferred('5', 'kilometer', { locale: 'en-US' })),
            unitQuantity('mile-per-hour'),
          ),
        playground: 'wasm',
      },
    ],
  },
  {
    id: 'case-qa',
    title: 'Case mapping, catalog QA and the register',
    blurb: 'Unicode 18.0.0 full case mapping with the locale rules, pseudo-localization, the catalog QA and diff surfaces over the engine’s own parser, and the CLDR supplementary register.',
    recipes: [
      {
        id: 'case-map',
        title: 'Locale-aware case mapping',
        description:
          'Unicode 18.0.0 full case mapping over the sealed tables: the dotted İ title in Turkish, the final sigma in Greek, the ß expansion in German.',
        code: `caseMap("istanbul", "tr", "title")
caseMap("İZMİR", "tr", "lower")
caseMap("straße", "de", "upper")
caseMap("ὈΔΥΣΣΕΎΣ", "el", "lower")`,
        run: () =>
          lines(
            caseMap('istanbul', 'tr', 'title'),
            caseMap('İZMİR', 'tr', 'lower'),
            caseMap('straße', 'de', 'upper'),
            caseMap('ὈΔΥΣΣΕΎΣ', 'el', 'lower'),
          ),
        playground: 'locale',
      },
      {
        id: 'pseudo-localize',
        title: 'Pseudo-localization',
        description:
          'The pseudo-localization map: ASCII letters become accented variants (the fixed 52-letter table) and everything else stays — for testing layouts before translations exist.',
        code: `pseudoLocalize("Hello, world!")`,
        run: () => pseudoLocalize('Hello, world!'),
        playground: 'locale',
      },
      {
        id: 'catalog-qa',
        title: 'Catalog QA against the source',
        description:
          'Compare a translation with its source: missing messages and attributes, variable and term drift, untranslated values, and the plural arms the target locale needs — Polish requires [few] and [many] beside [one] and [other].',
        code: `qaCatalog(
  "items = { NUMBER($count) ->\\n    [one] One item\\n   *[other] { $count } items\\n}\\n",
  "items = { NUMBER($count) ->\\n    [one] Jeden element\\n   *[other] { $count } elementów\\n}\\n",
  "en",
  "pl",
)`,
        run: () =>
          lines(
            ...qaCatalog(
              'items = { NUMBER($count) ->\n    [one] One item\n   *[other] { $count } items\n}\n',
              'items = { NUMBER($count) ->\n    [one] Jeden element\n   *[other] { $count } elementów\n}\n',
              'en',
              'pl',
            ).map((f) => `${f.code}: ${f.entry} (${f.detail})`),
          ),
        playground: 'locale',
      },
      {
        id: 'catalog-diff',
        title: 'Catalog diff between versions',
        description:
          'What changed between two catalog versions: added and removed entries, changed values and attributes, and variable, term and plural-arm changes — the signal for a re-translation queue.',
        code: `diffCatalog(
  "hello = One\\nbye = Bye\\n",
  "hello = One\\nbye = Au revoir\\nlater = Later\\n",
)`,
        run: () =>
          lines(
            ...diffCatalog('hello = One\nbye = Bye\n', 'hello = One\nbye = Au revoir\nlater = Later\n').map(
              (c) => `${c.code}: ${c.entry}`,
            ),
          ),
        playground: 'locale',
      },
      {
        id: 'script-register',
        title: 'Script metadata and the supplementary register',
        description:
          'The CLDR 49.1 supplemental register: a script’s direction and casing, a territory’s primary zone and population, a language’s group — plain lookups over the sealed artifacts.',
        code: `scriptMetadata("Arab").rtl
scriptMetadata("Latn").has_case
primaryZone("DE")
territoryInfo("DE").population
languageGroups("en")`,
        run: () =>
          lines(
            scriptMetadata('Arab')?.rtl,
            scriptMetadata('Latn')?.has_case,
            primaryZone('DE'),
            territoryInfo('DE')?.population,
            JSON.stringify(languageGroups('en')),
          ),
        playground: 'locale',
      },
    ],
  },
]
