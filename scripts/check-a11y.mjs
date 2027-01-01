#!/usr/bin/env node
/*
 * check-a11y.mjs — axe-core over the built site in Chromium: run the
 * WCAG 2.0/2.1 A + AA rule set on the key pages and fail on any
 * violation it reports. Interactive pages wait for their island first.
 *
 * Prerequisite: `npm run build` and a server at A11Y_BASE (default
 * http://localhost:4321 — `npm run preview -- --port 4321`).
 *
 * Usage: node scripts/check-a11y.mjs
 */
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const BASE = process.env.A11Y_BASE ?? process.env.E2E_BASE ?? 'http://localhost:4321'

const PAGES = [
  { path: '/', ready: 'main' },
  { path: '/start/', ready: 'main' },
  { path: '/guide/', ready: 'main' },
  { path: '/syntax/', ready: 'main' },
  { path: '/syntax/spec/', ready: 'main' },
  { path: '/formats/', ready: 'main' },
  { path: '/wasm/', ready: 'main' },
  { path: '/mf2/', ready: 'main' },
  { path: '/recipes/', ready: 'main' },
  { path: '/playground/', ready: '[data-testid="presets"]' },
  { path: '/specs/', ready: 'main' },
  { path: '/specs/fluent-engine/', ready: 'article' },
  { path: '/specs/case-mapping/', ready: 'article' },
  { path: '/specs/catalog-qa/', ready: 'article' },
  { path: '/specs/supplementary-register/', ready: 'article' },
  { path: '/versions/', ready: 'main' },
  { path: '/search/', ready: '[data-testid="site-search-input"]' },
  { path: '/faq/', ready: 'main' },
  { path: '/why/', ready: 'main' },
  { path: '/conformance/', ready: 'main' },
  { path: '/conformance/mf2/', ready: 'main' },
  { path: '/use-cases/', ready: 'main' },
  { path: '/use-cases/polyglot/', ready: 'main' },
  { path: '/data/', ready: 'main' },
  { path: '/start/ruby/', ready: 'main' },
  { path: '/docs/', ready: 'main' },
  { path: '/docs/mcp/', ready: 'main' },
  { path: '/attribution/', ready: 'main' },
  { path: '/about/', ready: 'main' },
  { path: '/blog/', ready: 'main' },
  { path: '/blog/2026-12-21-every-surface/', ready: 'article' },
  { path: '/privacy/', ready: 'main' },
  { path: '/terms/', ready: 'main' },
]

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
let violations = 0
let checks = 0

for (const { path, ready } of PAGES) {
  const page = await context.newPage()
  await page.goto(BASE + path, { waitUntil: 'networkidle' })
  await page.waitForSelector(ready, { timeout: 15000 })
  await page.waitForTimeout(200)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  checks += 1
  if (results.violations.length === 0) {
    console.log(`ok   ${path}`)
  } else {
    violations += results.violations.length
    console.error(`FAIL ${path}: ${results.violations.length} violation(s)`)
    for (const v of results.violations) {
      const targets = v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')
      console.error(`     [${v.impact}] ${v.id}: ${v.help} — ${v.nodes.length} node(s): ${targets}`)
    }
  }
  await page.close()
}

await browser.close()

if (violations > 0) {
  console.error(`\na11y: ${violations} violation(s) across ${PAGES.length} pages`)
  process.exit(1)
}
console.log(`\na11y: ${checks} pages pass the WCAG A/AA axe rules`)
