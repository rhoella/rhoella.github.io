<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Cldr,
  canonicalLocale,
  currencyName,
  currencyPattern,
  currencySymbol,
  dateFieldName,
  dateIntervalPattern,
  datePattern,
  dateSkeleton,
  displayName,
  list,
  numberFormat,
  numberSymbols,
  pluralCategory,
  pluralRange,
  unitCompoundPattern,
  unitName,
  unitPattern,
  unitSequence,
  weekData,
} from '../lib/rhoella-engine'
import type { WasmCldrModule } from '../lib/wasm-cldr-module'

/*
 * The wasm CLDR bench (rhoella/rhoella-ts#109): the CLDR locale exports
 * of rhoella/wasm running in the page over the CLDR demo subset the
 * rhoella/wasm-cldr loader fetched and WebCrypto-verified. Every call is
 * made twice — the wasm core, and the pure-TS reader over the same
 * subset — and the two results must agree (the parity badge).
 */


const props = defineProps<{
  wasm: WasmCldrModule | null
  ready: boolean
  error: string | null
}>()

const LOCALES = ['en-US', 'en', 'de', 'fr', 'ja']

const show = (value: unknown): string => {
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'string') return value
  return JSON.stringify(value, null, 2)
}

interface DemoFunction {
  id: string
  signature: string
  hint: string
  argDefault: string
  wasm: (mod: WasmCldrModule, arg: string, locale: string) => unknown
  pure: (arg: string, locale: string) => unknown
}

const pair = (arg: string): [string, string] => {
  const [first, second] = arg.split(',').map((part) => part.trim())
  return [first ?? '', second ?? '']
}

const items = (arg: string): string[] =>
  arg.split(',').map((part) => part.trim()).filter(Boolean)

const FUNCTIONS: DemoFunction[] = [
  {
    id: 'plural_category',
    signature: 'plural_category(number, locale)',
    hint: 'a number — 1, 1.5, 21 …',
    argDefault: '1',
    wasm: (m, arg, locale) => m.plural_category(arg.trim(), locale),
    pure: (arg, locale) => pluralCategory(arg.trim(), locale),
  },
  {
    id: 'plural_rules',
    signature: 'plural_rules(locale)',
    hint: 'no argument — the locale’s cardinal rule table',
    argDefault: '',
    wasm: (m, _arg, locale) => m.plural_rules(locale),
    pure: (_arg, locale) => Cldr.pluralRules(locale),
  },
  {
    id: 'plural_range',
    signature: 'plural_range(start, end, locale)',
    hint: 'start, end — e.g. 1, 2',
    argDefault: '1, 2',
    wasm: (m, arg, locale) => {
      const [start, end] = pair(arg)
      return m.plural_range(start || '1', end || '2', locale)
    },
    pure: (arg, locale) => {
      const [start, end] = pair(arg)
      return pluralRange(start || '1', end || '2', locale)
    },
  },
  {
    id: 'list',
    signature: 'list(items, locale)',
    hint: 'comma-separated items',
    argDefault: 'ISO, IEC, ITU',
    wasm: (m, arg, locale) => m.list(items(arg), locale),
    pure: (arg, locale) => list(items(arg), { locale }),
  },
  {
    id: 'display_name',
    signature: 'display_name(code, locale)',
    hint: 'a language, script or territory code — e.g. fr',
    argDefault: 'fr',
    wasm: (m, arg, locale) => m.display_name(arg.trim(), locale),
    pure: (arg, locale) => displayName(arg.trim(), locale),
  },
  {
    id: 'number_format',
    signature: 'number_format(locale)',
    hint: 'no argument — the CLDR number config record',
    argDefault: '',
    wasm: (m, _arg, locale) => m.number_format(locale),
    pure: (_arg, locale) => numberFormat(locale),
  },
  {
    id: 'number_symbols',
    signature: 'number_symbols(locale)',
    hint: 'no argument — the number-symbol record',
    argDefault: '',
    wasm: (m, _arg, locale) => m.number_symbols(locale),
    pure: (_arg, locale) => numberSymbols(locale),
  },
  {
    id: 'date_pattern',
    signature: 'date_pattern(locale, kind, format)',
    hint: 'kind:format — e.g. date:long, time:short',
    argDefault: 'date:long',
    wasm: (m, arg, locale) => {
      const [kind, format] = arg.split(':').map((part) => part.trim())
      return m.date_pattern(locale, kind || 'date', format || 'long')
    },
    pure: (arg, locale) => {
      const [kind, format] = arg.split(':').map((part) => part.trim())
      return datePattern(locale, kind || 'date', format || 'long')
    },
  },
  {
    id: 'date_skeleton',
    signature: 'date_skeleton(locale, skeleton)',
    hint: 'a CLDR skeleton — e.g. yMMMd',
    argDefault: 'yMMMd',
    wasm: (m, arg, locale) => m.date_skeleton(locale, arg.trim()),
    pure: (arg, locale) => dateSkeleton(locale, arg.trim()),
  },
  {
    id: 'date_interval_pattern',
    signature: 'date_interval_pattern(locale, skeleton, diff)',
    hint: 'skeleton, difference — e.g. yMMMd, d',
    argDefault: 'yMMMd, d',
    wasm: (m, arg, locale) => {
      const [skeleton, diff] = pair(arg)
      return m.date_interval_pattern(locale, skeleton || 'yMMMd', diff || 'd')
    },
    pure: (arg, locale) => {
      const [skeleton, diff] = pair(arg)
      return dateIntervalPattern(locale, skeleton || 'yMMMd', diff || 'd')
    },
  },
  {
    id: 'date_field_name',
    signature: 'date_field_name(field, locale)',
    hint: 'a date field — e.g. day',
    argDefault: 'day',
    wasm: (m, arg, locale) => m.date_field_name(arg.trim(), locale),
    pure: (arg, locale) => dateFieldName(arg.trim(), locale),
  },
  {
    id: 'unit_name',
    signature: 'unit_name(unit, locale)',
    hint: 'a CLDR unit id — e.g. length-kilometer',
    argDefault: 'length-kilometer',
    wasm: (m, arg, locale) => m.unit_name(arg.trim(), locale),
    pure: (arg, locale) => unitName(arg.trim(), locale),
  },
  {
    id: 'unit_pattern',
    signature: 'unit_pattern(unit, count, locale)',
    hint: 'unit, count — e.g. length-meter, 2',
    argDefault: 'length-meter, 2',
    wasm: (m, arg, locale) => {
      const [unit, count] = pair(arg)
      return m.unit_pattern(unit || 'length-meter', count || '1', locale)
    },
    pure: (arg, locale) => {
      const [unit, count] = pair(arg)
      return unitPattern(unit || 'length-meter', count || '1', locale)
    },
  },
  {
    id: 'unit_compound_pattern',
    signature: 'unit_compound_pattern(compound, locale)',
    hint: 'per, times, power2 or power3',
    argDefault: 'per',
    wasm: (m, arg, locale) => m.unit_compound_pattern(arg.trim(), null, locale),
    pure: (arg, locale) => unitCompoundPattern(arg.trim(), null, locale),
  },
  {
    id: 'unit_sequence',
    signature: 'unit_sequence(items, locale)',
    hint: 'comma-separated unit quantities',
    argDefault: '1 m, 30 cm',
    wasm: (m, arg, locale) => m.unit_sequence(items(arg), locale),
    pure: (arg, locale) => unitSequence(items(arg), locale),
  },
  {
    id: 'currency_name',
    signature: 'currency_name(code, locale)',
    hint: 'an ISO 4217 code — e.g. EUR',
    argDefault: 'EUR',
    wasm: (m, arg, locale) => m.currency_name(arg.trim(), locale),
    pure: (arg, locale) => currencyName(arg.trim(), locale),
  },
  {
    id: 'currency_symbol',
    signature: 'currency_symbol(code, locale)',
    hint: 'an ISO 4217 code — e.g. JPY',
    argDefault: 'JPY',
    wasm: (m, arg, locale) => m.currency_symbol(arg.trim(), locale),
    pure: (arg, locale) => currencySymbol(arg.trim(), locale),
  },
  {
    id: 'currency_pattern',
    signature: 'currency_pattern(code, count, locale)',
    hint: 'code, count — e.g. USD, 1',
    argDefault: 'USD, 1',
    wasm: (m, arg, locale) => {
      const [code, count] = pair(arg)
      return m.currency_pattern(code || 'USD', count || '1', locale)
    },
    pure: (arg, locale) => {
      const [code, count] = pair(arg)
      return currencyPattern(code || 'USD', count || '1', locale)
    },
  },
  {
    id: 'canonical_locale',
    signature: 'canonical_locale(locale)',
    hint: 'a locale tag — e.g. iw',
    argDefault: 'iw',
    wasm: (m, arg) => m.canonical_locale(arg.trim()),
    pure: (arg) => canonicalLocale(arg.trim()),
  },
  {
    id: 'week_data',
    signature: 'week_data(locale)',
    hint: 'no argument — the resolved week data record',
    argDefault: '',
    wasm: (m, _arg, locale) => m.week_data(locale),
    pure: (_arg, locale) => weekData(locale),
  },
]

const fnId = ref(FUNCTIONS[0]!.id)
const fn = computed(() => FUNCTIONS.find((f) => f.id === fnId.value) ?? FUNCTIONS[0]!)
const arg = ref(FUNCTIONS[0]!.argDefault)
const locale = ref('en-US')

watch(fnId, () => {
  arg.value = fn.value.argDefault
})

interface Outcome {
  wasmText: string
  wasmError: string | null
  pureText: string
  pureError: string | null
  same: boolean
}

const result = computed<Outcome | null>(() => {
  const mod = props.wasm
  if (!mod || !props.ready) return null
  const f = fn.value
  let wasmValue: unknown
  let wasmError: string | null = null
  try {
    wasmValue = f.wasm(mod, arg.value, locale.value)
  } catch (e) {
    wasmError = e instanceof Error ? e.message : String(e)
  }
  let pureValue: unknown
  let pureError: string | null = null
  try {
    pureValue = f.pure(arg.value, locale.value)
  } catch (e) {
    pureError = e instanceof Error ? e.message : String(e)
  }
  const same =
    wasmError === null &&
    pureError === null &&
    JSON.stringify(wasmValue) === JSON.stringify(pureValue)
  return {
    wasmText: show(wasmValue),
    wasmError,
    pureText: show(pureValue),
    pureError,
    same,
  }
})
</script>

<template>
  <div>
    <p v-if="!props.ready && !props.error" class="text-sm text-graphite dark:text-graphite-dark">Loading the CLDR demo subset…</p>
    <p v-else-if="props.error" class="text-sm tok-sandbar">The CLDR demo subset failed to attach: {{ props.error }}</p>

    <div class="grid gap-6 lg:grid-cols-2">
      <div class="space-y-4">
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Function</span>
          <select
            v-model="fnId"
            class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="wasm-cldr-function"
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
              data-testid="wasm-cldr-arg"
            />
            <span class="mt-1 block text-xs text-graphite dark:text-graphite-dark">{{ fn.hint }}</span>
          </label>
          <label class="block w-36">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Locale</span>
            <select
              v-model="locale"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="wasm-cldr-locale"
            >
              <option v-for="l in LOCALES" :key="l" :value="l">{{ l }}</option>
            </select>
          </label>
        </div>
        <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
          These are the CLDR locale exports of <code>rhoella/wasm</code> — the
          Rust core compiled to WebAssembly — reading the sealed CLDR demo
          subset: the <code>rhoella/wasm-cldr</code> loader fetched each
          artifact, verified its SHA-256 against the manifest seal with
          WebCrypto, and registered it through
          <code>set_cldr_manifest</code> / <code>add_cldr_artifact</code>.
          Every call also runs on the pure-TS reader over the same subset;
          the two results must agree.
        </p>
      </div>

      <div>
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Result — rhoella/wasm</span>
        <div
          class="ftl mt-2 p-4 min-h-20 whitespace-pre-wrap break-words text-sm"
          aria-live="polite"
          data-testid="wasm-cldr-output"
        >
          <span v-if="result?.wasmError" class="tok-sandbar">{{ result.wasmError }}</span>
          <span v-else-if="result">{{ result.wasmText }}</span>
          <span v-else class="tok-graphite">—</span>
        </div>
        <p class="mt-3 text-xs leading-relaxed" data-testid="wasm-cldr-parity">
          <template v-if="result">
            <template v-if="result.same">
              <span class="tok-current">same as the pure-TS reader</span> —
              the wasm core and the pure engine returned the identical value.
            </template>
            <template v-else>
              <span class="tok-sandbar">differs from the pure-TS reader</span> —
              wasm: <code>{{ result.wasmError ?? result.wasmText }}</code>;
              pure: <code>{{ result.pureError ?? result.pureText }}</code>
            </template>
          </template>
          <template v-else>
            <span class="tok-graphite">The parity check runs once the CLDR demo subset is attached.</span>
          </template>
        </p>
      </div>
    </div>
  </div>
</template>
