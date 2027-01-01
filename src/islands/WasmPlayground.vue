<script setup lang="ts">
import { computed, defineAsyncComponent, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, shallowRef, watch } from 'vue'
import FtlEditor from '../components/FtlEditor.vue'
import { BENCH_PRESETS } from '../lib/bench-presets'
import type { BenchPreset } from '../lib/bench-presets'
import { MF2_PRESETS } from '../lib/mf2-presets'
import type { Mf2Preset } from '../lib/mf2-presets'
import { WasmCldrLoader } from 'rhoella/wasm-cldr'
import type { WasmCldrModule, WasmToolsModule } from '../lib/wasm-cldr-module'
import WasmCldrBench from './WasmCldrBench.vue'
import { FALLBACK_RE } from '../lib/highlight'
import { downloadText } from '../lib/editor'
import { declaredEntries as scanDeclaredEntries } from '../lib/ftl-diagnostics'
import { clearDraft, readDraft, readHashState, setHashState, writeDraft } from '../lib/share-state'

// The text tools bench is its own lazy chunk: the 12 newer wasm exports
// and their panels load only when the Text tools tab is first opened.
const WasmTools = defineAsyncComponent(() => import('./WasmTools.vue'))

/*
 * The wasm bench: the compiled Rust core (rhoella/wasm, rhoella/rhoella#266)
 * running in the page — Fluent bundles through WasmBundle, MessageFormat 2
 * (the full specification) through mf2_format, the CLDR locale surface
 * (rhoella/rhoella-ts#109) through the CLDR exports (WasmCldrBench) and the
 * newer core surfaces — segmentation, transliteration and unit conversion
 * (rhoella/rhoella-ts#133) — through WasmTools. The
 * module is loaded lazily on mount; the source is the same engine the native
 * bindings call. The sealed CLDR demo subset is fetched, WebCrypto-verified
 * and registered by the rhoella/wasm-cldr loader (WasmCldrLoader — only the
 * artifacts the demo locales need; a checksum mismatch throws CldrSealError
 * before anything reaches the wasm seam), so numeric plural selects, MF2
 * :number and the CLDR exports read the same data the pure benches use. The
 * message inventory — ids and attribute names — is the bundle's own
 * (WasmBundle.message_ids() / message_attributes()).
 */

interface WasmBundle {
  add_resource(source: string): void
  format(id: string, attribute?: string | null, vars?: Record<string, string> | null): string | undefined
  has_message(id: string): boolean
  message_ids(): string[]
  message_attributes(id: string): string[]
  errors(): Array<{ type?: string; desc?: string }>
  free(): void
}

interface WasmModule extends WasmCldrModule, WasmToolsModule {
  default: () => Promise<unknown>
  WasmBundle: new (locale?: string | null) => WasmBundle
  mf2_format(source: string, params?: Record<string, string> | null, locale?: string | null): string
}

type Format = 'fluent' | 'mf2' | 'cldr' | 'tools'

const DEFAULT_FLUENT = [
  'hello = Hello, { $name }!',
  'shared = This message is shared, { $name }.',
  'label = A label with { $name } and text.',
].join('\n') + '\n'
const DEFAULT_MF2 = '.local $name = {|world|} {{Hello, {$name}!}}'
const DEFAULT_VARS = '{ "name": "world" }'

// The CLDR demo subset the site serves from /cldr/ carries these locales
// (built by rhoella-ts scripts/build-cldr-subset.mjs): the loader fetches
// the root singletons plus each locale's family artifacts, verified.
const DEMO_CLDR_LOCALES = ['en-US', 'en', 'de', 'fr', 'ja']

const wasm = ref<WasmModule | null>(null)
const loading = ref(true)
const loadError = ref<string | null>(null)
const cldrAttached = ref(false)
const cldrError = ref<string | null>(null)
// The one loader drives the module's package state; WasmTools asks it for
// the segmentation / transforms / unit-conversion families on demand.
const cldrLoader = shallowRef<WasmCldrLoader | null>(null)

onMounted(async () => {
  try {
    const mod = (await import('rhoella/wasm')) as unknown as WasmModule
    await mod.default()
    try {
      const loader = await WasmCldrLoader.create({ wasm: mod, baseUrl: '/cldr/' })
      cldrLoader.value = loader
      await loader.load(DEMO_CLDR_LOCALES)
      cldrAttached.value = true
    } catch (e) {
      cldrError.value = e instanceof Error ? e.message : String(e)
    }
    wasm.value = mod
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
})

const format = ref<Format>('fluent')
const locale = ref('en-US')
const varsText = ref(DEFAULT_VARS)

const fluentSource = ref(DEFAULT_FLUENT)
const mf2Source = ref(DEFAULT_MF2)
const fluentPresetId = ref('')
const mf2PresetId = ref('')
const messageId = ref('hello')
const attribute = ref('')

const activePresetDescription = computed(() => {
  if (format.value === 'fluent') return BENCH_PRESETS.find((p) => p.id === fluentPresetId.value)?.description ?? ''
  return MF2_PRESETS.find((p) => p.id === mf2PresetId.value)?.description ?? ''
})

const varsParse = computed<{ map: Record<string, string> | null; error: string | null }>(() => {
  const text = varsText.value.trim()
  if (text === '') return { map: {}, error: null }
  try {
    const value: unknown = JSON.parse(text)
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return { map: null, error: 'The arguments must be a JSON object of named variables.' }
    }
    const map: Record<string, string> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      map[key] = typeof item === 'string' ? item : JSON.stringify(item)
    }
    return { map, error: null }
  } catch (e) {
    return { map: null, error: e instanceof Error ? e.message : String(e) }
  }
})

const argsKeys = computed(() => {
  const map = varsParse.value.map
  return map ? new Set(Object.keys(map)) : null
})

// ------------------------------------------------------------- wasm engine

interface FluentMessage {
  id: string
  attributes: string[]
}

interface FluentRow {
  id: string
  attrs: string[]
  text: string | null
  error: string | null
}

interface ProbeState {
  text?: string
  error?: string
  fallback?: boolean
}

interface FluentState {
  messages: FluentMessage[]
  rows: FluentRow[]
  diagnostics: Array<{ type: string; desc: string }>
  probe: ProbeState
  fatal: string | null
}

const fluentState = computed<FluentState>(() => {
  const mod = wasm.value
  const vars = varsParse.value.map
  if (!mod || vars === null) return { messages: [], rows: [], diagnostics: [], probe: {}, fatal: null }

  let bundle: WasmBundle
  try {
    bundle = new mod.WasmBundle(locale.value || undefined)
    bundle.add_resource(fluentSource.value)
  } catch (e) {
    return { messages: [], rows: [], diagnostics: [], probe: {}, fatal: e instanceof Error ? e.message : String(e) }
  }
  try {
    const messages: FluentMessage[] = bundle.message_ids().map((id) => ({
      id: String(id),
      attributes: bundle.message_attributes(String(id)).map((a) => String(a)),
    }))
    const diagnostics = bundle
      .errors()
      .map((r) => ({ type: String(r.type ?? ''), desc: String(r.desc ?? '') }))
    const rows: FluentRow[] = messages
      .filter((m) => !m.id.startsWith('-') && bundle.has_message(m.id))
      .map((m) => {
        try {
          return { id: m.id, attrs: m.attributes, text: bundle.format(m.id, null, vars) ?? null, error: null }
        } catch (e) {
          return { id: m.id, attrs: m.attributes, text: null, error: e instanceof Error ? e.message : String(e) }
        }
      })
    let probe: ProbeState = {}
    if (messageId.value) {
      const m = messages.find((x) => x.id === messageId.value)
      const attr = attribute.value && m?.attributes.includes(attribute.value) ? attribute.value : null
      try {
        const text = bundle.format(messageId.value, attr, vars)
        probe = text === undefined || text === null
          ? { text: '∅' }
          : { text, fallback: FALLBACK_RE.test(text) }
      } catch (e) {
        probe = { error: e instanceof Error ? e.message : String(e) }
      }
    }
    return { messages, rows, diagnostics, probe, fatal: null }
  } finally {
    bundle.free()
  }
})

// ------------------------------------------------------- catalog inventory

/** The pickers, the highlighter and the gutter marks read the bundle's
 * own inventory — WasmBundle.message_ids() / message_attributes(). */
const fluentMessages = computed(() => fluentState.value.messages)

const messageOptions = computed(() => ({
  messages: fluentMessages.value.filter((m) => !m.id.startsWith('-')),
  terms: fluentMessages.value.filter((m) => m.id.startsWith('-')),
}))

const attributeOptions = computed(() => {
  const m = fluentMessages.value.find((x) => x.id === messageId.value)
  return m ? m.attributes : []
})

watch(fluentMessages, (list) => {
  const ids = list.map((m) => m.id)
  if (!ids.includes(messageId.value)) messageId.value = ids[0] ?? ''
  if (!attributeOptions.value.includes(attribute.value)) attribute.value = ''
})

const catalog = computed(() => {
  const map = new Map<string, Set<string>>()
  for (const m of fluentMessages.value) map.set(m.id, new Set(m.attributes))
  return map
})

/** Gutter marks: declared entries the bundle's catalog does not carry
 * (junk) and rows whose resolution raised. */
const markedLines = computed(() => {
  const marks = new Set<number>()
  const declared = scanDeclaredEntries(fluentSource.value)
  const known = new Set(fluentMessages.value.map((m) => m.id))
  for (const d of declared) {
    if (!known.has(d.id)) marks.add(d.line)
  }
  const lineOf = new Map(declared.map((d) => [d.id, d.line]))
  for (const r of fluentState.value.rows) {
    if (r.error !== null) {
      const line = lineOf.get(r.id)
      if (line !== undefined) marks.add(line)
    }
  }
  return marks
})

const mf2State = computed<{ text: string | null; error: string | null }>(() => {
  const mod = wasm.value
  const vars = varsParse.value.map
  if (!mod || vars === null) return { text: null, error: null }
  try {
    return { text: mod.mf2_format(mf2Source.value, vars, locale.value || undefined), error: null }
  } catch (e) {
    return { text: null, error: e instanceof Error ? e.message : String(e) }
  }
})

// -------------------------------------------------------------- editing

const fileInput = ref<HTMLInputElement | null>(null)

function openFile(): void {
  fileInput.value?.click()
}

async function onFileChosen(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  fluentSource.value = await file.text()
  fluentPresetId.value = ''
  attribute.value = ''
}

function selectRow(id: string, attr?: string): void {
  messageId.value = id
  attribute.value = attr && attributeOptions.value.includes(attr) ? attr : ''
}

function loadFluentPreset(p: BenchPreset): void {
  fluentPresetId.value = p.id
  fluentSource.value = typeof p.source === 'function' ? p.source() : p.source
  varsText.value = p.args
  messageId.value = p.focus
  attribute.value = ''
}

function loadMf2Preset(p: Mf2Preset): void {
  mf2PresetId.value = p.id
  mf2Source.value = p.source
  varsText.value = p.args
}

// ---------------------------------------------------- state, drafts, links

interface WasmState {
  format: Format
  locale: string
  varsText: string
  fluentSource: string
  mf2Source: string
  fluentPresetId: string
  mf2PresetId: string
  messageId: string
  attribute: string
}

const DRAFT_KEY = 'wasm'

const snapshot = (): WasmState => ({
  format: format.value,
  locale: locale.value,
  varsText: varsText.value,
  fluentSource: fluentSource.value,
  mf2Source: mf2Source.value,
  fluentPresetId: fluentPresetId.value,
  mf2PresetId: mf2PresetId.value,
  messageId: messageId.value,
  attribute: attribute.value,
})

function applyState(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const s = raw as Record<string, unknown>
  if (typeof s.fluentSource !== 'string' || typeof s.mf2Source !== 'string' || typeof s.varsText !== 'string') return false
  format.value = s.format === 'mf2' ? 'mf2' : s.format === 'cldr' ? 'cldr' : s.format === 'tools' ? 'tools' : 'fluent'
  locale.value = typeof s.locale === 'string' && s.locale !== '' ? s.locale : 'en-US'
  varsText.value = s.varsText
  fluentSource.value = s.fluentSource
  mf2Source.value = s.mf2Source
  fluentPresetId.value = typeof s.fluentPresetId === 'string' ? s.fluentPresetId : ''
  mf2PresetId.value = typeof s.mf2PresetId === 'string' ? s.mf2PresetId : ''
  messageId.value = typeof s.messageId === 'string' ? s.messageId : ''
  attribute.value = typeof s.attribute === 'string' ? s.attribute : ''
  return true
}

const isActive = ref(true)
onActivated(() => { isActive.value = true })
onDeactivated(() => { isActive.value = false })

let settleTimer: ReturnType<typeof setTimeout> | null = null

watch(
  [format, locale, varsText, fluentSource, mf2Source, fluentPresetId, mf2PresetId, messageId, attribute],
  () => {
    if (settleTimer) clearTimeout(settleTimer)
    settleTimer = setTimeout(() => {
      writeDraft(DRAFT_KEY, snapshot())
      if (isActive.value) setHashState('wasm', snapshot())
    }, 250)
  },
)

function onHashChange(): void {
  const shared = readHashState('wasm')
  if (shared) applyState(shared)
}

onMounted(() => {
  const shared = readHashState('wasm')
  if (shared) applyState(shared)
  else {
    const draft = readDraft<WasmState>(DRAFT_KEY)
    if (draft) applyState(draft)
  }
  window.addEventListener('hashchange', onHashChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', onHashChange)
  if (settleTimer) clearTimeout(settleTimer)
})

const copyFlash = ref<'link' | 'output' | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | null = null

function flashCopy(kind: 'link' | 'output'): void {
  copyFlash.value = kind
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => { copyFlash.value = null }, 1600)
}

async function copyLink(): Promise<void> {
  setHashState('wasm', snapshot())
  try {
    await navigator.clipboard.writeText(window.location.href)
    flashCopy('link')
  } catch {
    // Clipboard may be blocked; the address bar already carries the link.
  }
}

const outputText = computed(() => {
  if (format.value === 'cldr' || format.value === 'tools') return ''
  if (format.value === 'fluent') {
    const p = fluentState.value.probe
    if (p.error) return p.error
    return p.text ?? ''
  }
  if (mf2State.value.error) return mf2State.value.error
  return mf2State.value.text ?? ''
})

async function copyOutput(): Promise<void> {
  if (!outputText.value) return
  try {
    await navigator.clipboard.writeText(outputText.value)
    flashCopy('output')
  } catch {
    // ignore
  }
}

function downloadOutput(): void {
  if (!outputText.value) return
  downloadText('rhoella-wasm-output.txt', outputText.value)
}

function resetBench(): void {
  clearDraft(DRAFT_KEY)
  format.value = 'fluent'
  locale.value = 'en-US'
  varsText.value = DEFAULT_VARS
  fluentSource.value = DEFAULT_FLUENT
  mf2Source.value = DEFAULT_MF2
  fluentPresetId.value = ''
  mf2PresetId.value = ''
  messageId.value = 'hello'
  attribute.value = ''
}

function newBlank(): void {
  if (format.value === 'fluent') {
    fluentSource.value = ''
    fluentPresetId.value = ''
    messageId.value = ''
    attribute.value = ''
  } else {
    mf2Source.value = ''
    mf2PresetId.value = ''
  }
  varsText.value = '{}'
  setHashState('wasm', null)
}
</script>

<template>
  <div>
    <div class="flex flex-wrap gap-2" role="tablist" aria-label="Message format">
      <button
        type="button"
        role="tab"
        :aria-selected="format === 'fluent'"
        data-testid="tab-fluent"
        class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
        :class="format === 'fluent'
          ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
          : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
        @click="format = 'fluent'"
      >Fluent (FTL)</button>
      <button
        type="button"
        role="tab"
        :aria-selected="format === 'mf2'"
        data-testid="tab-mf2"
        class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
        :class="format === 'mf2'
          ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
          : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
        @click="format = 'mf2'"
      >MessageFormat 2 (MF2)</button>
      <button
        type="button"
        role="tab"
        :aria-selected="format === 'cldr'"
        data-testid="tab-cldr"
        class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
        :class="format === 'cldr'
          ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
          : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
        @click="format = 'cldr'"
      >CLDR (wasm)</button>
      <button
        type="button"
        role="tab"
        :aria-selected="format === 'tools'"
        data-testid="tab-tools"
        class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
        :class="format === 'tools'
          ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
          : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
        @click="format = 'tools'"
      >Text tools (wasm)</button>
    </div>

    <p v-if="loading" class="mt-4 text-sm text-graphite dark:text-graphite-dark">Loading the wasm engine…</p>
    <p v-else-if="loadError" class="mt-4 text-sm tok-sandbar">The wasm engine failed to load: {{ loadError }}</p>

    <div v-else-if="format === 'cldr'" class="mt-4">
      <WasmCldrBench :wasm="wasm" :ready="cldrAttached" :error="cldrError" />
    </div>

    <div v-else-if="format === 'tools'" class="mt-4">
      <WasmTools :wasm="wasm" :loader="cldrLoader" :error="cldrError" />
    </div>

    <div v-else class="mt-4">
      <!-- Presets + the craft toolbar -->
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div v-if="format === 'fluent'" class="flex flex-wrap items-center gap-2" data-testid="wasm-presets">
          <button
            v-for="p in BENCH_PRESETS"
            :key="p.id"
            type="button"
            @click="loadFluentPreset(p)"
            class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
            :class="fluentPresetId === p.id
              ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
              : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
          >{{ p.label }}</button>
        </div>
        <div v-else class="flex flex-wrap items-center gap-2" data-testid="wasm-presets">
          <button
            v-for="p in MF2_PRESETS"
            :key="p.id"
            type="button"
            @click="loadMf2Preset(p)"
            class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
            :class="mf2PresetId === p.id
              ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
              : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
          >{{ p.label }}</button>
        </div>
        <div class="flex flex-wrap items-center gap-2" data-testid="bench-actions">
          <button type="button" class="bench-action" data-testid="copy-link" @click="copyLink">{{ copyFlash === 'link' ? 'Link copied' : 'Copy link' }}</button>
          <button type="button" class="bench-action" data-testid="copy-output" :disabled="!outputText" @click="copyOutput">{{ copyFlash === 'output' ? 'Copied' : 'Copy output' }}</button>
          <button type="button" class="bench-action" data-testid="download-output" :disabled="!outputText" @click="downloadOutput">Download output</button>
          <button type="button" class="bench-action" data-testid="reset" @click="resetBench">Reset</button>
          <button type="button" class="bench-action" data-testid="new-blank" @click="newBlank">New blank</button>
          <button type="button" class="bench-action" data-testid="open-file" @click="openFile">Open file…</button>
          <input ref="fileInput" type="file" accept=".ftl,.txt,text/plain" class="hidden" data-testid="file-input" @change="onFileChosen" />
        </div>
      </div>
      <p v-if="activePresetDescription" class="mt-2 text-sm text-graphite dark:text-graphite-dark leading-relaxed">
        {{ activePresetDescription }}
      </p>

      <div class="mt-4 grid gap-6 lg:grid-cols-2">
        <div class="space-y-4">
          <label class="block">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">
              {{ format === 'fluent' ? 'FTL resource' : 'MF2 message' }}
            </span>
            <FtlEditor
              v-if="format === 'fluent'"
              v-model="fluentSource"
              :catalog="catalog"
              :keys="argsKeys"
              label="FTL resource source"
              testid="wasm-fluent-source"
              editor-testid="wasm-editor"
              height="h-[18rem]"
              :marked-lines="markedLines"
              @run="copyOutput"
            />
            <textarea
              v-else
              v-model="mf2Source"
              spellcheck="false"
              rows="10"
              aria-label="MF2 message source"
              class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="wasm-mf2-source"
            ></textarea>
          </label>

          <div class="flex flex-wrap gap-4">
            <label class="block grow min-w-56">
              <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Arguments (JSON)</span>
              <textarea
                v-model="varsText"
                spellcheck="false"
                rows="3"
                aria-label="Named arguments as JSON"
                class="ftl mt-2 w-full p-3 resize-y outline-none focus:border-current dark:focus:border-current-dark"
                data-testid="wasm-vars"
              ></textarea>
            </label>
            <label class="block w-36">
              <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Locale</span>
              <input
                v-model="locale"
                spellcheck="false"
                class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
                data-testid="wasm-locale"
              />
            </label>
          </div>
          <p v-if="varsParse.error" class="text-xs tok-sandbar">The arguments are not usable: {{ varsParse.error }}</p>
          <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed" data-testid="wasm-cldr-status">
            <template v-if="cldrAttached">
              The sealed CLDR demo subset is attached to the wasm engine — the
              <code>rhoella/wasm-cldr</code> loader fetched each artifact the demo locales need,
              verified its SHA-256 against the manifest seal with WebCrypto and registered it
              (<code>set_cldr_manifest</code> + <code>add_cldr_artifact</code>) — numeric plural
              selects and MF2 <code>:number</code> format against the data; the CLDR tab runs the
              wasm CLDR exports over it.
            </template>
            <template v-else-if="cldrError">
              <span class="tok-sandbar">The CLDR demo subset failed to attach: {{ cldrError }}</span>
            </template>
            <template v-else>Loading the CLDR demo subset…</template>
          </p>
        </div>

        <div class="space-y-4">
          <template v-if="format === 'fluent'">
            <div>
              <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Probe — one format call</span>
              <div class="mt-2 flex flex-wrap gap-3">
                <label class="block grow min-w-40">
                  <span class="font-mono text-[10px] uppercase tracking-wider text-graphite dark:text-graphite-dark">Message</span>
                  <select
                    v-model="messageId"
                    class="ftl mt-1 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
                    data-testid="wasm-message-picker"
                  >
                    <optgroup v-if="messageOptions.messages.length" label="Messages">
                      <option v-for="m in messageOptions.messages" :key="m.id" :value="m.id">{{ m.id }}</option>
                    </optgroup>
                    <optgroup v-if="messageOptions.terms.length" label="Terms">
                      <option v-for="m in messageOptions.terms" :key="m.id" :value="m.id">{{ m.id }}</option>
                    </optgroup>
                  </select>
                </label>
                <label class="block">
                  <span class="font-mono text-[10px] uppercase tracking-wider text-graphite dark:text-graphite-dark">Attribute</span>
                  <select
                    v-model="attribute"
                    class="ftl mt-1 w-40 px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
                    data-testid="wasm-attribute-picker"
                  >
                    <option value="">(value)</option>
                    <option v-for="a in attributeOptions" :key="a" :value="a">.{{ a }}</option>
                  </select>
                </label>
              </div>
              <div class="ftl mt-2 p-4 min-h-20 whitespace-pre-wrap break-words" aria-live="polite" data-testid="wasm-probe-output">
                <template v-if="fluentState.fatal"><span class="tok-sandbar">{{ fluentState.fatal }}</span></template>
                <template v-else-if="fluentState.probe.error"><span class="tok-sandbar">{{ fluentState.probe.error }}</span></template>
                <template v-else-if="fluentState.probe.text !== undefined">
                  {{ fluentState.probe.text }}
                  <span v-if="fluentState.probe.fallback" class="tok-sandbar font-mono text-[10px] uppercase tracking-wider"> · contains fallback forms</span>
                </template>
                <template v-else><span class="tok-graphite">—</span></template>
              </div>
            </div>

            <div>
              <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Resolved messages</span>
              <div class="ftl mt-2 p-4 space-y-2 text-sm" data-testid="wasm-fluent-output">
                <template v-if="fluentState.fatal">
                  <p class="tok-sandbar">{{ fluentState.fatal }}</p>
                </template>
                <template v-else-if="fluentState.rows.length === 0">
                  <p class="tok-graphite">— no messages in the resource —</p>
                </template>
                <div v-for="row in fluentState.rows" :key="row.id" class="flex items-start gap-3">
                  <button
                    type="button"
                    class="shrink-0 font-mono text-xs pt-0.5 text-left transition-colors"
                    :class="row.id === messageId
                      ? 'text-current dark:text-current-dark'
                      : 'text-graphite dark:text-graphite-dark hover:text-current dark:hover:text-current-dark'"
                    @click="selectRow(row.id)"
                  >{{ row.id }}</button>
                  <div class="grow min-w-0 break-words">
                    <span v-if="row.error" class="tok-sandbar">{{ row.error }}</span>
                    <span v-else>{{ row.text ?? '∅' }}</span>
                  </div>
                  <div class="shrink-0 flex flex-col items-end gap-1">
                    <button
                      v-for="a in row.attrs"
                      :key="a"
                      type="button"
                      class="tok-graphite hover:text-current dark:hover:text-current-dark font-mono text-[10px] transition-colors"
                      @click="selectRow(row.id, a)"
                    >.{{ a }}</button>
                  </div>
                </div>
              </div>
            </div>
            <div v-if="fluentState.diagnostics.length">
              <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Parser diagnostics</span>
              <div class="ftl mt-2 p-4 text-xs space-y-1" data-testid="wasm-fluent-diagnostics">
                <p v-for="(d, i) in fluentState.diagnostics" :key="i">
                  <span class="tok-sandbar">{{ d.type }}</span>: {{ d.desc }}
                </p>
              </div>
            </div>
          </template>
          <template v-else>
            <div>
              <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Formatted message</span>
              <div class="ftl mt-2 p-4 min-h-20 whitespace-pre-wrap break-words text-sm" aria-live="polite" data-testid="wasm-mf2-output">
                <span v-if="mf2State.error" class="tok-sandbar">{{ mf2State.error }}</span>
                <span v-else-if="mf2State.text !== null">{{ mf2State.text }}</span>
                <span v-else class="tok-graphite">—</span>
              </div>
            </div>
            <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
              The full specification: simple and complex messages, <code>.input</code> / <code>.local</code>
              declarations, <code>.match</code> selection, placeholders (<code>{ $var }</code>, <code>{ |quoted| }</code>,
              number literals, <code>{ $var :fn opt=val }</code>), markup and the default registry
              (<code>:string</code>, <code>:number</code>, <code>:integer</code>, <code>:percent</code>, <code>:currency</code>,
              <code>:date</code>, <code>:spellout</code>, <code>:ordinal</code>, …), with the Default Bidi Strategy’s
              isolates around string results.
              The bench attaches the sealed CLDR demo subset through <code>set_cldr_manifest</code> /
              <code>add_cldr_artifact</code>, so <code>:number</code>, <code>:spellout</code> and
              <code>:ordinal</code> format against the data in wasm too.
            </p>
          </template>
          <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
            This bench runs <code>rhoella/wasm</code>: the compiled Rust core of rhoella (the
            wasm-bindgen build in <code>rhoella-ts</code> <code>crates/wasm</code>, shipped inside
            the <code>rhoella</code> package), the same
            engine the native bindings and the four runtimes carry.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
