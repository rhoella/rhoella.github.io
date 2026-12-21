/*
 * The cookbook: short answers to common localization tasks, each a
 * real engine call whose output is computed at build time by the same
 * `rhoella/browser` the playground runs (with the sealed CLDR demo
 * subset attached). Nothing on the recipes page is transcribed by hand.
 */
import {
  Bundle,
  canonicalLocale,
  currencyName,
  currencyPattern,
  currencySymbol,
  dateIntervalPattern,
  datePattern,
  dateSkeleton,
  displayName,
  languageMatchDistance,
  list,
  maximizeLocale,
  mf2Format,
  minimizeLocale,
  numberFormat,
  ordinal,
  pluralCategory,
  pluralRange,
  punctuation,
  relativeDate,
  relativeTimePattern,
  spellout,
  unitName,
  unitPattern,
  unitSequence,
  weekData,
} from './rhoella-engine'

export type PlaygroundTarget = 'locale' | 'mf2' | 'ftl'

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
        description: 'The MessageFormat 2 v1 subset’s mapped :number function is locale-aware through the sealed number symbols.',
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
]
