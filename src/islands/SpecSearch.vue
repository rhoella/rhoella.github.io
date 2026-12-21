<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

/*
 * The specification search: fetches /specs/search-index.json (one record
 * per heading section, built from the synced markdown at build time) and
 * filters it client-side — every section of every spec is findable and
 * its result deep-links to the rendered anchor.
 */

interface SearchRecord {
  spec: string
  specTitle: string
  heading: string
  slug: string
  snippet: string
}

const records = ref<SearchRecord[]>([])
const query = ref('')
const failed = ref(false)

onMounted(async () => {
  try {
    const response = await fetch('/specs/search-index.json')
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    records.value = (await response.json()) as SearchRecord[]
  } catch {
    failed.value = true
  }
})

const tokens = computed(() =>
  query.value.toLowerCase().split(/\s+/).filter((t) => t.length > 0),
)

const results = computed(() => {
  const ts = tokens.value
  if (ts.length === 0) return []
  const scored: Array<{ record: SearchRecord; score: number }> = []
  for (const record of records.value) {
    const hay = `${record.heading} ${record.snippet} ${record.specTitle}`.toLowerCase()
    if (!ts.every((t) => hay.includes(t))) continue
    const heading = record.heading.toLowerCase()
    let score = 0
    for (const t of ts) {
      if (heading.includes(t)) score += 2
      if (record.specTitle.toLowerCase().includes(t)) score += 1
    }
    scored.push({ record, score })
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((s) => s.record)
})

const resultHref = (record: SearchRecord): string =>
  record.slug ? `/specs/${record.spec}/#${record.slug}` : `/specs/${record.spec}/`
</script>

<template>
  <div data-testid="spec-search">
    <label class="block">
      <span class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Search the specifications</span>
      <input
        v-model="query"
        type="search"
        placeholder="e.g. surrogate, plural ranges, collation strength, U+202F"
        class="mt-2 w-full rounded-gauge border border-rule dark:border-rule-dark bg-paper dark:bg-paper-dark px-3 py-2 text-sm outline-none focus:border-current dark:focus:border-current-dark"
        data-testid="spec-search-input"
      />
    </label>
    <p v-if="failed" class="mt-2 text-sm tok-sandbar">The search index failed to load.</p>
    <p v-else-if="query && results.length === 0" class="mt-2 text-sm text-ink-soft dark:text-ink-soft-dark" aria-live="polite">
      No section matches “{{ query }}”.
    </p>
    <ul v-else-if="results.length > 0" class="mt-3 space-y-2" aria-live="polite" data-testid="spec-search-results">
      <li
        v-for="r in results"
        :key="`${r.spec}#${r.slug}`"
        class="rounded-gauge border border-rule dark:border-rule-dark bg-paper dark:bg-paper-dark p-3"
      >
        <a :href="resultHref(r)" class="block group">
          <span class="font-mono text-[0.65rem] uppercase tracking-widest text-graphite dark:text-graphite-dark">{{ r.specTitle }}</span>
          <span class="block display text-base group-hover:text-current dark:group-hover:text-current-dark transition-colors">{{ r.heading }}</span>
          <span class="mt-1 block text-xs text-ink-soft dark:text-ink-soft-dark leading-relaxed">{{ r.snippet }}</span>
        </a>
      </li>
    </ul>
  </div>
</template>
