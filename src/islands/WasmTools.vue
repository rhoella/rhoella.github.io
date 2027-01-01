<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { WasmCldrLoader } from 'rhoella/wasm-cldr'
import type { WasmToolTransform, WasmToolsModule } from '../lib/wasm-cldr-module'

/*
 * The text tools bench (rhoella/rhoella-ts#133): the wasm core's newer
 * exports — UAX #29 / UAX #14 segmentation, CLDR transliteration and
 * CLDR unit conversion — over the same sealed subset the
 * rhoella/wasm-cldr loader fetches and WebCrypto-verifies. Each tool
 * loads ONLY its own artifact family when the user opens it:
 * segmentation reads segmentation-rules.json, unicode-properties.json
 * and break-dfa.json; transliteration reads transforms.json,
 * unicode-properties.json and normalization.json; unit conversion reads
 * unit-conversion.json and unit-preferences.json. The 1.9 MB transform
 * catalogue is never fetched unless the Transliteration tool is opened.
 */

const props = defineProps<{
  wasm: WasmToolsModule | null
  loader: WasmCldrLoader | null
  error: string | null
}>()

type ToolId = 'segment' | 'translit' | 'units'
type LoadState = 'idle' | 'loading' | 'ready' | 'error'

const TOOLS: Array<{ id: ToolId; label: string; family: string; reads: string }> = [
  {
    id: 'segment',
    label: 'Segmentation',
    family: 'segmentation',
    reads: 'segmentation-rules.json · unicode-properties.json · break-dfa.json',
  },
  {
    id: 'translit',
    label: 'Transliteration',
    family: 'transforms',
    reads: 'transforms.json · unicode-properties.json · normalization.json',
  },
  {
    id: 'units',
    label: 'Unit conversion',
    family: 'unit-conversion',
    reads: 'unit-conversion.json · unit-preferences.json',
  },
]

const tool = ref<ToolId>('segment')
const activeTool = computed(() => TOOLS.find((t) => t.id === tool.value) ?? TOOLS[0]!)

const loadState = ref<Record<ToolId, LoadState>>({ segment: 'idle', translit: 'idle', units: 'idle' })
const loadError = ref<Record<ToolId, string | null>>({ segment: null, translit: null, units: null })

async function ensure(id: ToolId): Promise<void> {
  if (loadState.value[id] === 'ready' || loadState.value[id] === 'loading') return
  const loader = props.loader
  const spec = TOOLS.find((t) => t.id === id)
  if (!loader || !spec) return
  loadState.value[id] = 'loading'
  loadError.value[id] = null
  try {
    await loader.load([], [spec.family])
    loadState.value[id] = 'ready'
  } catch (e) {
    loadError.value[id] = e instanceof Error ? e.message : String(e)
    loadState.value[id] = 'error'
  }
}

function retry(id: ToolId): void {
  loadState.value[id] = 'idle'
  void ensure(id)
}

watch(
  [tool, () => props.loader],
  () => {
    void ensure(tool.value)
  },
  { immediate: true },
)

const familyReady = computed(() => loadState.value[tool.value] === 'ready')
const familyError = computed(() => {
  const own = loadError.value[tool.value]
  if (own) return own
  if (props.loader === null) return props.error ?? 'Waiting for the CLDR demo subset loader…'
  return null
})

function attempt<T>(fn: () => T): { value: T | null; error: string | null } {
  try {
    return { value: fn(), error: null }
  } catch (e) {
    return { value: null, error: e instanceof Error ? e.message : String(e) }
  }
}

// ------------------------------------------------------------ segmentation

const SEG_DEFAULT = "Hello, world! It's 3.14. a👍🏽b"
const segText = ref(SEG_DEFAULT)
const segLocale = ref('')
// The CLDR override sections segmentation-rules.json carries (the core's
// subtag ladder resolves the rest to the root rules).
const SEG_LOCALES = [
  { value: '', label: 'root (no locale override)' },
  { value: 'el', label: 'el' },
  { value: 'en-US-POSIX', label: 'en-US-POSIX' },
  { value: 'ja', label: 'ja' },
  { value: 'zh', label: 'zh' },
  { value: 'zh-Hant', label: 'zh-Hant' },
]

interface SegRow {
  kind: string
  label: string
  offsets: number[]
  pieces: string[]
}

const segResult = computed<{ rows?: SegRow[]; error?: string } | null>(() => {
  const m = props.wasm
  if (!m || loadState.value.segment !== 'ready') return null
  const locale = segLocale.value || null
  const text = segText.value
  try {
    return {
      rows: [
        {
          kind: 'grapheme',
          label: 'Grapheme clusters · UAX #29',
          offsets: m.grapheme_boundaries(text, locale),
          pieces: m.segment(text, 'grapheme', locale),
        },
        {
          kind: 'word',
          label: 'Words · UAX #29',
          offsets: m.word_boundaries(text, locale),
          pieces: m.segment(text, 'word', locale),
        },
        {
          kind: 'sentence',
          label: 'Sentences · UAX #29',
          offsets: m.sentence_boundaries(text, locale),
          pieces: m.segment(text, 'sentence', locale),
        },
        {
          kind: 'line',
          label: 'Line-break opportunities · UAX #14',
          offsets: m.line_break_opportunities(text, locale),
          pieces: m.segment(text, 'line', locale),
        },
      ],
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
})

// --------------------------------------------------------- transliteration

const TRANS_DEFAULT = 'Привет мир'
const transText = ref(TRANS_DEFAULT)
const transId = ref('Cyrillic-Latin')
// The predefined operations need no data (the wasm core carries compiled
// normalization tables) — the rule-based transforms read transforms.json.
const PREDEFINED_TRANSFORMS = ['NFC', 'NFD', 'NFKC', 'NFKD', 'Lower', 'Upper', 'Title', 'Null', 'Remove']

const catalogue = computed<{ supported: WasmToolTransform[]; total: number; error: string | null }>(() => {
  const m = props.wasm
  if (!m || loadState.value.translit !== 'ready') return { supported: [], total: 0, error: null }
  try {
    const all = m.transforms()
    return { supported: all.filter((t) => t.supported), total: all.length, error: null }
  } catch (e) {
    return { supported: [], total: 0, error: e instanceof Error ? e.message : String(e) }
  }
})

const transResult = computed<{ text?: string; lookup?: unknown; error?: string } | null>(() => {
  const m = props.wasm
  if (!m || loadState.value.translit !== 'ready') return null
  const id = transId.value
  const lookup = attempt(() => m.transform_lookup(id))
  const applied = attempt(() => m.transliterate(transText.value, id))
  return {
    text: applied.value ?? undefined,
    lookup: lookup.value,
    error: applied.error ?? undefined,
  }
})

// ------------------------------------------------------------ unit conversion

const UNIT_LOCALES = ['en-US', 'en', 'de', 'fr', 'ja']
const UNIT_USAGES = [
  'default',
  'person-height',
  'person-age',
  'weather',
  'rainfall',
  'road',
  'food',
  'vehicle-fuel',
]
// Common CLDR unit ids — suggestions only; any unit id in the sealed
// unit-conversion.json works.
const UNIT_IDS = [
  'kilometer', 'meter', 'centimeter', 'mile', 'yard', 'foot', 'inch',
  'kilogram', 'gram', 'pound', 'ounce', 'liter', 'milliliter', 'gallon',
  'celsius', 'fahrenheit', 'kelvin', 'second', 'minute', 'hour', 'day',
  'mile-per-hour', 'kilometer-per-hour', 'square-meter', 'hectare', 'acre', 'cubic-meter',
]

const unitValue = ref('5')
const unitFrom = ref('kilometer')
const unitTo = ref('mile')
const unitLocale = ref('en-US')
const unitUsage = ref('default')

interface UnitResult {
  converted: string | null
  convertedError: string | null
  preferred: string | null
  preferredError: string | null
  quantity: string | null
}

const unitResult = computed<UnitResult | null>(() => {
  const m = props.wasm
  if (!m || loadState.value.units !== 'ready') return null
  const value = unitValue.value.trim()
  const from = unitFrom.value.trim()
  const to = unitTo.value.trim()
  const converted = attempt(() => m.convert_unit(value, from, to))
  const preferred = attempt(() =>
    m.convert_unit_to_preferred(value, from, unitLocale.value, unitUsage.value),
  )
  const quantity = attempt(() => m.unit_quantity(from))
  return {
    converted: converted.value,
    convertedError: converted.error,
    preferred: preferred.error === null ? JSON.stringify(preferred.value, null, 2) : null,
    preferredError: preferred.error,
    quantity: quantity.error === null && quantity.value !== null ? quantity.value : quantity.error ?? 'null',
  }
})

const show = (value: unknown): string => {
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'string') return value
  return JSON.stringify(value, null, 2)
}
</script>

<template>
  <div>
    <div class="flex flex-wrap gap-2" role="tablist" aria-label="Text tool">
      <button
        v-for="t in TOOLS"
        :id="`tool-tab-${t.id}`"
        :key="t.id"
        type="button"
        role="tab"
        :aria-selected="tool === t.id"
        :aria-controls="`tool-panel-${t.id}`"
        :data-testid="`tools-tab-${t.id}`"
        class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
        :class="tool === t.id
          ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
          : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
        @click="tool = t.id"
      >{{ t.label }}</button>
    </div>

    <p class="mt-2 text-xs text-graphite dark:text-graphite-dark leading-relaxed">
      {{ activeTool.label }} reads
      <code class="font-mono">{{ activeTool.reads }}</code> — the
      <code>rhoella/wasm-cldr</code> loader fetches this family only when the
      tool is opened, verifies each artifact’s SHA-256 against the manifest
      seal with WebCrypto, and registers it through
      <code>set_cldr_manifest</code> / <code>add_cldr_artifact</code>.
    </p>

    <p v-if="familyError" class="mt-3 text-sm tok-sandbar" data-testid="tools-error">
      {{ familyError }}
      <button
        v-if="loadState[tool] === 'error'"
        type="button"
        class="ml-2 underline"
        @click="retry(tool)"
      >Retry</button>
    </p>
    <p v-else-if="!familyReady" class="mt-3 text-sm text-graphite dark:text-graphite-dark" data-testid="tools-loading">
      Loading the {{ activeTool.label.toLowerCase() }} data…
    </p>

    <!-- Segmentation -->
    <div
      v-if="tool === 'segment'"
      id="tool-panel-segment"
      role="tabpanel"
      aria-labelledby="tool-tab-segment"
      class="mt-4 grid gap-6 lg:grid-cols-2"
    >
      <div class="space-y-4">
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Text</span>
          <textarea
            v-model="segText"
            rows="3"
            spellcheck="false"
            class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="tools-seg-text"
          ></textarea>
        </label>
        <label class="block w-64">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Locale</span>
          <select
            v-model="segLocale"
            class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="tools-seg-locale"
          >
            <option v-for="l in SEG_LOCALES" :key="l.value" :value="l.value">{{ l.label }}</option>
          </select>
        </label>
        <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
          UAX #29 extended grapheme clusters, words and sentences, and UAX #14
          line-break opportunities, evaluated by the wasm core’s segmentation
          engine (the break-DFA fast path over the sealed
          <code>break-dfa.json</code>, rule-engine fallback). Offsets are
          Unicode code-point offsets — an astral character counts as one.
        </p>
      </div>

      <div>
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Result — rhoella/wasm</span>
        <div class="ftl mt-2 p-4 min-h-20 space-y-4 text-sm" aria-live="polite" data-testid="tools-seg-output">
          <p v-if="!segResult" class="tok-graphite">—</p>
          <p v-else-if="segResult.error" class="tok-sandbar">{{ segResult.error }}</p>
          <template v-else-if="segResult.rows">
            <div v-for="row in segResult.rows" :key="row.kind">
              <p class="font-mono text-[10px] uppercase tracking-wider text-graphite dark:text-graphite-dark">{{ row.label }}</p>
              <p class="mt-1 font-mono text-xs break-words">offsets&nbsp;{{ JSON.stringify(row.offsets) }}</p>
              <p class="mt-1 font-mono text-xs break-words">segments&nbsp;{{ JSON.stringify(row.pieces) }}</p>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Transliteration -->
    <div
      v-else-if="tool === 'translit'"
      id="tool-panel-translit"
      role="tabpanel"
      aria-labelledby="tool-tab-translit"
      class="mt-4 grid gap-6 lg:grid-cols-2"
    >
      <div class="space-y-4">
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Text</span>
          <textarea
            v-model="transText"
            rows="2"
            spellcheck="false"
            class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="tools-translit-text"
          ></textarea>
        </label>
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Transform</span>
          <select
            v-model="transId"
            class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="tools-translit-id"
          >
            <optgroup label="Predefined operations">
              <option v-for="id in PREDEFINED_TRANSFORMS" :key="id" :value="id">{{ id }}</option>
            </optgroup>
            <optgroup :label="`CLDR transforms — ${catalogue.supported.length} of ${catalogue.total} supported`">
              <option v-for="t in catalogue.supported" :key="t.id" :value="t.id">{{ t.id }}</option>
            </optgroup>
          </select>
        </label>
        <p v-if="catalogue.error" class="text-xs tok-sandbar">{{ catalogue.error }}</p>
        <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
          The CLDR transform catalogue (380 transforms baked in
          <code>transforms.json</code>; {{ catalogue.supported.length || 285 }} supported by the
          rule engine) plus the predefined operations. Aliases and backward
          directions resolve through <code>transform_lookup</code>; an unknown
          id is a <code>UnknownTransformError</code>, an out-of-scope transform
          an <code>UnsupportedTransformError</code>.
        </p>
      </div>

      <div>
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Result — rhoella/wasm</span>
        <div class="ftl mt-2 p-4 min-h-20 whitespace-pre-wrap break-words text-sm" aria-live="polite" data-testid="tools-translit-output">
          <span v-if="transResult?.error" class="tok-sandbar">{{ transResult.error }}</span>
          <span v-else-if="transResult && transResult.text !== undefined">{{ transResult.text }}</span>
          <span v-else class="tok-graphite">—</span>
        </div>
        <p v-if="transResult && transResult.lookup !== null && transResult.lookup !== undefined" class="mt-3 font-mono text-xs break-words text-graphite dark:text-graphite-dark" data-testid="tools-translit-lookup">
          transform_lookup({{ transId }}) → {{ show(transResult.lookup) }}
        </p>
      </div>
    </div>

    <!-- Unit conversion -->
    <div
      v-else
      id="tool-panel-units"
      role="tabpanel"
      aria-labelledby="tool-tab-units"
      class="mt-4 grid gap-6 lg:grid-cols-2"
    >
      <div class="space-y-4">
        <div class="flex flex-wrap gap-4">
          <label class="block w-32">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Value</span>
            <input
              v-model="unitValue"
              inputmode="decimal"
              spellcheck="false"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="tools-unit-value"
            />
          </label>
          <label class="block grow min-w-40">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">From unit</span>
            <input
              v-model="unitFrom"
              list="tools-unit-ids"
              spellcheck="false"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="tools-unit-from"
            />
          </label>
          <label class="block grow min-w-40">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">To unit</span>
            <input
              v-model="unitTo"
              list="tools-unit-ids"
              spellcheck="false"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="tools-unit-to"
            />
          </label>
        </div>
        <datalist id="tools-unit-ids">
          <option v-for="u in UNIT_IDS" :key="u" :value="u"></option>
        </datalist>
        <div class="flex flex-wrap gap-4">
          <label class="block w-36">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Locale</span>
            <select
              v-model="unitLocale"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="tools-unit-locale"
            >
              <option v-for="l in UNIT_LOCALES" :key="l" :value="l">{{ l }}</option>
            </select>
          </label>
          <label class="block w-48">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Usage</span>
            <select
              v-model="unitUsage"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="tools-unit-usage"
            >
              <option v-for="u in UNIT_USAGES" :key="u" :value="u">{{ u }}</option>
            </select>
          </label>
        </div>
        <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
          Exact rational decimal conversion between CLDR unit ids
          (<code>unit-conversion.json</code>), the locale’s preferred unit
          (<code>unit-preferences.json</code> — the <code>en-US</code> default
          renders kilometres in miles, <code>ja</code> keeps kilometres), and
          the unit’s quantity (<code>unit_quantity</code>). Incompatible
          dimensions are an <code>IncompatibleUnitsError</code>, an unknown id
          an <code>UnknownUnitError</code>.
        </p>
      </div>

      <div>
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Result — rhoella/wasm</span>
        <div class="mt-2 space-y-4 text-sm">
          <div>
            <p class="font-mono text-[10px] uppercase tracking-wider text-graphite dark:text-graphite-dark">convert_unit({{ unitValue || '…' }}, {{ unitFrom || '…' }}, {{ unitTo || '…' }})</p>
            <div class="ftl mt-1 p-4 min-h-12 whitespace-pre-wrap break-words" aria-live="polite" data-testid="tools-unit-output">
              <span v-if="unitResult?.convertedError" class="tok-sandbar">{{ unitResult.convertedError }}</span>
              <span v-else-if="unitResult && unitResult.converted !== null">{{ unitResult.converted }}</span>
              <span v-else class="tok-graphite">—</span>
            </div>
          </div>
          <div>
            <p class="font-mono text-[10px] uppercase tracking-wider text-graphite dark:text-graphite-dark">convert_unit_to_preferred({{ unitValue || '…' }}, {{ unitFrom || '…' }}, {{ unitLocale }}, {{ unitUsage }})</p>
            <div class="ftl mt-1 p-4 min-h-12 whitespace-pre-wrap break-words text-xs" aria-live="polite" data-testid="tools-unit-preferred">
              <span v-if="unitResult?.preferredError" class="tok-sandbar">{{ unitResult.preferredError }}</span>
              <span v-else-if="unitResult && unitResult.preferred !== null">{{ unitResult.preferred }}</span>
              <span v-else class="tok-graphite">—</span>
            </div>
          </div>
          <p class="font-mono text-xs text-graphite dark:text-graphite-dark" data-testid="tools-unit-quantity">
            unit_quantity({{ unitFrom || '…' }}) → {{ unitResult?.quantity ?? '—' }}
          </p>
        </div>
      </div>
    </div>

    <p class="mt-4 text-xs text-graphite dark:text-graphite-dark leading-relaxed">
      These are the segmentation, transforms and unit-conversion exports of
      <code>rhoella/wasm</code> (12 of the module’s 139 exports; 68,064
      wasm-vs-pure oracle checks in the rhoella-ts CI) — the same Rust core
      compiled to WebAssembly, reading the sealed CLDR artifacts.
    </p>
  </div>
</template>
