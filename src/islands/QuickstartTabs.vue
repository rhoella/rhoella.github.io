<script setup lang="ts">
import { computed, ref } from 'vue'
import { RUNTIMES } from '../lib/quickstart'
import type { RuntimeQuickstart } from '../lib/quickstart'

/*
 * The getting-started runtime tabs: the same resource and format story
 * in Ruby, TypeScript, Python and Rust. Every panel is rendered up
 * front (v-show) and each code block carries its own copy button —
 * Vue-owned, so the site's global copy-button script (which skips
 * pre[data-copy-bound]) never mutates the island DOM before hydration.
 */

const props = defineProps<{
  outputs: { hello: string; welcome: string }
}>()

const active = ref<RuntimeQuickstart['id']>(RUNTIMES[0]!.id)
const current = computed(() => RUNTIMES.find((r) => r.id === active.value) ?? RUNTIMES[0]!)
const copied = ref<string | null>(null)

async function copy(text: string, key: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = key
    setTimeout(() => {
      if (copied.value === key) copied.value = null
    }, 1400)
  } catch {
    copied.value = null
  }
}

function select(id: RuntimeQuickstart['id']): void {
  active.value = id
}

function onKeydown(event: KeyboardEvent, index: number): void {
  if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  let next = index
  if (event.key === 'ArrowRight') next = (index + 1) % RUNTIMES.length
  if (event.key === 'ArrowLeft') next = (index - 1 + RUNTIMES.length) % RUNTIMES.length
  if (event.key === 'Home') next = 0
  if (event.key === 'End') next = RUNTIMES.length - 1
  const target = RUNTIMES[next]!
  select(target.id)
  document.getElementById(`quickstart-tab-${target.id}`)?.focus()
}
</script>

<template>
  <div data-testid="quickstart">
    <div class="flex flex-wrap gap-2" role="tablist" aria-label="Runtime">
      <button
        v-for="(rt, i) in RUNTIMES"
        :id="`quickstart-tab-${rt.id}`"
        :key="rt.id"
        type="button"
        role="tab"
        :aria-selected="active === rt.id"
        :aria-controls="`quickstart-panel-${rt.id}`"
        :tabindex="active === rt.id ? 0 : -1"
        data-testid="quickstart-tab"
        class="px-3 py-1.5 rounded-gauge border font-mono text-xs transition-colors"
        :class="active === rt.id
          ? 'border-current dark:border-current-dark text-current dark:text-current-dark bg-current/10 dark:bg-current-dark/10'
          : 'border-rule dark:border-rule-dark text-ink-soft dark:text-ink-soft-dark hover:border-current dark:hover:border-current-dark hover:text-current dark:hover:text-current-dark'"
        @click="select(rt.id)"
        @keydown="onKeydown($event, i)"
      >{{ rt.label }}</button>
    </div>

    <div
      v-for="rt in RUNTIMES"
      :id="`quickstart-panel-${rt.id}`"
      :key="rt.id"
      v-show="active === rt.id"
      role="tabpanel"
      :aria-labelledby="`quickstart-tab-${rt.id}`"
      class="mt-5"
      :data-testid="`quickstart-panel-${rt.id}`"
    >
      <div class="grid gap-6 lg:grid-cols-2">
        <div class="space-y-4">
          <div>
            <p class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">1 · Install</p>
            <pre class="relative mt-2 rounded-gauge border border-rule dark:border-rule-dark bg-paper dark:bg-paper-dark p-3 overflow-x-auto text-sm" data-copy-bound="1"><code>{{ rt.install }}</code><button type="button" class="code-copy" :aria-label="`Copy ${rt.label} install command`" @click="copy(rt.install, `${rt.id}-install`)">{{ copied === `${rt.id}-install` ? 'Copied' : 'Copy' }}</button></pre>
          </div>
          <div>
            <p class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">2 · Locale data (optional)</p>
            <pre class="relative mt-2 rounded-gauge border border-rule dark:border-rule-dark bg-paper dark:bg-paper-dark p-3 overflow-x-auto text-sm" data-copy-bound="1"><code>{{ rt.cldrInstall }}</code><button type="button" class="code-copy" :aria-label="`Copy ${rt.label} locale data command`" @click="copy(rt.cldrInstall, `${rt.id}-cldr`)">{{ copied === `${rt.id}-cldr` ? 'Copied' : 'Copy' }}</button></pre>
            <p class="mt-2 text-sm text-ink-soft dark:text-ink-soft-dark leading-relaxed">
              Core Fluent never reads locale data. The sealed
              <code class="font-mono text-xs">rhoella-cldr</code> package adds the CLDR
              surfaces — plural categories, spellout, ordinals, lists, dates, units,
              currencies, collation — and without it those functions raise the named
              install error.
            </p>
          </div>
        </div>
        <div>
          <p class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">3 · Format a catalog</p>
          <pre class="relative ftl mt-2 p-4 overflow-x-auto text-sm" data-copy-bound="1"><code>{{ rt.code }}</code><button type="button" class="code-copy" :aria-label="`Copy the ${rt.label} snippet`" @click="copy(rt.code, `${rt.id}-code`)">{{ copied === `${rt.id}-code` ? 'Copied' : 'Copy' }}</button></pre>
          <p class="mt-3 text-sm text-ink-soft dark:text-ink-soft-dark">{{ rt.note }}</p>
        </div>
      </div>

      <div class="mt-5 rounded-gauge border border-rule dark:border-rule-dark bg-paper dark:bg-paper-dark p-4">
        <p class="font-mono text-xs uppercase tracking-widest text-graphite dark:text-graphite-dark">Output — computed by the engine at build time</p>
        <div class="mt-2 space-y-1 font-mono text-sm">
          <p><span class="text-graphite dark:text-graphite-dark">format("hello", {{ '{ name: "Ada" }' }}) →</span> <span class="text-current dark:text-current-dark">{{ props.outputs.hello }}</span></p>
          <p><span class="text-graphite dark:text-graphite-dark">format("welcome") →</span> <span class="text-current dark:text-current-dark">{{ props.outputs.welcome }}</span></p>
        </div>
      </div>
    </div>
  </div>
</template>
