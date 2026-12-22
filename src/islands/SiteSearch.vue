<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

/*
 * The site search island: the built /search-index.json (pages with
 * their title, description and h2/h3 headings) is fetched once and
 * filtered in the browser — all query tokens must appear in a page's
 * title, description, section, path or headings. The query lives in
 * ?q= so a search is a shareable link.
 */

interface SearchHeading {
  text: string
  id: string
}

interface SearchPage {
  path: string
  title: string
  description: string
  section: string
  headings: SearchHeading[]
}

interface SearchIndex {
  pages: SearchPage[]
  totals?: { pages: number; headings: number }
}

interface Result {
  page: SearchPage
  headings: SearchHeading[]
  score: number
}

const index = ref<SearchIndex | null>(null)
const loadError = ref<string | null>(null)
const query = ref('')
const ready = ref(false)

onMounted(async () => {
  try {
    const response = await fetch('/search-index.json')
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
    index.value = (await response.json()) as SearchIndex
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e)
  } finally {
    ready.value = true
  }
  const initial = new URLSearchParams(window.location.search).get('q')
  if (initial) query.value = initial
})

watch(query, (q) => {
  if (typeof window === 'undefined') return
  const url = `${window.location.pathname}${q.trim() === '' ? '' : `?q=${encodeURIComponent(q)}`}`
  history.replaceState(null, '', url)
})

const tokens = computed(() => query.value.toLowerCase().split(/\s+/).filter(Boolean))

const results = computed<Result[]>(() => {
  const idx = index.value
  const words = tokens.value
  if (!idx || words.length === 0) return []
  const out: Result[] = []
  for (const page of idx.pages) {
    const title = page.title.toLowerCase()
    const haystack = [title, page.description, page.section, page.path, ...page.headings.map((h) => h.text)]
      .join(' ')
      .toLowerCase()
    if (!words.every((w) => haystack.includes(w))) continue
    const matched = page.headings.filter((h) => words.some((w) => h.text.toLowerCase().includes(w)))
    const everyTitle = words.every((w) => title.includes(w))
    const score = (everyTitle ? 10 : 0) + (words.some((w) => title.includes(w)) ? 4 : 0) + matched.length * 3
    out.push({ page, headings: matched, score })
  }
  return out.sort((a, b) => b.score - a.score || a.page.path.localeCompare(b.page.path))
})

const SUGGESTIONS = ['plural', 'collation', 'surrogate', 'messageformat', 'cst', 'units', 'spellout']

function suggest(term: string): void {
  query.value = term
}

function headingHref(page: SearchPage, heading: SearchHeading): string {
  return heading.id ? `${page.path}#${heading.id}` : page.path
}
</script>

<template>
  <div data-testid="site-search">
    <label class="block">
      <span class="sr-only">Search the site</span>
      <input
        v-model="query"
        type="search"
        placeholder="Search pages, specs and headings — e.g. plural"
        autocomplete="off"
        spellcheck="false"
        class="ftl w-full px-4 py-3 text-base outline-none focus:border-current dark:focus:border-current-dark"
        data-testid="site-search-input"
      />
    </label>

    <p v-if="loadError" class="mt-4 text-sm tok-sandbar">
      The search index failed to load: {{ loadError }}
    </p>
    <p v-else-if="!ready" class="mt-4 text-sm text-graphite dark:text-graphite-dark">Loading the index…</p>

    <template v-else-if="tokens.length === 0">
      <p class="mt-6 text-sm text-graphite dark:text-graphite-dark leading-relaxed">
        Try a term:
        <button
          v-for="term in SUGGESTIONS"
          :key="term"
          type="button"
          class="ml-1 font-mono text-xs px-2 py-1 rounded-gauge border border-rule dark:border-rule-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark transition-colors"
          @click="suggest(term)"
        >{{ term }}</button>
      </p>
      <p v-if="index" class="mt-4 text-xs text-graphite dark:text-graphite-dark">
        {{ index.totals?.pages ?? index.pages.length }} pages and
        {{ index.totals?.headings ?? 0 }} section headings are indexed in the browser.
      </p>
    </template>

    <template v-else>
      <p class="mt-4 text-xs font-mono text-graphite dark:text-graphite-dark" aria-live="polite" data-testid="site-search-count">
        {{ results.length }} {{ results.length === 1 ? 'page' : 'pages' }} for “{{ query.trim() }}”
      </p>
      <div v-if="results.length === 0" class="mt-6 text-sm text-ink-soft dark:text-ink-soft-dark">
        Nothing matched. Try a shorter term (e.g. <button type="button" class="font-mono text-current dark:text-current-dark hover:underline" @click="suggest('plural')">plural</button>).
      </div>
      <ol class="mt-4 space-y-4" data-testid="site-search-results">
        <li v-for="r in results" :key="r.page.path" class="rounded-gauge border border-rule dark:border-rule-dark bg-paper dark:bg-paper-dark p-4">
          <div class="flex flex-wrap items-baseline gap-2">
            <span class="font-mono text-[10px] uppercase tracking-widest text-graphite dark:text-graphite-dark">{{ r.page.section }}</span>
            <a :href="r.page.path" class="display text-lg text-current dark:text-current-dark hover:underline" data-testid="site-search-result">{{ r.page.title }}</a>
            <code class="font-mono text-[10px] text-graphite dark:text-graphite-dark">{{ r.page.path }}</code>
          </div>
          <p v-if="r.page.description" class="mt-1 text-sm text-ink-soft dark:text-ink-soft-dark leading-relaxed">{{ r.page.description }}</p>
          <ul v-if="r.headings.length" class="mt-2 space-y-1">
            <li v-for="h in r.headings" :key="h.text">
              <a :href="headingHref(r.page, h)" class="text-sm text-current dark:text-current-dark hover:underline">{{ h.text }}</a>
            </li>
          </ul>
        </li>
      </ol>
    </template>
  </div>
</template>
