<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

/*
 * The wasm bench: the compiled Rust core (rhoella/wasm, rhoella/rhoella#266)
 * running in the page — Fluent bundles through WasmBundle and MessageFormat 2
 * (the v1 core subset) through mf2_format. The module is loaded lazily on
 * mount; the source is the same engine the native bindings call.
 */

interface WasmBundle {
  add_resource(source: string): void
  format(id: string, attribute?: string | null, vars?: Record<string, string> | null): string | undefined
  has_message(id: string): boolean
  errors(): Array<{ type?: string; desc?: string }>
  free(): void
}

interface WasmModule {
  default: () => Promise<unknown>
  WasmBundle: new (locale?: string | null) => WasmBundle
  mf2_format(source: string, params?: Record<string, string> | null, locale?: string | null): string
}

type Format = 'fluent' | 'mf2'

const wasm = ref<WasmModule | null>(null)
const loading = ref(true)
const loadError = ref<string | null>(null)

onMounted(async () => {
  try {
    const mod = (await import('../wasm/rhoella-wasm/rhoella_wasm.js')) as unknown as WasmModule
    await mod.default()
    wasm.value = mod
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
})

const format = ref<Format>('fluent')
const locale = ref('en-US')
const varsText = ref('{ "name": "world" }')

const fluentSource = ref([
  'hello = Hello, { $name }!',
  'shared = This message is shared, { $name }.',
  'label = A label with { $name } and text.',
].join('\n') + '\n')

const mf2Source = ref('.local $name = {|world|} {{Hello, {$name}!}}')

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

const ID_LINE = /^(-?[A-Za-z][A-Za-z0-9_-]*)[ \t]*=[ \t]?/

interface FluentRow {
  id: string
  text: string | null
  error: string | null
}

interface FluentState {
  rows: FluentRow[]
  diagnostics: Array<{ type: string; desc: string }>
  fatal: string | null
}

const fluentState = computed<FluentState>(() => {
  const mod = wasm.value
  const vars = varsParse.value.map
  if (!mod || vars === null) return { rows: [], diagnostics: [], fatal: null }

  const seen = new Set<string>()
  const ids: string[] = []
  for (const line of fluentSource.value.split('\n')) {
    const m = ID_LINE.exec(line)
    if (m && !seen.has(m[1]!)) {
      seen.add(m[1]!)
      ids.push(m[1]!)
    }
  }

  let bundle: WasmBundle
  try {
    bundle = new mod.WasmBundle(locale.value || undefined)
    bundle.add_resource(fluentSource.value)
  } catch (e) {
    return { rows: [], diagnostics: [], fatal: e instanceof Error ? e.message : String(e) }
  }
  try {
    const diagnostics = bundle
      .errors()
      .map((r) => ({ type: String(r.type ?? ''), desc: String(r.desc ?? '') }))
    const rows: FluentRow[] = ids
      .filter((id) => bundle.has_message(id))
      .map((id) => {
        try {
          return { id, text: bundle.format(id, null, vars) ?? null, error: null }
        } catch (e) {
          return { id, text: null, error: e instanceof Error ? e.message : String(e) }
        }
      })
    return { rows, diagnostics, fatal: null }
  } finally {
    bundle.free()
  }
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
    </div>

    <p v-if="loading" class="mt-4 text-sm text-graphite dark:text-graphite-dark">Loading the wasm engine…</p>
    <p v-else-if="loadError" class="mt-4 text-sm tok-sandbar">The wasm engine failed to load: {{ loadError }}</p>

    <div v-else class="mt-4 grid gap-6 lg:grid-cols-2">
      <div class="space-y-4">
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">
            {{ format === 'fluent' ? 'FTL resource' : 'MF2 message' }}
          </span>
          <textarea
            v-if="format === 'fluent'"
            v-model="fluentSource"
            spellcheck="false"
            rows="10"
            aria-label="FTL resource source"
            class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="wasm-fluent-source"
          ></textarea>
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
      </div>

      <div class="space-y-4">
        <template v-if="format === 'fluent'">
          <div>
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Resolved messages</span>
            <div class="ftl mt-2 p-4 space-y-2 text-sm" data-testid="wasm-fluent-output">
              <template v-if="fluentState.fatal">
                <p class="tok-sandbar">{{ fluentState.fatal }}</p>
              </template>
              <template v-else-if="fluentState.rows.length === 0">
                <p class="tok-graphite">— no messages in the resource —</p>
              </template>
              <p v-for="row in fluentState.rows" :key="row.id" class="break-words">
                <span class="text-graphite dark:text-graphite-dark">{{ row.id }}</span>
                <span class="text-graphite dark:text-graphite-dark"> → </span>
                <span v-if="row.error" class="tok-sandbar">{{ row.error }}</span>
                <span v-else>{{ row.text ?? '∅' }}</span>
              </p>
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
            The v1 core subset: simple and complex messages, <code>.input</code> / <code>.local</code>
            declarations, placeholders (<code>{ $var }</code>, <code>{ |quoted| }</code>, number literals,
            <code>{ $var :fn opt=val }</code>) and the mapped registry. No <code>.match</code> selection,
            no <code>:currency</code>/<code>:date</code>/<code>:time</code>.
            The wasm module carries the core engine only — no CLDR data package — so a
            <code>:number</code> call falls back to the placeholder source.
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
</template>
