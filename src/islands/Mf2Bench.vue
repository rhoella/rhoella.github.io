<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import { mf2Format } from '../lib/rhoella-engine'
import { MF2_PRESETS } from '../lib/mf2-presets'
import { clearDraft, readDraft, readHashState, setHashState, writeDraft } from '../lib/share-state'

/*
 * The MessageFormat 2 bench: one message, its arguments and locale,
 * formatted through the pure rhoella engine (mf2Format). The presets
 * come from the 182-case MF2 oracle. Number formatting (:number) uses
 * the sealed CLDR data once the Locale API tab has attached it.
 */

const first = MF2_PRESETS[0]!

const presetId = ref(first.id)
const source = ref(first.source)
const argsText = ref(first.args)
const locale = ref('en-US')

const activePreset = computed(() => MF2_PRESETS.find((p) => p.id === presetId.value))

const argsParse = computed<{ params: Record<string, unknown> | null; error: string | null }>(() => {
  const text = argsText.value.trim()
  if (text === '') return { params: {}, error: null }
  try {
    const value: unknown = JSON.parse(text)
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return { params: null, error: 'The arguments must be a JSON object of named variables.' }
    }
    return { params: value as Record<string, unknown>, error: null }
  } catch (e) {
    return { params: null, error: e instanceof Error ? e.message : String(e) }
  }
})

const result = computed<{ text: string | null; error: string | null }>(() => {
  const params = argsParse.value.params
  if (params === null) return { text: null, error: null }
  try {
    return { text: mf2Format(source.value, params, locale.value || 'en-US'), error: null }
  } catch (e) {
    return { text: null, error: e instanceof Error ? e.message : String(e) }
  }
})

function loadPreset(p: (typeof MF2_PRESETS)[number]): void {
  presetId.value = p.id
  source.value = p.source
  argsText.value = p.args
}

// ---------------------------------------------------- state, drafts, links

interface Mf2State {
  source: string
  args: string
  locale: string
  presetId: string
}

const DRAFT_KEY = 'mf2'

const snapshot = (): Mf2State => ({
  source: source.value,
  args: argsText.value,
  locale: locale.value,
  presetId: presetId.value,
})

function applyState(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const s = raw as Record<string, unknown>
  if (typeof s.source !== 'string' || typeof s.args !== 'string') return false
  source.value = s.source
  argsText.value = s.args
  locale.value = typeof s.locale === 'string' && s.locale !== '' ? s.locale : 'en-US'
  presetId.value = typeof s.presetId === 'string' ? s.presetId : ''
  return true
}

const isActive = ref(true)
onActivated(() => { isActive.value = true })
onDeactivated(() => { isActive.value = false })

let settleTimer: ReturnType<typeof setTimeout> | null = null

watch([source, argsText, locale, presetId], () => {
  if (settleTimer) clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    writeDraft(DRAFT_KEY, snapshot())
    if (isActive.value) setHashState('mf2', snapshot())
  }, 250)
})

function onHashChange(): void {
  const shared = readHashState('mf2')
  if (shared) applyState(shared)
}

onMounted(() => {
  const shared = readHashState('mf2')
  if (shared) applyState(shared)
  else {
    const draft = readDraft<Mf2State>(DRAFT_KEY)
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
  setHashState('mf2', snapshot())
  try {
    await navigator.clipboard.writeText(window.location.href)
    flashCopy('link')
  } catch {
    // Clipboard may be blocked; the address bar already carries the link.
  }
}

const outputText = computed(() => {
  if (result.value.error) return result.value.error
  return result.value.text ?? ''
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

function resetBench(): void {
  clearDraft(DRAFT_KEY)
  locale.value = 'en-US'
  loadPreset(first)
}

function newBlank(): void {
  presetId.value = ''
  source.value = ''
  argsText.value = '{}'
  setHashState('mf2', null)
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2" data-testid="mf2-presets">
        <button
          v-for="p in MF2_PRESETS"
          :key="p.id"
          type="button"
          @click="loadPreset(p)"
          class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
          :class="presetId === p.id
            ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
            : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
        >{{ p.label }}</button>
      </div>
      <div class="flex flex-wrap items-center gap-2" data-testid="bench-actions">
        <button type="button" class="bench-action" data-testid="copy-link" @click="copyLink">{{ copyFlash === 'link' ? 'Link copied' : 'Copy link' }}</button>
        <button type="button" class="bench-action" data-testid="copy-output" :disabled="!outputText" @click="copyOutput">{{ copyFlash === 'output' ? 'Copied' : 'Copy output' }}</button>
        <button type="button" class="bench-action" data-testid="reset" @click="resetBench">Reset</button>
        <button type="button" class="bench-action" data-testid="new-blank" @click="newBlank">New blank</button>
      </div>
    </div>
    <p v-if="activePreset" class="mt-2 text-sm text-graphite dark:text-graphite-dark leading-relaxed">
      {{ activePreset.description }}
    </p>

    <div class="mt-6 grid gap-6 lg:grid-cols-2">
      <div class="space-y-4">
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">MF2 message</span>
          <textarea
            v-model="source"
            spellcheck="false"
            rows="10"
            aria-label="MF2 message source"
            class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="mf2-source"
          ></textarea>
        </label>
        <div class="flex flex-wrap gap-4">
          <label class="block grow min-w-56">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Arguments (JSON)</span>
            <textarea
              v-model="argsText"
              spellcheck="false"
              rows="4"
              aria-label="Named arguments as JSON"
              class="ftl mt-2 w-full p-3 resize-y outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="mf2-vars"
            ></textarea>
          </label>
          <label class="block w-36">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Locale</span>
            <input
              v-model="locale"
              spellcheck="false"
              class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="mf2-locale"
            />
          </label>
        </div>
        <p v-if="argsParse.error" class="text-xs tok-sandbar">The arguments are not usable: {{ argsParse.error }}</p>
      </div>

      <div class="space-y-4">
        <div>
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Formatted message</span>
          <div class="ftl mt-2 p-4 min-h-20 whitespace-pre-wrap break-words text-sm" aria-live="polite" data-testid="mf2-output">
            <span v-if="result.error" class="tok-sandbar">{{ result.error }}</span>
            <span v-else-if="result.text !== null">{{ result.text }}</span>
            <span v-else class="tok-graphite">—</span>
          </div>
        </div>
        <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
          The full specification: simple and complex messages, <code>.input</code> / <code>.local</code>
          declarations, <code>.match</code> selection, placeholders (<code>{ $var }</code>, <code>{ |quoted| }</code>,
          number literals, <code>{ $var :fn opt=val }</code>), markup and the default registry
          (<code>:string</code>, <code>:number</code>, <code>:integer</code>, <code>:percent</code>, <code>:currency</code>,
          <code>:date</code>, <code>:spellout</code>, <code>:ordinal</code>, …), with the Default Bidi Strategy’s
          isolates around string results. <code>:number</code> formats through the sealed CLDR data once the
          <em>Locale API</em> tab has attached it; without it the engine’s built-in number defaults apply.
          <a href="https://github.com/rhoella/rhoella/blob/main/docs/messageformat2.md" class="text-current dark:text-current-dark hover:underline">Spec</a>.
        </p>
      </div>
    </div>
  </div>
</template>
