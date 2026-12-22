<script setup lang="ts">
import { computed, ref } from 'vue'
import { highlightFtl } from '../lib/highlight'
import { handleEditorTab, syncEditorScroll } from '../lib/editor'

/*
 * The shared FTL editor: a highlight overlay behind a transparent
 * textarea, a line-number gutter that scrolls with the text, sandbar
 * marks on the lines whose declared entry the parser dropped or whose
 * resolution raised, Tab-indent with ⌘/Ctrl+Tab as the escape, and
 * ⌘/Ctrl+Enter emitting `run`. The gutter and overlay are aria-hidden
 * visual aids; the textarea is the accessible control.
 */

const source = defineModel<string>({ required: true })

const props = withDefaults(defineProps<{
  catalog: Map<string, Set<string>>
  keys: Set<string> | null
  label: string
  testid?: string
  editorTestid?: string
  height?: string
  markedLines?: Set<number>
}>(), { height: 'h-[26rem]' })

const emit = defineEmits<{ run: [] }>()

const hlPane = ref<HTMLPreElement | null>(null)
const taPane = ref<HTMLTextAreaElement | null>(null)
const scrollTop = ref(0)

const highlightHtml = computed(() => highlightFtl(source.value, props.catalog, props.keys))
const lineCount = computed(() => source.value.split('\n').length)
const marked = (n: number): boolean => props.markedLines?.has(n) ?? false

function syncScroll(): void {
  syncEditorScroll(hlPane.value, taPane.value)
  scrollTop.value = taPane.value?.scrollTop ?? 0
}

function onEditorKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
    e.preventDefault()
    emit('run')
    return
  }
  handleEditorTab(e, (next) => {
    source.value = next
  })
}
</script>

<template>
  <div class="relative ftl mt-2 overflow-hidden" :class="height" :data-testid="editorTestid">
    <pre
      ref="hlPane"
      aria-hidden="true"
      class="absolute inset-0 py-4 pl-16 pr-4 overflow-hidden whitespace-pre pointer-events-none text-[0.8125rem] leading-[1.7] [tab-size:2]"
      v-html="highlightHtml"
    ></pre>
    <div
      aria-hidden="true"
      class="absolute inset-y-0 left-0 w-12 py-4 pr-2 text-right overflow-hidden border-r border-rule dark:border-rule-dark pointer-events-none select-none text-[0.8125rem] leading-[1.7]"
      data-testid="editor-gutter"
    >
      <div :style="{ transform: `translateY(${-scrollTop}px)` }">
        <div
          v-for="n in lineCount"
          :key="n"
          :class="marked(n) ? 'tok-sandbar font-semibold' : 'text-graphite dark:text-graphite-dark'"
          :data-marked="marked(n) ? '1' : undefined"
        >{{ n }}</div>
      </div>
    </div>
    <textarea
      ref="taPane"
      v-model="source"
      spellcheck="false"
      wrap="off"
      :aria-label="label"
      :data-testid="testid"
      class="absolute inset-0 py-4 pl-16 pr-4 overflow-auto whitespace-pre bg-transparent text-transparent caret-current dark:caret-current-dark outline-none resize-none text-[0.8125rem] leading-[1.7] [tab-size:2]"
      @scroll="syncScroll"
      @keydown="onEditorKeydown"
    ></textarea>
  </div>
</template>
