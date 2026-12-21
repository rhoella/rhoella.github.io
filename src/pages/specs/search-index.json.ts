import type { APIRoute } from 'astro'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getCollection, render } from 'astro:content'
import { SPECS_BY_SLUG } from '../../lib/specs'

/*
 * The client-side search index for /specs: one record per heading
 * section — the spec, the heading slug (the same anchors the rendered
 * page carries), the heading text and a plain-text snippet of the
 * section. Built from the synced markdown at build time.
 */

interface SearchRecord {
  spec: string
  specTitle: string
  heading: string
  slug: string
  snippet: string
}

const SNIPPET = 180

const plain = (md: string): string =>
  md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g, '$1')
    .replace(/^\s{0,3}(?:[-*+]|\d+\.)\s+/gm, ' ')
    .replace(/\|/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const GET: APIRoute = async () => {
  const entries = await getCollection('specs')
  const records: SearchRecord[] = []

  for (const entry of entries) {
    const meta = SPECS_BY_SLUG[entry.id]
    if (!meta) continue
    const body = readFileSync(resolve(process.cwd(), 'src/content/specs', `${entry.id}.md`), 'utf8')
    const { headings } = await render(entry)
    const queue = [...headings]
    const lines = body.split('\n')

    let inFence = false
    let current: { heading: string; slug: string; buffer: string[] } | null = null

    const flush = () => {
      if (!current) return
      records.push({
        spec: meta.slug,
        specTitle: meta.title,
        heading: current.heading,
        slug: current.slug,
        snippet: plain(current.buffer.join('\n')).slice(0, SNIPPET),
      })
    }

    for (const line of lines) {
      if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
      const heading = inFence ? null : line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)
      if (heading) {
        const next = queue.shift()
        flush()
        current = {
          heading: next?.text ?? heading[2] ?? '',
          slug: next?.slug ?? '',
          buffer: [],
        }
      } else if (current) {
        current.buffer.push(line)
      }
    }
    flush()
  }

  return new Response(JSON.stringify(records), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}
