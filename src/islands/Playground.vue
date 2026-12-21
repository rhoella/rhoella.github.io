<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Bundle, FluentError } from '../lib/rhoella-engine'
import type { Message } from '../lib/rhoella-engine'
import { BENCH_PRESETS } from '../lib/bench-presets'
import type { BenchPreset } from '../lib/bench-presets'
import { cldrDemoReady } from '../lib/cldr-demo'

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

const bundle = computed<Bundle | null>(() => {
  try {
    return new Bundle().addResource(source.value)
  } catch {
    return null
  }
})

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
    const text = b.format(messageId.value, args.value ?? {}, probeAttribute(m))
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
      text = b.format(m.id, args.value ?? {}, probeAttribute(m))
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

/** The engine's own entry-line shape; the parser applies it to every line. */
const ID_LINE = /^(-?[A-Za-z][A-Za-z0-9_-]*)[ \t]*=[ \t]?(.*)$/

const declaredEntries = computed(() => {
  const out: { id: string; line: number; text: string }[] = []
  const seen = new Set<string>()
  const lines = source.value.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const m = ID_LINE.exec(lines[i] ?? '')
    if (m && !seen.has(m[1]!)) {
      seen.add(m[1]!)
      out.push({ id: m[1]!, line: i + 1, text: (lines[i] ?? '').trim() })
    }
  }
  return out
})

/** Entries the parser dropped as Junk: declared, but absent from the catalog. */
const junkEntries = computed(() => {
  const b = bundle.value
  if (!b) return []
  return declaredEntries.value.filter((d) => !b.messages.has(d.id))
})

// ---------------------------------------------------------- highlighter

const catalog = computed(() => {
  const map = new Map<string, Set<string>>()
  for (const m of messages.value) map.set(m.id, new Set(Object.keys(m.attributes)))
  return map
})

const argsKeys = computed(() => (args.value ? new Set(Object.keys(args.value)) : null))

/** A rendered output carries a fallback when it holds a source form. */
const FALLBACK_RE =
  /\{(?:\$[A-Za-z-][A-Za-z0-9_-]*|-?[A-Za-z-][A-Za-z0-9_-]*(?:\.[A-Za-z][A-Za-z0-9_-]*)?|[A-Z][A-Z0-9_-]*\(\))\}/

const TRUNCATE = 300

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** The placeable opens sandbar when its head is a function call: the
 * minimal engine renders every function as its {NAME()} fallback. */
function classifyOpen(line: string, bracePos: number): string {
  let j = bracePos + 1
  while (j < line.length && (line[j] === ' ' || line[j] === '\t')) j += 1
  return /^[A-Z][A-Z0-9_-]*\s*\(/.test(line.slice(j)) ? 'tok-sandbar' : 'tok-current'
}

type Frame = 'head' | 'arm'

/**
 * A line-based highlighter for the edited source. It tracks placeable
 * nesting, call arguments and arm bodies so that only true expression
 * heads are classified: currents (tok-current) carry the resolving
 * placeable, sandbar (tok-sandbar) marks the fallback-prone tokens —
 * function calls, variables absent from the current arguments, and
 * references absent from the catalog — and graphite (tok-graphite)
 * carries comments. The result is a visual aid over the same source,
 * never the parser.
 */
function highlightFtl(source: string, catalogMap: Map<string, Set<string>>, keys: Set<string> | null): string {
  const frames: Frame[] = []
  let inString = false
  let callDepth = 0
  let openClass: string | null = null
  const out: string[] = []
  const inHead = (): boolean => frames[frames.length - 1] === 'head'

  for (const line of source.split('\n')) {
    if (frames.length === 0 && line.startsWith('#')) {
      out.push(`<span class="tok-graphite">${escapeHtml(line)}</span>`)
      continue
    }
    if (openClass) out.push(`<span class="${openClass}">`)
    let i = 0
    while (i < line.length) {
      const ch = line[i] ?? ''
      if (openClass && inString) {
        if (ch === '\\') {
          const rest = line.slice(i + 1)
          // \u takes four hex digits (6 characters with the sigils),
          // \U six (8 characters), and any other escape two — the
          // engine's parseStringLiteral arithmetic.
          const take = rest.startsWith('u') ? 5 : rest.startsWith('U') ? 7 : 1
          const n = Math.min(1 + take, line.length - i)
          out.push(escapeHtml(line.slice(i, i + n)))
          i += n
          continue
        }
        if (ch === '"') inString = false
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (openClass && inHead() && ch === '"') {
        inString = true
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (ch === '{') {
        frames.push('head')
        if (!openClass) {
          openClass = classifyOpen(line, i)
          out.push(`<span class="${openClass}">`)
        }
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (ch === '}') {
        frames.pop()
        callDepth = 0
        out.push(escapeHtml(ch))
        if (frames.length === 0 && openClass) {
          out.push('</span>')
          openClass = null
        }
        i += 1
        continue
      }
      if (openClass && inHead() && ch === '(') {
        callDepth += 1
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (openClass && inHead() && ch === ')') {
        callDepth = Math.max(0, callDepth - 1)
        out.push(escapeHtml(ch))
        i += 1
        continue
      }
      if (openClass && inHead() && callDepth === 0 && ch === '[') {
        // The arm key stays plain; its body is text, so the frame
        // turns to "arm" and stops classifying until a nested brace.
        const close = line.indexOf(']', i)
        const end = close < 0 ? line.length : close + 1
        out.push(escapeHtml(line.slice(i, end)))
        i = end
        if (close >= 0 && frames.length > 0) frames[frames.length - 1] = 'arm'
        continue
      }
      if (openClass && inHead() && callDepth === 0 && ch === '$') {
        const m = /^[A-Za-z-][A-Za-z0-9_-]*/.exec(line.slice(i + 1))
        if (m) {
          const token = ch + m[0]
          const known = keys === null || keys.has(m[0]!)
          out.push(known ? escapeHtml(token) : `<span class="tok-sandbar">${escapeHtml(token)}</span>`)
          i += token.length
          continue
        }
      }
      if (openClass && inHead() && callDepth === 0 && /[A-Za-z-]/.test(ch)) {
        if (ch === '-' && line[i + 1] === '>') {
          out.push('-&gt;')
          i += 2
          continue
        }
        const m = /^-?[A-Za-z-][A-Za-z0-9_-]*/.exec(line.slice(i))
        if (m) {
          const name = m[0]
          let j = i + name.length
          let attr: string | null = null
          if (line[j] === '.') {
            const am = /^[A-Za-z][A-Za-z0-9_-]*/.exec(line.slice(j + 1))
            if (am) {
              attr = am[0]
              j += 1 + attr.length
            }
          }
          const known = catalogMap.get(name)
          const resolves = Boolean(known) && (!attr || (known as Set<string>).has(attr))
          const token = line.slice(i, j)
          out.push(resolves ? escapeHtml(token) : `<span class="tok-sandbar">${escapeHtml(token)}</span>`)
          i = j
          continue
        }
      }
      out.push(escapeHtml(ch))
      i += 1
    }
    if (openClass) out.push('</span>')
    out.push('\n')
  }
  return out.join('')
}

const highlightHtml = computed(() => highlightFtl(source.value, catalog.value, argsKeys.value))

// -------------------------------------------------------------- editing

const hlPane = ref<HTMLPreElement | null>(null)
const taPane = ref<HTMLTextAreaElement | null>(null)

function syncScroll(): void {
  const p = hlPane.value
  const t = taPane.value
  if (!p || !t) return
  p.scrollTop = t.scrollTop
  p.scrollLeft = t.scrollLeft
}

function onEditorKeydown(e: KeyboardEvent): void {
  if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return
  e.preventDefault()
  const t = e.currentTarget as HTMLTextAreaElement
  const start = t.selectionStart
  const next = t.value.slice(0, start) + '  ' + t.value.slice(t.selectionEnd)
  source.value = next
  requestAnimationFrame(() => {
    t.selectionStart = t.selectionEnd = start + 2
  })
}

function loadPreset(p: BenchPreset): void {
  presetId.value = p.id
  source.value = typeof p.source === 'function' ? p.source() : p.source
  argsText.value = p.args
  messageId.value = p.focus
  attribute.value = ''
}
</script>

<template>
  <div>
    <!-- Presets -->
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
    <p v-if="activePreset" class="mt-2 text-sm text-graphite dark:text-graphite-dark leading-relaxed">
      {{ activePreset.description }}
    </p>

    <div class="mt-6 grid gap-6 lg:grid-cols-2">
      <!-- Left column: resource + arguments -->
      <div class="space-y-4">
        <div>
          <label class="block">
            <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">FTL resource</span>
            <div class="relative ftl mt-2 h-[26rem] overflow-hidden" data-testid="editor">
              <pre
                ref="hlPane"
                aria-hidden="true"
                class="absolute inset-0 p-4 overflow-hidden whitespace-pre pointer-events-none text-[0.8125rem] leading-[1.7] [tab-size:2]"
                v-html="highlightHtml"
              ></pre>
              <textarea
                ref="taPane"
                v-model="source"
                spellcheck="false"
                wrap="off"
                aria-label="FTL resource source"
                class="absolute inset-0 p-4 overflow-auto whitespace-pre bg-transparent text-transparent caret-current dark:caret-current-dark outline-none resize-none text-[0.8125rem] leading-[1.7] [tab-size:2]"
                @scroll="syncScroll"
                @keydown="onEditorKeydown"
              ></textarea>
            </div>
          </label>
          <p class="mt-2 text-xs text-graphite dark:text-graphite-dark leading-relaxed">
            The parser is total, which means it never raises on a
            resource. An entry whose pattern fails to parse is dropped as
            junk, lines outside any entry are consumed in silence, and
            the diagnostics panel reports which declared entries the
            parser dropped. In the highlight view the current carries a
            resolving placeable, the sandbar marks a construct the engine
            will fall back on, and graphite carries comments.
            Tab inserts two spaces — ⌘/Ctrl+Tab moves focus out.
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
            <p v-if="rows.length === 0" class="px-4 py-3 text-xs tok-graphite">
              The catalog is empty, because the parser dropped every
              entry of this resource as junk.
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
