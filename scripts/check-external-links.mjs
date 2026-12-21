#!/usr/bin/env node
/*
 * check-external-links.mjs — scan the built site for external links and
 * probe each one so registry and documentation links never rot.
 *
 * Reads every HTML file under the site directory, collects the absolute
 * http(s) hrefs that are not the site's own origin, dedupes them, and
 * issues a GET with a timeout. 2xx/3xx pass; 429, 503 and 403 are
 * reported as soft warnings (rate-limiting, maintenance, or bot
 * protection — www.npmjs.com answers 403 to non-browser clients); any
 * other error status or a network failure is a hard failure.
 *
 * Usage: node scripts/check-external-links.mjs [--site-dir dist]
 *        [--timeout 15000] [--concurrency 8] [--origin https://www.rhoella.org]
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const opts = parseArgs({
  options: {
    'site-dir': { type: 'string', default: 'dist' },
    timeout: { type: 'string', default: '15000' },
    concurrency: { type: 'string', default: '8' },
    origin: { type: 'string', default: 'https://www.rhoella.org' },
  },
}).values

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const siteDir = resolve(root, opts['site-dir'])
const timeout = Number.parseInt(opts.timeout, 10)
const concurrency = Number.parseInt(opts.concurrency, 10)
const ownHosts = new Set([
  new URL(opts.origin).host,
  'rhoella.org',
  'www.rhoella.org',
  'rhoella.github.io',
])

const SOFT_STATUSES = new Set([403, 429, 503])

function htmlFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) out.push(...htmlFiles(full))
    else if (name.endsWith('.html')) out.push(full)
  }
  return out
}

const files = htmlFiles(siteDir)
const links = new Map() // url -> first page

for (const file of files) {
  const html = readFileSync(file, 'utf8')
  for (const m of html.matchAll(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const raw = (m[1] ?? m[2] ?? '').replace(/&amp;/g, '&').trim()
    if (!/^https?:\/\//i.test(raw)) continue
    let url
    try {
      url = new URL(raw)
    } catch {
      continue
    }
    if (ownHosts.has(url.host)) continue
    url.hash = ''
    const normalized = url.toString()
    if (!links.has(normalized)) links.set(normalized, relative(root, file))
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function probe(url) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(timeout),
        // crates.io answers 404 or 403 without a browser-like Accept.
        headers: {
          'user-agent': 'Mozilla/5.0 (compatible; rhoella-site-link-check/1.0; +https://www.rhoella.org)',
          accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      })
      await res.body?.cancel()
      return { status: res.status, ok: res.status < 400, finalUrl: res.url }
    } catch (e) {
      if (attempt === 1) return { status: 0, ok: false, error: e instanceof Error ? e.message : String(e) }
      await sleep(1000)
    }
  }
}

const urls = [...links.keys()].sort()
const results = new Array(urls.length)
let cursor = 0

async function worker() {
  while (cursor < urls.length) {
    const i = cursor
    cursor += 1
    const url = urls[i]
    results[i] = { url, ...(await probe(url)) }
  }
}

await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker))

let ok = 0
const soft = []
const broken = []
for (const r of results) {
  if (r.ok) ok += 1
  else if (SOFT_STATUSES.has(r.status)) soft.push(r)
  else broken.push(r)
}

console.log(`external links: ${urls.length} unique links from ${files.length} HTML pages`)
console.log(`  ok: ${ok}  soft (rate-limited/unavailable): ${soft.length}  broken: ${broken.length}`)

for (const r of soft) {
  console.log(`  soft  ${r.status || 'ERR'} ${r.url}  (first seen in ${links.get(r.url)})`)
}
for (const r of broken) {
  console.error(`  BROKEN ${r.status || 'ERR'} ${r.url}  (first seen in ${links.get(r.url)})${r.error ? ` — ${r.error}` : ''}`)
}

process.exit(broken.length === 0 ? 0 : 1)
