<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import { cstParse, cstDiagnostics } from '../lib/rhoella-engine'
import { clearDraft, readDraft, readHashState, setHashState, writeDraft } from '../lib/share-state'

/*
 * The CST inspector: cstParse(source) is a lossless, span-carrying CST
 * (comments, blanks, message entries with ids and attribute spans,
 * junk) and cstDiagnostics(source) the parser's error records with
 * line/column/span — the editor-tooling surface of rhoella#271.
 */

type CstEntry = ReturnType<typeof cstParse>[number]
type CstDiagnostic = ReturnType<typeof cstDiagnostics>[number]

const SAMPLE = [
  '# A comment is an entry; so is a blank line.',
  'hello = Hello, { $name }!',
  '  .short = Hi',
  '',
  '??? junk line',
].join('\n')

const source = ref(SAMPLE)
const entries = computed<CstEntry[]>(() => cstParse(source.value))
const diagnostics = computed<CstDiagnostic[]>(() => cstDiagnostics(source.value))
const counts = computed<Record<string, number>>(() => {
  const out: Record<string, number> = {}
  for (const entry of entries.value) out[entry.kind] = (out[entry.kind] ?? 0) + 1
  return out
})

function excerpt(text: string): string {
  const flat = text.replace(/\n/g, '↵').replace(/\t/g, '→')
  return flat.length > 48 ? `${flat.slice(0, 48)}…` : flat
}

// ---------------------------------------------------- state, drafts, links

interface CstState {
  source: string
}

const DRAFT_KEY = 'cst'

const snapshot = (): CstState => ({ source: source.value })

function applyState(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const s = raw as Record<string, unknown>
  if (typeof s.source !== 'string') return false
  source.value = s.source
  return true
}

const isActive = ref(true)
onActivated(() => { isActive.value = true })
onDeactivated(() => { isActive.value = false })

let settleTimer: ReturnType<typeof setTimeout> | null = null

watch(source, () => {
  if (settleTimer) clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    writeDraft(DRAFT_KEY, snapshot())
    if (isActive.value) setHashState('cst', snapshot())
  }, 250)
})

function onHashChange(): void {
  const shared = readHashState('cst')
  if (shared) applyState(shared)
}

onMounted(() => {
  const shared = readHashState('cst')
  if (shared) applyState(shared)
  else {
    const draft = readDraft<CstState>(DRAFT_KEY)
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
  setHashState('cst', snapshot())
  try {
    await navigator.clipboard.writeText(window.location.href)
    flashCopy('link')
  } catch {
    // Clipboard may be blocked; the address bar already carries the link.
  }
}

const outputText = computed(() => JSON.stringify({ entries: entries.value, diagnostics: diagnostics.value }, null, 2))

async function copyOutput(): Promise<void> {
  try {
    await navigator.clipboard.writeText(outputText.value)
    flashCopy('output')
  } catch {
    // ignore
  }
}

function resetBench(): void {
  clearDraft(DRAFT_KEY)
  source.value = SAMPLE
}

function newBlank(): void {
  source.value = ''
  setHashState('cst', null)
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center gap-2" data-testid="bench-actions">
      <button type="button" class="bench-action" data-testid="copy-link" @click="copyLink">{{ copyFlash === 'link' ? 'Link copied' : 'Copy link' }}</button>
      <button type="button" class="bench-action" data-testid="copy-output" @click="copyOutput">{{ copyFlash === 'output' ? 'Copied' : 'Copy output' }}</button>
      <button type="button" class="bench-action" data-testid="reset" @click="resetBench">Reset</button>
      <button type="button" class="bench-action" data-testid="new-blank" @click="newBlank">New blank</button>
    </div>

    <div class="mt-4 grid gap-6 lg:grid-cols-2">
      <div>
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">FTL resource</span>
          <textarea
            v-model="source"
            spellcheck="false"
            rows="14"
            aria-label="FTL resource for the CST inspector"
            class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
            data-testid="cst-source"
          ></textarea>
        </label>
        <p class="mt-2 text-xs text-graphite dark:text-graphite-dark leading-relaxed">
          <code>cstParse(source)</code> returns the entries — kind, code-point span, 1-based line,
          exact text, and for message entries the id / id_span / attributes — and
          <code>cstDiagnostics(source)</code> the parser’s error records with line, column and span.
          <code>cstPrint(entries)</code> round-trips to the source.
        </p>
      </div>

      <div class="space-y-4">
        <div>
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Entries</span>
          <p class="mt-1 text-xs text-graphite dark:text-graphite-dark" aria-live="polite">
            {{ entries.length }} entries —
            <span v-for="(n, kind) in counts" :key="kind" class="mr-2">{{ kind }}: {{ n }}</span>
          </p>
          <div class="ftl mt-2 max-h-80 overflow-y-auto" data-testid="cst-entries">
            <div
              v-for="(entry, i) in entries"
              :key="i"
              class="px-3 py-1.5 border-b border-rule dark:border-rule-dark last:border-b-0 text-xs"
            >
              <span
                class="font-mono uppercase tracking-wider mr-2"
                :class="entry.kind === 'junk' ? 'tok-sandbar' : entry.kind === 'message' ? 'text-current dark:text-current-dark' : 'tok-graphite'"
              >{{ entry.kind }}</span>
              <span class="tok-graphite font-mono">L{{ entry.line }} [{{ entry.span[0] }},{{ entry.span[1] }})</span>
              <span class="ml-2 font-mono break-all">{{ excerpt(entry.text) }}</span>
              <span v-if="entry.id" class="ml-2 font-mono text-graphite dark:text-graphite-dark">
                id: <span class="text-current dark:text-current-dark">{{ entry.id }}</span>
                <template v-if="entry.attributes?.length">
                  · attrs: {{ entry.attributes.map((a) => a.name).join(', ') }}
                </template>
              </span>
            </div>
          </div>
        </div>

        <div>
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Diagnostics</span>
          <div class="ftl mt-2 p-3 text-xs space-y-1" aria-live="polite" data-testid="cst-diagnostics">
            <p v-if="diagnostics.length === 0" class="tok-graphite">— no diagnostics —</p>
            <p v-for="(d, i) in diagnostics" :key="i">
              <span class="tok-sandbar">{{ d.type }}</span>: {{ d.message }}
              <span class="tok-graphite"> (line {{ d.line }}, column {{ d.column }}, span [{{ d.span[0] }},{{ d.span[1] }}) )</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
