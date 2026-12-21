<script setup lang="ts">
import { computed, ref } from 'vue'
import { cstParse, cstDiagnostics } from '../lib/rhoella-engine'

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
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-2">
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
        <p class="mt-1 text-xs text-graphite dark:text-graphite-dark">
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
        <div class="ftl mt-2 p-3 text-xs space-y-1" data-testid="cst-diagnostics">
          <p v-if="diagnostics.length === 0" class="tok-graphite">— no diagnostics —</p>
          <p v-for="(d, i) in diagnostics" :key="i">
            <span class="tok-sandbar">{{ d.type }}</span>: {{ d.message }}
            <span class="tok-graphite"> (line {{ d.line }}, column {{ d.column }}, span [{{ d.span[0] }},{{ d.span[1] }}) )</span>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
