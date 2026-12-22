<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import FtlEditor from '../components/FtlEditor.vue'
import { Bundle, FluentError } from '../lib/rhoella-engine'
import type { Message } from '../lib/rhoella-engine'
import { BENCH_PRESETS } from '../lib/bench-presets'
import type { BenchPreset } from '../lib/bench-presets'
import { cldrDemoReady } from '../lib/cldr-demo'
import { FALLBACK_RE } from '../lib/highlight'
import { downloadText } from '../lib/editor'
import { declaredEntries as scanDeclaredEntries } from '../lib/ftl-diagnostics'
import { clearDraft, readDraft, readHashState, setHashState, writeDraft } from '../lib/share-state'

/*
 * The bench holds four panels: the resource editor with a live
 * highlight overlay, the arguments editor, the probe (one format call
 * with a message and an attribute) and the catalog table that resolves
 * every message at once. The engine is the vendored rhoella-ts core;
 * this island never modifies it.
 */

const first = BENCH_PRESETS[0]!

const presetId = ref(first.id)
const source = ref(typeof first.source === 'function' ? first.source() : first.source)
const argsText = ref(first.args)
const messageId = ref(first.focus)
const attribute = ref('')

const activePreset = computed(() => BENCH_PRESETS.find((p) => p.id === presetId.value))

// ------------------------------------------------------------- engine

const bundleState = computed<{ bundle: Bundle | null; error: string | null }>(() => {
  try {
    return { bundle: new Bundle().addResource(source.value), error: null }
  } catch (e) {
    return { bundle: null, error: e instanceof Error ? e.message : String(e) }
  }
})

const bundle = computed(() => bundleState.value.bundle)
const bundleError = computed(() => bundleState.value.error)

const messages = computed<Message[]>(() =>
  bundle.value ? [...bundle.value.messages.values()] : [])

const argsError = ref<string | null>(null)
const args = ref<Record<string, unknown> | null>(null)

watch(argsText, (text) => {
  try {
    const value: unknown = JSON.parse(text.trim() === '' ? '{}' : text)
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      args.value = value as Record<string, unknown>
      argsError.value = null
    } else {
      args.value = null
      argsError.value = 'The arguments must be a JSON object of named variables.'
    }
  } catch (e) {
    args.value = null
    argsError.value = e instanceof Error ? e.message : String(e)
  }
}, { immediate: true })

/** Selected attribute applies to a row only when the message defines it. */
const probeAttribute = (m: Message): string | undefined =>
  attribute.value && m.attributes[attribute.value] ? attribute.value : undefined

const probe = computed<{ text?: string; error?: string; fallback?: boolean }>(() => {
  const b = bundle.value
  if (!b || !messageId.value) return {}
  void cldrDemoReady.value
  const m = b.messages.get(messageId.value)
  if (!m) return {}
  try {
    const value = b.format(messageId.value, args.value ?? {}, probeAttribute(m))
    // An attributes-only message has no value: the engine returns null.
    const text = value ?? '∅'
    return { text, fallback: FALLBACK_RE.test(text) }
  } catch (e) {
    return { error: e instanceof FluentError ? e.message : String(e) }
  }
})

interface Row {
  id: string
  isTerm: boolean
  attrNames: string[]
  text: string
  error: string | null
  fallback: boolean
  chars: number
}

const rows = computed<Row[]>(() => {
  const b = bundle.value
  if (!b) return []
  void cldrDemoReady.value
  const out: Row[] = []
  for (const m of messages.value) {
    let text = ''
    let error: string | null = null
    try {
      // An attributes-only message has no value: the engine returns null.
      text = b.format(m.id, args.value ?? {}, probeAttribute(m)) ?? '∅'
    } catch (e) {
      error = e instanceof FluentError ? e.message : String(e)
    }
    out.push({
      id: m.id,
      isTerm: m.id.startsWith('-'),
      attrNames: Object.keys(m.attributes),
      text,
      error,
      fallback: error === null && FALLBACK_RE.test(text),
      chars: text.length,
    })
  }
  return out
})

const fallbackRows = computed(() => rows.value.filter((r) => r.fallback).length)
const errorRows = computed(() => rows.value.filter((r) => r.error).length)

/** Counts read correctly for every n: "1 row", "5 rows", "0 entries". */
const plural = (n: number, word: string): string => {
  const body = n === 1
    ? word
    : word.endsWith('y') ? `${word.slice(0, -1)}ies` : `${word}s`
  return `${n} ${body}`
}

const messageOptions = computed(() => ({
  messages: messages.value.filter((m) => !m.id.startsWith('-')),
  terms: messages.value.filter((m) => m.id.startsWith('-')),
}))

const attributeOptions = computed(() => {
  const m = bundle.value?.messages.get(messageId.value)
  return m ? Object.keys(m.attributes) : []
})

watch(messages, (list) => {
  const ids = list.map((m) => m.id)
  if (!ids.includes(messageId.value)) messageId.value = ids[0] ?? ''
  if (!attributeOptions.value.includes(attribute.value)) attribute.value = ''
})

function selectRow(id: string, attr?: string): void {
  messageId.value = id
  attribute.value = attr && attributeOptions.value.includes(attr) ? attr : ''
}

// ---------------------------------------------------------- diagnostics

const declaredEntries = computed(() => scanDeclaredEntries(source.value))

/** Entries the parser dropped as Junk: declared, but absent from the catalog. */
const junkEntries = computed(() => {
  const b = bundle.value
  if (!b) return []
  return declaredEntries.value.filter((d) => !b.messages.has(d.id))
})

/** Gutter marks: the lines whose declared entry was dropped as junk, and
 * the lines whose message resolution raised. */
const markedLines = computed(() => {
  const marks = new Set<number>()
  for (const j of junkEntries.value) marks.add(j.line)
  const lineOf = new Map(declaredEntries.value.map((d) => [d.id, d.line]))
  for (const r of rows.value) {
    if (r.error !== null) {
      const line = lineOf.get(r.id)
      if (line !== undefined) marks.add(line)
    }
  }
  return marks
})

// ---------------------------------------------------------- highlighter

const catalog = computed(() => {
  const map = new Map<string, Set<string>>()
  for (const m of messages.value) map.set(m.id, new Set(Object.keys(m.attributes)))
  return map
})

const argsKeys = computed(() => (args.value ? new Set(Object.keys(args.value)) : null))

const TRUNCATE = 300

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
  source.value = await file.text()
  presetId.value = ''
  attribute.value = ''
}

// ---------------------------------------------------- state, drafts, links

interface PlaygroundState {
  source: string
  args: string
  presetId: string
  messageId: string
  attribute: string
}

const DRAFT_KEY = 'ftl'

const snapshot = (): PlaygroundState => ({
  source: source.value,
  args: argsText.value,
  presetId: presetId.value,
  messageId: messageId.value,
  attribute: attribute.value,
})

function applyState(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const s = raw as Record<string, unknown>
  if (typeof s.source !== 'string' || typeof s.args !== 'string') return false
  source.value = s.source
  argsText.value = s.args
  presetId.value = typeof s.presetId === 'string' ? s.presetId : ''
  attribute.value = typeof s.attribute === 'string' ? s.attribute : ''
  messageId.value = typeof s.messageId === 'string' ? s.messageId : ''
  return true
}

const isActive = ref(true)
onActivated(() => { isActive.value = true })
onDeactivated(() => { isActive.value = false })

let settleTimer: ReturnType<typeof setTimeout> | null = null

/** Debounced: the draft always, the address bar only while this bench is
 * the visible one (a kept-alive bench must not rewrite another tab's
 * fragment). */
watch([source, argsText, presetId, messageId, attribute], () => {
  if (settleTimer) clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    writeDraft(DRAFT_KEY, snapshot())
    if (isActive.value) setHashState('ftl', snapshot())
  }, 250)
})

function onHashChange(): void {
  const shared = readHashState('ftl')
  if (shared) applyState(shared)
}

onMounted(() => {
  const shared = readHashState('ftl')
  if (shared) applyState(shared)
  else {
    const draft = readDraft<PlaygroundState>(DRAFT_KEY)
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
  setHashState('ftl', snapshot())
  try {
    await navigator.clipboard.writeText(window.location.href)
    flashCopy('link')
  } catch {
    // Clipboard may be blocked; the address bar already carries the link.
  }
}

const outputText = computed(() => {
  const p = probe.value
  if (p.error) return p.error
  return p.text ?? ''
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
  downloadText('rhoella-output.txt', outputText.value)
}

function loadPreset(p: BenchPreset): void {
  presetId.value = p.id
  source.value = typeof p.source === 'function' ? p.source() : p.source
  argsText.value = p.args
  messageId.value = p.focus
  attribute.value = ''
}

function resetBench(): void {
  clearDraft(DRAFT_KEY)
  loadPreset(first)
}

function newBlank(): void {
  presetId.value = ''
  source.value = ''
  argsText.value = '{}'
  messageId.value = ''
  attribute.value = ''
  setHashState('ftl', null)
}
</script>

<template>
  <div>
    <!-- Presets + the craft toolbar -->
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2" data-testid="presets">
        <button
          v-for="p in BENCH_PRESETS"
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
        <button type="button" class="bench-action" data-testid="download-output" :disabled="!outputText" @click="downloadOutput">Download output</button>
        <button type="button" class="bench-action" data-testid="reset" @click="resetBench">Reset</button>
        <button type="button" class="bench-action" data-testid="new-blank" @click="newBlank">New blank</button>
        <button type="button" class="bench-action" data-testid="open-file" @click="openFile">Open file…</button>
        <input ref="fileInput" type="file" accept=".ftl,.txt,text/plain" class="hidden" data-testid="file-input" @change="onFileChosen" />
      </div>
    </div>
    <p v-if="activePreset" class="mt-2 text-sm text-graphite dark:text-graphite-dark leading-relaxed">
      {{ activePreset.description }}
    </p>

    <div class="mt-6 grid gap-6 lg:grid-cols-2">
      <!-- Left column: resource + arguments -->
      <div class="space-y-4">
        <div>
          <label class="block">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">FTL resource</span>
            <FtlEditor
              v-model="source"
              :catalog="catalog"
              :keys="argsKeys"
              label="FTL resource source"
              editor-testid="editor"
              :marked-lines="markedLines"
              @run="copyOutput"
            />
          </label>
          <p class="mt-2 text-xs text-graphite dark:text-graphite-dark leading-relaxed">
            The parser is total, which means it never raises on a
            resource. An entry whose pattern fails to parse is dropped as
            junk, lines outside any entry are consumed in silence, and
            the diagnostics panel reports which declared entries the
            parser dropped. In the highlight view the current carries a
            resolving placeable, the sandbar marks a construct the engine
            will fall back on, and graphite carries comments; the gutter
            marks in sandbar the lines whose entry was dropped or whose
            resolution raised. Tab inserts two spaces — ⌘/Ctrl+Tab moves
            focus out, and ⌘/Ctrl+Enter copies the probe output.
          </p>
        </div>

        <div>
          <label class="block">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Arguments — named variables (JSON)</span>
            <textarea
              v-model="argsText"
              spellcheck="false"
              rows="4"
              aria-label="Named arguments as JSON"
              class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
              data-testid="args"
            ></textarea>
          </label>
          <p class="mt-2 text-xs text-graphite dark:text-graphite-dark leading-relaxed">
            <span v-if="argsError" class="tok-sandbar">The arguments are not usable: {{ argsError }}</span>
            <template v-else>
              The object supplies the named variables of every format
              call, and it currently carries
              {{ plural(Object.keys(args ?? {}).length, 'variable') }}.
              A null value behaves like an absent variable and falls back
              to its source form.
            </template>
          </p>
        </div>
      </div>

      <!-- Right column: probe, diagnostics, catalog -->
      <div class="space-y-4">
        <div>
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Probe — one format call</span>
          <div class="mt-2 flex flex-wrap gap-3">
            <label class="block grow min-w-40">
              <span class="font-mono text-[10px] uppercase tracking-wider text-graphite dark:text-graphite-dark">Message</span>
              <select
                v-model="messageId"
                class="ftl mt-1 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
                data-testid="message-picker"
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
                data-testid="attribute-picker"
              >
                <option value="">(value)</option>
                <option v-for="a in attributeOptions" :key="a" :value="a">.{{ a }}</option>
              </select>
            </label>
          </div>
          <div class="ftl mt-2 p-4 min-h-20 whitespace-pre-wrap break-words" aria-live="polite" data-testid="probe-output">
            <template v-if="probe.error"><span class="tok-sandbar">{{ probe.error }}</span></template>
            <template v-else-if="probe.text !== undefined">
              {{ probe.text }}
              <span v-if="probe.fallback" class="tok-sandbar font-mono text-[10px] uppercase tracking-wider"> · contains fallback forms</span>
            </template>
            <template v-else><span class="tok-graphite">—</span></template>
          </div>
        </div>

        <div>
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Diagnostics</span>
          <div class="ftl mt-2 px-4 py-3 text-xs leading-relaxed space-y-1.5" data-testid="diagnostics">
            <p v-if="bundleError" class="tok-sandbar">
              The engine could not build a bundle: {{ bundleError }}
            </p>
            <p>
              The parser accepted {{ plural(messages.length, 'entry') }}
              of {{ declaredEntries.length }} declared, dropped
              {{ plural(junkEntries.length, 'entry') }} as junk, found
              {{ plural(fallbackRows, 'row') }} carrying fallback forms,
              and caught {{ plural(errorRows, 'row') }} raising
              ResolutionError.
            </p>
            <p v-for="j in junkEntries" :key="j.id" class="tok-sandbar">
              Line {{ j.line }}: the entry
              <span class="font-mono">{{ j.id }}</span> is junk, and the parser dropped it.
            </p>
            <p class="text-graphite dark:text-graphite-dark">
              A parse error would appear here with its exact message; the
              vendored parser recovers instead and drops the broken
              entry, so this panel reports the dropped entries by name.
            </p>
          </div>
        </div>

        <div>
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Catalog — every message resolved</span>
          <div class="ftl mt-2 max-h-96 overflow-y-auto" data-testid="catalog-table">
            <div
              v-for="row in rows"
              :key="row.id"
              class="flex items-start gap-3 px-3 py-2 border-b border-rule dark:border-rule-dark last:border-b-0"
            >
              <button
                type="button"
                @click="selectRow(row.id)"
                class="shrink-0 font-mono text-xs pt-0.5 text-left transition-colors"
                :class="row.id === messageId
                  ? 'text-current dark:text-current-dark'
                  : 'text-ink dark:text-ink-dark hover:text-current dark:hover:text-current-dark'"
              >{{ row.id }}</button>
              <div class="grow min-w-0 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
                <template v-if="row.error"><span class="tok-sandbar">{{ row.error }}</span></template>
                <template v-else>
                  {{ row.text.length > TRUNCATE ? row.text.slice(0, TRUNCATE) : row.text }}<span
                    v-if="row.chars > TRUNCATE"
                    class="tok-graphite"
                  > … ({{ row.chars }} characters)</span>
                </template>
              </div>
              <div class="shrink-0 flex flex-col items-end gap-1 pt-0.5">
                <span v-if="row.fallback" class="tok-sandbar font-mono text-[10px] uppercase tracking-wider">fallback</span>
                <button
                  v-for="a in row.attrNames"
                  :key="a"
                  type="button"
                  @click="selectRow(row.id, a)"
                  class="tok-graphite hover:text-current dark:hover:text-current-dark font-mono text-[10px] transition-colors"
                >.{{ a }}</button>
              </div>
            </div>
            <p v-if="rows.length === 0" class="px-4 py-3 text-xs" data-testid="catalog-empty">
              <span v-if="bundleError" class="tok-sandbar">The engine could not build a bundle: {{ bundleError }}</span>
              <span v-else-if="source.trim() === ''" class="tok-graphite">The resource is empty — write an entry like <code class="font-mono">hello = Hello, {$name}!</code></span>
              <span v-else class="tok-graphite">The catalog is empty, because the parser dropped every entry of this resource as junk.</span>
            </p>
          </div>
          <p class="mt-2 text-xs text-graphite dark:text-graphite-dark leading-relaxed">
            Each row applies the selected attribute when the message
            defines it and the message value otherwise, always with the
            current arguments. Sandbar marks a source-form fallback, an
            inline sandbar line reports the exact ResolutionError, and a
            row button or an attribute chip moves the selection into the
            probe.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
