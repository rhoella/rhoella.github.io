#!/usr/bin/env node
/*
 * build-search-index.mjs — post-build step: walk the built HTML and emit
 * dist/search-index.json for the /search page. Each page contributes its
 * title, description and its h2/h3 headings (with anchor ids where the
 * markup carries them, so a result links straight to the section).
 *
 * Usage: node scripts/build-search-index.mjs [--site-dir dist]
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, dirname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const opts = parseArgs({ options: { 'site-dir': { type: 'string', default: 'dist' } } }).values
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const siteDir = resolve(root, opts['site-dir'])

function htmlFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full))
    else if (name.endsWith('.html')) out.push(full)
  }
  return out
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
function decodeEntities(text) {
  return text.replace(/&(?:#(\d+)|#x([0-9a-fA-F]+)|(amp|lt|gt|quot|apos|nbsp));/g, (_, dec, hex, named) => {
    if (named) return NAMED[named]
    const code = dec ? Number.parseInt(dec, 10) : Number.parseInt(hex, 16)
    return Number.isFinite(code) ? String.fromCodePoint(code) : ''
  })
}

function plainText(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

function attr(attrs, name) {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(attrs)
  return m ? decodeEntities(m[1] ?? m[2] ?? '') : ''
}

function sectionOf(path) {
  const first = path.split('/').filter(Boolean)[0] ?? ''
  if (first === '') return 'Home'
  const map = {
    blog: 'Blog',
    specs: 'Specs',
    guide: 'Guide',
    start: 'Start',
    mf2: 'MessageFormat 2',
    recipes: 'Recipes',
    playground: 'Playground',
    versions: 'Versions',
    syntax: 'Syntax',
    formats: 'Formats',
    faq: 'FAQ',
    compare: 'Comparison',
    about: 'About',
    attribution: 'Attribution',
    search: 'Search',
    privacy: 'Legal',
    terms: 'Legal',
  }
  return map[first] ?? first.charAt(0).toUpperCase() + first.slice(1)
}

function pagePathOf(file) {
  const rel = relative(siteDir, file).split(sep).join('/')
  if (rel === 'index.html') return '/'
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`
  if (rel.endsWith('.html')) return `/${rel}`
  return `/${rel}/`
}

const pages = []
for (const file of htmlFiles(siteDir).sort()) {
  const rel = relative(siteDir, file).split(sep).join('/')
  if (rel === '404.html') continue
  const html = readFileSync(file, 'utf8')
  const titleMatch = /<title>([\s\S]*?)<\/title>/i.exec(html)
  const title = (titleMatch ? plainText(titleMatch[1]) : '').replace(/\s*—\s*Rhoella(?:\s+specifications)?$/i, '').trim()
  const descMatch = /<meta\s+name="description"\s+content="([^"]*)"/i.exec(html)
  const description = descMatch ? decodeEntities(descMatch[1]) : ''
  const main = /<main[^>]*>([\s\S]*)<\/main>/i.exec(html)
  const body = main ? main[1] : html
  const headings = []
  for (const m of body.matchAll(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi)) {
    const text = plainText(m[3])
    if (!text) continue
    // A heading may carry an anchor id already (markdown-rendered docs);
    // the TOC of a spec repeats the same headings, so dedupe by text.
    if (headings.some((h) => h.text === text)) continue
    headings.push({ text, id: attr(m[2], 'id') })
  }
  const path = pagePathOf(file)
  pages.push({ path, title, description, section: sectionOf(path), headings })
}

const headingCount = pages.reduce((n, p) => n + p.headings.length, 0)
const index = {
  pages,
  totals: { pages: pages.length, headings: headingCount },
}
const outFile = join(siteDir, 'search-index.json')
writeFileSync(outFile, JSON.stringify(index))
console.log(`search index: ${pages.length} pages, ${headingCount} headings -> ${relative(root, outFile)}`)
