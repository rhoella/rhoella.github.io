<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  canonicalLocale,
  currencySymbol,
  datePattern,
  displayName,
  list,
  numberFormat,
  ordinal,
  pluralCategory,
  pluralRange,
  relativeDate,
  spellout,
  unitName,
  unitPattern,
  weekData,
} from '../lib/rhoella-engine'
import { cldrDemoAttached, loadDemoCldr } from '../lib/cldr-demo'

/*
 * The Locale API bench: the CLDR surfaces of the pure engine, driven by
 * a demo subset of the sealed rhoella-cldr package (fetched from
 * /cldr/ on first use and attached with useCldrData — every read is
 * checksum-verified against the manifest seal).
 */

const LOCALES = ['en-US', 'de', 'fr', 'ja']

interface DemoFunction {
  id: string
  signature: string
  hint: string
  argDefault: string
  run: (arg: string, locale: string) => string
}

const FUNCTIONS: DemoFunction[] = [
  {
    id: 'plural_category',
    signature: 'pluralCategory(number, locale)',
    hint: 'a number — 1, 1.5, 21 …',
    argDefault: '1',
    run: (arg, locale) => pluralCategory(arg.trim(), locale),
  },
  {
    id: 'plural_range',
    signature: 'pluralRange(start, end, locale)',
    hint: 'start, end — e.g. 1, 2',
    argDefault: '1, 2',
    run: (arg, locale) => {
      const [start, end] = arg.split(',').map((s) => s.trim())
      return pluralRange(start ?? '1', end ?? '2', locale)
    },
  },
  {
    id: 'list',
    signature: 'list(items, { locale })',
    hint: 'comma-separated items',
    argDefault: 'ISO, IEC, ITU',
    run: (arg, locale) =>
      list(arg.split(',').map((s) => s.trim()).filter(Boolean), { locale }),
  },
  {
    id: 'number_format',
    signature: 'numberFormat(locale)',
    hint: 'no argument — the whole CLDR number config record',
    argDefault: '',
    run: (_arg, locale) => JSON.stringify(numberFormat(locale), null, 2),
  },
  {
    id: 'spellout',
    signature: 'spellout(number, { locale })',
    hint: 'an integer — e.g. 42',
    argDefault: '42',
    run: (arg, locale) => spellout(Number(arg), { locale }),
  },
  {
    id: 'ordinal',
    signature: 'ordinal(number, { locale })',
    hint: 'an integer — e.g. 3',
    argDefault: '3',
    run: (arg, locale) => ordinal(Number(arg), { locale }),
  },
  {
    id: 'date_pattern',
    signature: 'datePattern(locale, kind, format)',
    hint: 'kind:format — e.g. date:long, time:short',
    argDefault: 'date:long',
    run: (arg, locale) => {
      const [kind, format] = arg.split(':').map((s) => s.trim())
      const value = datePattern(locale, kind || 'date', format || 'long')
      return value === null ? 'null (the package does not carry this locale)' : String(value)
    },
  },
  {
    id: 'week_data',
    signature: 'weekData(locale)',
    hint: 'no argument — the resolved week data record',
    argDefault: '',
    run: (_arg, locale) => JSON.stringify(weekData(locale), null, 2),
  },
  {
    id: 'unit_name',
    signature: 'unitName(unit, locale)',
    hint: 'a CLDR unit id — e.g. length-meter',
    argDefault: 'length-meter',
    run: (arg, locale) => unitName(arg.trim(), locale) ?? 'null (the package does not carry this unit)',
  },
  {
    id: 'unit_pattern',
    signature: 'unitPattern(unit, count, locale)',
    hint: 'unit, count — e.g. length-meter, 2',
    argDefault: 'length-meter, 2',
    run: (arg, locale) => {
      const [unit, count] = arg.split(',').map((s) => s.trim())
      return unitPattern(unit ?? 'length-meter', count ?? '1', locale) ?? 'null (the package does not carry this unit)'
    },
  },
  {
    id: 'display_name',
    signature: 'displayName(code, locale)',
    hint: 'a language, script or territory code — e.g. fr',
    argDefault: 'fr',
    run: (arg, locale) => displayName(arg.trim(), locale) ?? 'null (the package does not carry this code)',
  },
  {
    id: 'currency_symbol',
    signature: 'currencySymbol(code, locale)',
    hint: 'an ISO 4217 code — e.g. JPY',
    argDefault: 'JPY',
    run: (arg, locale) => currencySymbol(arg.trim(), locale) ?? 'null (the package does not carry this code)',
  },
  {
    id: 'relative_date',
    signature: 'relativeDate(field, offset, locale)',
    hint: 'field, offset — e.g. day, -1',
    argDefault: 'day, -1',
    run: (arg, locale) => {
      const [field, offset] = arg.split(',').map((s) => s.trim())
      return relativeDate(field ?? 'day', Number(offset ?? '-1'), locale) ?? 'null (only -1, 0, 1 are named offsets)'
    },
  },
  {
    id: 'canonical_locale',
    signature: 'canonicalLocale(locale)',
    hint: 'a locale tag — e.g. iw',
    argDefault: 'iw',
    run: (arg) => canonicalLocale(arg.trim()),
  },
]

const fnId = ref(FUNCTIONS[0]!.id)
const fn = computed(() => FUNCTIONS.find((f) => f.id === fnId.value) ?? FUNCTIONS[0]!)
const arg = ref(FUNCTIONS[0]!.argDefault)
const locale = ref('en-US')
const loading = ref(!cldrDemoAttached())
const attached = ref(cldrDemoAttached())
const loadError = ref<string | null>(null)

onMounted(async () => {
  if (attached.value) { loading.value = false; return }
  try {
    await loadDemoCldr()
    attached.value = true
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
})

watch(fnId, () => {
  arg.value = fn.value.argDefault
})

const result = computed<{ text: string | null; error: string | null }>(() => {
  if (!attached.value) return { text: null, error: null }
  try {
    return { text: fn.value.run(arg.value, locale.value), error: null }
  } catch (e) {
    return { text: null, error: e instanceof Error ? e.message : String(e) }
  }
})
</script>

<template>
  <div>
    <p v-if="loading" class="text-sm text-graphite dark:text-graphite-dark">Loading the CLDR demo data…</p>
    <p v-else-if="loadError" class="text-sm tok-sandbar">The CLDR demo data failed to load: {{ loadError }}</p>

    <div class="grid gap-6 lg:grid-cols-2">
      <div class="space-y-4">
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Function</span>
          <select
            v-model="fnId"
            class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="locale-function"
          >
            <option v-for="f in FUNCTIONS" :key="f.id" :value="f.id">{{ f.id }} — {{ f.signature }}</option>
          </select>
        </label>
        <div class="flex flex-wrap gap-4">
          <label class="block grow min-w-56">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Argument</span>
            <input
              v-model="arg"
              spellcheck="false"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              placeholder="e.g. 1"
              aria-label="The function argument"
              data-testid="locale-arg"
            />
            <span class="mt-1 block text-xs text-graphite dark:text-graphite-dark">{{ fn.hint }}</span>
          </label>
          <label class="block w-36">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Locale</span>
            <select
              v-model="locale"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="locale-pick"
            >
              <option v-for="l in LOCALES" :key="l" :value="l">{{ l }}</option>
            </select>
          </label>
        </div>
        <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
          The bench attaches a subset of the sealed <code>rhoella-cldr</code> package —
          plural rules and ranges, list patterns, number symbols, week data, RBNF and
          date formats for en-US, de, fr and ja — through the engine’s
          <code>useCldrData</code> reader; every read is checksum-verified against the
          manifest seal. Once attached, the <em>MessageFormat 2</em> tab’s
          <code>:number</code> preset formats through the same data.
        </p>
      </div>

      <div>
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Result</span>
        <div
          class="ftl mt-2 p-4 min-h-20 whitespace-pre-wrap break-words text-sm"
          aria-live="polite"
          data-testid="locale-output"
        >
          <span v-if="result.error" class="tok-sandbar">{{ result.error }}</span>
          <span v-else-if="result.text !== null">{{ result.text }}</span>
          <span v-else class="tok-graphite">—</span>
        </div>
      </div>
    </div>
  </div>
</template>
