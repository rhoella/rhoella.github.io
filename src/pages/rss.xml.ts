import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'

const escapeXml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

export const GET: APIRoute = async ({ site }) => {
  const base = (site ?? new URL('https://www.rhoella.org')).toString().replace(/\/$/, '')
  const posts = (await getCollection('blog')).sort((a, b) => b.id.localeCompare(a.id))
  const items = posts
    .map((post) => {
      const date = post.id.slice(0, 10)
      const link = `${base}/blog/${post.id}/`
      const pubDate = new Date(`${date}T00:00:00Z`).toUTCString()
      const description = post.data.description
        ? `<description>${escapeXml(post.data.description)}</description>`
        : ''
      return `<item><title>${escapeXml(post.data.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><pubDate>${pubDate}</pubDate>${description}</item>`
    })
    .join('\n    ')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Rhoella blog</title>
    <link>${base}/blog/</link>
    <description>Releases and notes from the rhoella fleet.</description>
    <language>en</language>
    ${items}
  </channel>
</rss>
`

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
