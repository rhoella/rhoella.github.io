/*
 * The overlay-editor plumbing shared by the FTL editors: the highlight
 * <pre> scrolls with its <textarea>, and Tab inserts two spaces while
 * ⌘/Ctrl+Tab leaves the field.
 */

export function syncEditorScroll(pane: HTMLPreElement | null, textarea: HTMLTextAreaElement | null): void {
  if (!pane || !textarea) return
  pane.scrollTop = textarea.scrollTop
  pane.scrollLeft = textarea.scrollLeft
}

export function handleEditorTab(event: KeyboardEvent, apply: (next: string) => void): void {
  if (event.key !== 'Tab' || event.ctrlKey || event.metaKey || event.altKey) return
  event.preventDefault()
  const t = event.currentTarget as HTMLTextAreaElement
  const start = t.selectionStart
  const next = t.value.slice(0, start) + '  ' + t.value.slice(t.selectionEnd)
  apply(next)
  requestAnimationFrame(() => {
    t.selectionStart = t.selectionEnd = start + 2
  })
}

/** Save a text output through a temporary object URL ("Download output"). */
export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
