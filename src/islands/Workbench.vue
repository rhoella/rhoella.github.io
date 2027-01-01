<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Playground from './Playground.vue'
import Mf2Bench from './Mf2Bench.vue'
import CstBench from './CstBench.vue'
import LocaleBench from './LocaleBench.vue'
import WasmPlayground from './WasmPlayground.vue'
import { loadDemoCldr } from '../lib/cldr-demo'

/*
 * The playground's syntax chooser: each syntax drives its own bench —
 * the editor, the presets, the output model and the spec link change
 * with the tab. The selection is addressable through the URL fragment
 * (#ftl, #mf2, #cst, #locale, #wasm) and the visited benches keep their
 * state (<KeepAlive>).
 */

type SyntaxId = 'ftl' | 'mf2' | 'cst' | 'locale' | 'wasm'

const SYNTAXES: Array<{ id: SyntaxId; label: string; blurb: string }> = [
  {
    id: 'ftl',
    label: 'Fluent (FTL)',
    blurb: 'A complete FTL resource: presets, live highlighting, the arguments bag, a probe for one format call and the catalog resolving every message — through the pure rhoella engine.',
  },
  {
    id: 'mf2',
    label: 'MessageFormat 2 (MF2)',
    blurb: 'The full MessageFormat 2: one message, its arguments and locale, formatted live (presets from the 182-case oracle).',
  },
  {
    id: 'cst',
    label: 'CST inspector',
    blurb: 'The lossless concrete syntax tree of an FTL resource — entries with kinds, code-point spans, lines, attributes — and the span-carrying diagnostics.',
  },
  {
    id: 'locale',
    label: 'Locale API (CLDR)',
    blurb: 'The CLDR locale surfaces — plural categories and ranges, lists, spellouts, ordinals, date patterns, week data, units, display names, currencies, relative dates, locale canonicalization — over a demo subset of the sealed rhoella-cldr package.',
  },
  {
    id: 'wasm',
    label: 'WebAssembly core',
    blurb: 'rhoella/wasm — the Rust core compiled to WebAssembly, shipped inside the rhoella package: WasmBundle (Fluent), mf2_format (MF2), the CLDR locale exports and the text tools (segmentation, transliteration, unit conversion), with the sealed CLDR demo subset fetched and seal-verified by the rhoella/wasm-cldr loader.',
  },
]

const COMPONENTS = {
  ftl: Playground,
  mf2: Mf2Bench,
  cst: CstBench,
  locale: LocaleBench,
  wasm: WasmPlayground,
} as const

const active = ref<SyntaxId>('ftl')
const current = computed(() => COMPONENTS[active.value])
const activeInfo = computed(() => SYNTAXES.find((s) => s.id === active.value) ?? SYNTAXES[0]!)

function readHash(): SyntaxId | null {
  // A bare #<syntax> selects the tab; #<syntax>~<payload> carries the
  // bench's shared state (see lib/share-state.ts).
  const id = window.location.hash.replace(/^#/, '').split('~')[0]
  return SYNTAXES.some((s) => s.id === id) ? (id as SyntaxId) : null
}

function onHashChange(): void {
  const id = readHash()
  if (id) active.value = id
}

onMounted(() => {
  const id = readHash()
  if (id) active.value = id
  window.addEventListener('hashchange', onHashChange)
  // Attach the CLDR demo subset once for every bench: the FTL select
  // plural categories and the MF2 :number function both read it.
  loadDemoCldr().catch(() => {})
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', onHashChange)
})

function select(id: SyntaxId): void {
  active.value = id
  const token = window.location.hash.replace(/^#/, '').split('~')[0]
  if (token !== id) {
    history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${id}`)
  }
}

function onKeydown(event: KeyboardEvent, index: number): void {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  let next = index
  if (event.key === 'ArrowRight') next = (index + 1) % SYNTAXES.length
  if (event.key === 'ArrowLeft') next = (index - 1 + SYNTAXES.length) % SYNTAXES.length
  if (event.key === 'Home') next = 0
  if (event.key === 'End') next = SYNTAXES.length - 1
  const target = SYNTAXES[next]!
  select(target.id)
  document.getElementById(`tab-${target.id}`)?.focus()
}
</script>

<template>
  <div>
    <div class="flex flex-wrap gap-2" role="tablist" aria-label="Syntax">
      <button
        v-for="(s, i) in SYNTAXES"
        :id="`tab-${s.id}`"
        :key="s.id"
        type="button"
        role="tab"
        :aria-selected="active === s.id"
        :aria-controls="`panel-${s.id}`"
        :tabindex="active === s.id ? 0 : -1"
        data-testid="syntax-chooser"
        class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
        :class="active === s.id
          ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
          : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
        @click="select(s.id)"
        @keydown="onKeydown($event, i)"
      >{{ s.label }}</button>
    </div>

    <p class="mt-2 text-sm text-graphite dark:text-graphite-dark leading-relaxed">{{ activeInfo.blurb }}</p>

    <div
      :id="`panel-${active}`"
      role="tabpanel"
      :aria-labelledby="`tab-${active}`"
      class="mt-4"
      :data-testid="`panel-${active}`"
    >
      <KeepAlive>
        <component :is="current" />
      </KeepAlive>
    </div>
  </div>
</template>
