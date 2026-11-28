<script setup>
import { ref, computed, watch } from 'vue'
import { Bundle, ParseError, ResolutionError } from '../lib/rhoella-engine'

const DEFAULT_SOURCE = `# Labels flow from the catalog into the document.
-product = Metanorma
  .tagline = the standard
  .kind = std

-note = { $name } Metanorma

label-note = Note { $n } to entry
label-xref = { $parent }, Note { $n } to entry
label-term = { -note(name: "ISO") }
label-attr = See { -product.tagline }.
label-miss  = See { brand-msg.absent } here.
label-cycle = { label-cycle }

label-select = { $count ->
   [one] One clause
  *[other] { $count } clauses
}
`

const DEFAULT_VARS = `n = 4
count = 3
parent = ISO 11240
name = EXTERNAL`

const source = ref(DEFAULT_SOURCE)
const varsText = ref(DEFAULT_VARS)
const messageId = ref('label-term')
const attribute = ref('')

const messages = ref([])
const parseError = ref(null)

const vars = computed(() => {
  const out = {}
  for (const line of varsText.value.split('\n')) {
    const idx = line.indexOf('=')
    if (idx > 0) {
      const k = line.slice(0, idx).trim()
      const v = line.slice(idx + 1).trim()
      if (k) out[k] = v
    }
  }
  return out
})

const rebuild = () => {
  try {
    messages.value = new Bundle().addResource(source.value).messages
    const ids = Object.keys(messages.value)
    if (ids.length && !ids.includes(messageId.value)) messageId.value = ids[0]
    parseError.value = null
  } catch (e) {
    parseError.value = e
    messages.value = []
  }
}

const output = ref(null)
const errorOut = ref(null)

const runFormat = () => {
  output.value = null
  errorOut.value = null
  try {
    const bundle = new Bundle().addResource(source.value)
    output.value = bundle.format(messageId.value, vars.value, attribute.value.trim() || undefined)
  } catch (e) {
    errorOut.value = e instanceof ParseError || e instanceof ResolutionError
      ? e.message
      : String(e)
  }
}

watch([source, varsText], rebuild, { immediate: true })
watch([messageId, attribute, vars], runFormat, { immediate: true })
watch(source, runFormat)
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-2">
    <div class="space-y-4">
      <label class="block">
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">FTL resource</span>
        <textarea
          v-model="source"
          spellcheck="false"
          rows="18"
          class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
        ></textarea>
      </label>
      <label class="block">
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Variables</span>
        <textarea
          v-model="varsText"
          spellcheck="false"
          rows="5"
          class="ftl mt-2 w-full p-4 resize-y outline-none focus:border-current dark:focus:border-current-dark"
        ></textarea>
      </label>
    </div>

    <div class="space-y-4">
      <div class="flex gap-3 items-end">
        <label class="block grow">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Message</span>
          <select
            v-model="messageId"
            class="ftl mt-2 w-full px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
          >
            <option v-for="(msg, id) in messages" :key="id" :value="id">{{ id }}</option>
          </select>
        </label>
        <label class="block">
          <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Attribute</span>
          <input
            v-model="attribute"
            placeholder="—"
            spellcheck="false"
            class="ftl mt-2 w-32 px-3 py-2 outline-none focus:border-current dark:focus:border-current-dark"
          />
        </label>
      </div>

      <div>
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Output</span>
        <div class="ftl mt-2 p-4 min-h-24 whitespace-pre-wrap break-words" data-testid="output">
          <template v-if="errorOut"><span class="tok-sandbar">{{ errorOut }}</span></template>
          <template v-else-if="output !== null">{{ output }}</template>
          <template v-else><span class="tok-graphite">—</span></template>
        </div>
      </div>

      <div>
        <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Catalog — {{ Object.keys(messages).length }} messages</span>
        <div class="ftl mt-2 p-0 max-h-72 overflow-y-auto">
          <button
            v-for="(msg, id) in messages"
            :key="id"
            type="button"
            @click="messageId = id"
            class="block w-full text-left px-4 py-1.5 font-mono text-xs border-b border-rule dark:border-rule-dark last:border-b-0 hover:bg-current/5 dark:hover:bg-current-dark/5 transition-colors"
            :class="id === messageId ? 'text-current dark:text-current-dark' : 'text-ink-soft dark:text-ink-soft-dark'"
          >
            {{ id }}<span v-if="Object.keys(msg.attributes || {}).length" class="tok-graphite"> · {{ Object.keys(msg.attributes).join(' ') }}</span>
          </button>
        </div>
      </div>

      <p class="text-xs text-graphite dark:text-graphite-dark leading-relaxed">
        The engine here is the rhoella-ts core, vendored into this page —
        the same code the CI runs 37 parity vectors and 39 parser
        fixtures against. Fallbacks render sandbar-brown; errors raise
        only for unknown top-level messages, no-value formats and the
        placeable budget.
      </p>
    </div>
  </div>
</template>
