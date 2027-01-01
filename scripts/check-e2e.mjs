#!/usr/bin/env node
/*
 * check-e2e.mjs — the browser smoke for CI: Chromium (Playwright) drives
 * the built site served by astro preview. It visits every sitemap page
 * and requires a clean console, then exercises the playground benches
 * (FTL editor gutter/marks/shortcut/file actions, the craft toolbar,
 * drafts and shared links, MF2, CST, the wasm bench's CLDR attach) and
 * the site-wide search.
 *
 * Prerequisite: `npm run build` and a server at E2E_BASE (default
 * http://localhost:4321 — `npm run preview -- --port 4321`).
 *
 * Usage: node scripts/check-e2e.mjs
 */
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const BASE = process.env.E2E_BASE ?? 'http://localhost:4321'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let checks = 0
let failures = 0
const assert = (cond, label, detail = '') => {
  checks += 1
  if (cond) console.log(`ok   ${label}`)
  else {
    failures += 1
    console.error(`FAIL ${label}${detail ? ` — ${detail}` : ''}`)
  }
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
const page = await context.newPage()
const consoleErrors = []
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`))

const textOf = async (loc) => ((await loc.textContent()) ?? '').trim()
const clipboard = () => page.evaluate(() => navigator.clipboard.readText())

// ----------------------------------------------------------- sitemap tour
const indexXml = await (await page.request.get(`${BASE}/sitemap-index.xml`)).text()
const childMatch = /<loc>([^<]*sitemap-0\.xml)<\/loc>/.exec(indexXml)
// The sitemap index carries the production URL; fetch the child from BASE.
const sitemapPath = childMatch ? new URL(childMatch[1]).pathname : '/sitemap-0.xml'
const sitemapXml = await (await page.request.get(`${BASE}${sitemapPath}`)).text()
const paths = [...sitemapXml.matchAll(/<loc>https?:\/\/[^<]*?(\/[^<]*)<\/loc>/g)].map((m) => m[1] || '/')
const tourErrors = []
for (const path of paths) {
  const before = consoleErrors.length
  const response = await page.goto(BASE + path, { waitUntil: 'load', timeout: 60000 })
  // Let islands hydrate and the network go quiet; prefetch traffic can
  // keep the connection busy, so this is best-effort, not a gate.
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {})
  if (response?.status() !== 200) tourErrors.push(`${path}: HTTP ${response?.status()}`)
  const pageErrors = consoleErrors.slice(before)
  if (pageErrors.length > 0) tourErrors.push(`${path}: ${pageErrors.slice(0, 2).join(' | ')}`)
}
assert(paths.length >= 30, `sitemap tour: ${paths.length} URLs discovered`, String(paths.length))
assert(paths.includes('/search/'), 'sitemap tour: /search/ is in the sitemap')
assert(tourErrors.length === 0, `sitemap tour: ${paths.length} pages load with a clean console`, tourErrors.slice(0, 4).join(' ; '))
const errorsAfterTour = consoleErrors.length

// ---------------------------------------------------------------- FTL bench
await page.goto(`${BASE}/playground/`, { waitUntil: 'load' })
await page.waitForSelector('[data-testid="presets"]')
const ftlEditor = page.locator('[data-testid="panel-ftl"] textarea[aria-label="FTL resource source"]')

assert((await ftlEditor.inputValue()).includes('The river-gauge catalog'), 'ftl: default preset loaded')
assert((await textOf(page.locator('[data-testid="probe-output"]'))).includes('The log reads'), 'ftl: default probe resolves')

const gutterLines = await page.locator('[data-testid="editor"] [data-testid="editor-gutter"] > div > div').count()
assert(gutterLines >= 3, 'ftl: the editor gutter renders the line numbers', String(gutterLines))

// The diagnostics count for the junk entry (bad = {) matches the gutter mark.
await ftlEditor.fill('ok = Fine\nbad = {\n')
await sleep(150)
const marks = await page.locator('[data-testid="editor"] [data-marked="1"]').count()
const diagnosticsText = await textOf(page.locator('[data-testid="diagnostics"]'))
assert(marks === 1, 'ftl: the gutter marks the junk line', String(marks))
assert(diagnosticsText.includes('the entry bad is junk') && diagnosticsText.includes('Line 2'), 'ftl: the diagnostics panel names the dropped entry and its line')

// ⌘/Ctrl+Enter copies the probe output.
const shortcut = process.platform === 'darwin' ? 'Meta+Enter' : 'Control+Enter'
const probeText = await textOf(page.locator('[data-testid="probe-output"]'))
await ftlEditor.focus()
await page.keyboard.press(shortcut)
await sleep(120)
assert((await clipboard()) === probeText, 'ftl: ⌘/Ctrl+Enter copies the probe output', JSON.stringify((await clipboard()).slice(0, 60)))

// Open file reads a resource into the editor.
await page.locator('[data-testid="panel-ftl"] [data-testid="file-input"]').setInputFiles({
  name: 'loaded.ftl',
  mimeType: 'text/plain',
  buffer: Buffer.from('from-file = Loaded, { $name }!\n'),
})
await sleep(150)
assert((await ftlEditor.inputValue()).includes('from-file = Loaded'), 'ftl: Open file loads the file into the editor')

// Download output saves the probe text.
const [download] = await Promise.all([
  page.waitForEvent('download', { timeout: 10000 }),
  page.locator('[data-testid="panel-ftl"] [data-testid="download-output"]').click(),
])
const saved = await readFile(await download.path(), 'utf8')
assert(download.suggestedFilename() === 'rhoella-output.txt' && saved === (await textOf(page.locator('[data-testid="probe-output"]'))), 'ftl: Download output writes the probe text', download.suggestedFilename())

// Copy link + shared link in a fresh context.
await page.locator('[data-testid="panel-ftl"] button', { hasText: 'Fallbacks' }).click()
await sleep(400)
const sharedHash = await page.evaluate(() => window.location.hash)
assert(sharedHash.startsWith('#ftl~'), 'ftl: Copy link writes the state fragment', sharedHash.slice(0, 30))
await page.locator('[data-testid="panel-ftl"] [data-testid="copy-link"]').click()
await sleep(120)
assert((await clipboard()).includes('#ftl~'), 'ftl: Copy link clips the URL')
const shared = await context.newPage()
await shared.goto(`${BASE}/playground/${sharedHash}`, { waitUntil: 'load' })
await shared.waitForSelector('[data-testid="presets"]')
const sharedValue = await shared.locator('[data-testid="panel-ftl"] textarea[aria-label="FTL resource source"]').inputValue()
assert(sharedValue.includes('Fallback shapes'), 'ftl: a shared link restores the state in a fresh page')
await shared.close()

// Attribute picker on the Fallbacks preset.
await page.locator('[data-testid="message-picker"]').selectOption('bar')
await sleep(80)
await page.locator('[data-testid="attribute-picker"]').selectOption('attr')
await sleep(80)
assert((await textOf(page.locator('[data-testid="probe-output"]'))).includes('Bar Attribute'), 'ftl: attribute selector resolves')

// Reset restores the preset; New blank empties the resource.
await page.locator('[data-testid="panel-ftl"] [data-testid="reset"]').click()
await sleep(120)
assert((await ftlEditor.inputValue()).includes('The river-gauge catalog'), 'ftl: Reset restores the default preset')
await page.locator('[data-testid="panel-ftl"] [data-testid="new-blank"]').click()
await sleep(400)
assert((await ftlEditor.inputValue()) === '', 'ftl: New blank empties the resource')
assert((await textOf(page.locator('[data-testid="catalog-empty"]'))).includes('The resource is empty'), 'ftl: empty-state copy')
assert((await page.evaluate(() => localStorage.getItem('rhoella.playground.v1.ftl'))) !== null, 'ftl: the draft is kept in localStorage')

// ----------------------------------------------------------------- MF2 bench
await page.locator('#tab-mf2').click()
await page.waitForSelector('[data-testid="mf2-presets"]')
// The Default Bidi Strategy: a string result carries FSI…PDI in an LTR
// message (rhoella 0.3.63 / the full MessageFormat 2 specification).
assert((await textOf(page.locator('[data-testid="mf2-output"]'))) === 'hello \u2068world\u2069', 'mf2: default output under the Default Bidi Strategy')
await page.locator('[data-testid="mf2-presets"] button', { hasText: '.input + :number' }).click()
await sleep(400)
assert((await textOf(page.locator('[data-testid="mf2-output"]'))) === 'Total: 1,234.5', 'mf2: :number formats via the CLDR demo subset')

// ----------------------------------------------------------------- CST bench
await page.locator('#tab-cst').click()
await page.waitForSelector('[data-testid="cst-source"]')
const cstEntries = await page.locator('[data-testid="cst-entries"] > div').count()
assert(cstEntries === 4, 'cst: the sample yields the four entries', String(cstEntries))

// ---------------------------------------------------------------- wasm bench
await page.locator('#tab-wasm').click()
await page.waitForSelector('[data-testid="wasm-probe-output"]', { timeout: 45000 })
await page.waitForFunction(
  () => document.querySelector('[data-testid="wasm-cldr-status"]')?.textContent?.includes('attached'),
  null,
  { timeout: 45000 },
)
assert(true, 'wasm: the engine loads and the CLDR demo subset attaches')
assert((await textOf(page.locator('[data-testid="wasm-probe-output"]'))).includes('Hello, world!'), 'wasm: default probe')
const wasmIds = await page.locator('[data-testid="wasm-message-picker"] option').evaluateAll((els) => els.map((e) => e.value))
assert(wasmIds.includes('hello') && wasmIds.includes('shared') && wasmIds.includes('label'), 'wasm: message picker lists the ids', wasmIds.join(','))
await page.locator('[data-testid="wasm-presets"] button', { hasText: 'Fallbacks' }).click()
await sleep(150)
const wasmIdsFallbacks = await page.locator('[data-testid="wasm-message-picker"] option').evaluateAll((els) => els.map((e) => e.value))
assert(wasmIdsFallbacks.includes('bar') && wasmIdsFallbacks.includes('-vessel'), 'wasm: the inventory lists messages and terms', wasmIdsFallbacks.join(','))
await page.locator('[data-testid="wasm-message-picker"]').selectOption('bar')
await sleep(80)
const wasmAttrs = await page.locator('[data-testid="wasm-attribute-picker"] option').evaluateAll((els) => els.map((e) => e.value))
assert(wasmAttrs.includes('attr'), 'wasm: attribute picker lists the message attributes', wasmAttrs.join(','))
await page.locator('[data-testid="wasm-attribute-picker"]').selectOption('attr')
await sleep(80)
assert((await textOf(page.locator('[data-testid="wasm-probe-output"]'))).includes('Bar Attribute'), 'wasm: the probe formats the attribute')
await page.locator('[data-testid="wasm-fluent-source"]').fill('n = { $count ->\n    [one] one\n   *[other] many\n}\n')
await page.locator('[data-testid="wasm-vars"]').fill('{ "count": 1 }')
await sleep(250)
assert((await textOf(page.locator('[data-testid="wasm-probe-output"]'))) === 'one', 'wasm: numeric plural select uses the CLDR data')
await page.locator('[data-testid="panel-wasm"] [data-testid="tab-mf2"]').click()
await page.waitForSelector('[data-testid="wasm-mf2-output"]')
await page.locator('[data-testid="wasm-presets"] button', { hasText: '.input + :number' }).click()
await sleep(300)
assert((await textOf(page.locator('[data-testid="wasm-mf2-output"]'))) === 'Total: 1,234.5', 'wasm: MF2 :number formats via the attached CLDR data')

// The wasm CLDR surface (rhoella/rhoella-ts#109): the CLDR tab runs the
// rhoella/wasm CLDR exports over the subset the rhoella/wasm-cldr loader
// fetched and seal-verified, beside the pure-TS reader — the two agree.
await page.locator('[data-testid="panel-wasm"] [data-testid="tab-cldr"]').click()
await page.waitForSelector('[data-testid="wasm-cldr-output"]')
await page.waitForFunction(
  () => document.querySelector('[data-testid="wasm-cldr-parity"]')?.textContent?.includes('same as the pure-TS reader'),
  null,
  { timeout: 45000 },
)
assert((await textOf(page.locator('[data-testid="wasm-cldr-output"]'))) === 'one', 'wasm CLDR: plural_category("1", "en-US") is "one"')
await page.locator('[data-testid="wasm-cldr-locale"]').selectOption('ja')
await sleep(150)
assert((await textOf(page.locator('[data-testid="wasm-cldr-output"]'))) === 'other', 'wasm CLDR: plural_category("1", "ja") is "other"')
await page.locator('[data-testid="wasm-cldr-function"]').selectOption('display_name')
await page.locator('[data-testid="wasm-cldr-locale"]').selectOption('fr')
await page.locator('[data-testid="wasm-cldr-arg"]').fill('de')
await sleep(150)
assert((await textOf(page.locator('[data-testid="wasm-cldr-output"]'))) === 'allemand', 'wasm CLDR: display_name("de", "fr") is "allemand"')
assert((await textOf(page.locator('[data-testid="wasm-cldr-parity"]'))).includes('same as the pure-TS reader'), 'wasm CLDR: the wasm export equals the pure-TS reader')

// The wasm text tools (rhoella/rhoella-ts#133): segmentation,
// transliteration and unit conversion — each tool loads its own artifact
// family through the rhoella/wasm-cldr loader when it is opened.
await page.locator('[data-testid="panel-wasm"] [data-testid="tab-tools"]').click()
await page.waitForSelector('[data-testid="tools-seg-text"]')
await page.locator('[data-testid="tools-seg-text"]').fill('a👍🏽b')
await page.waitForFunction(
  () => document.querySelector('[data-testid="tools-seg-output"]')?.textContent?.includes('[0,1,3,4]'),
  null,
  { timeout: 45000 },
)
const segText = await textOf(page.locator('[data-testid="tools-seg-output"]'))
assert(segText.includes('["a","👍🏽","b"]'), 'wasm tools: segment("a👍🏽b", "grapheme") is a, 👍🏽, b', segText.slice(0, 120))
assert(segText.includes('Line-break opportunities'), 'wasm tools: the four segmentation rows render', segText.slice(0, 200))
await page.locator('[data-testid="tools-tab-translit"]').click()
await page.waitForFunction(
  () => document.querySelector('[data-testid="tools-translit-output"]')?.textContent?.includes('Privet mir'),
  null,
  { timeout: 45000 },
)
assert((await textOf(page.locator('[data-testid="tools-translit-output"]'))) === 'Privet mir', 'wasm tools: transliterate("Привет мир", "Cyrillic-Latin") is "Privet mir"')
await page.locator('[data-testid="tools-translit-id"]').selectOption('Hiragana-Latin')
await page.locator('[data-testid="tools-translit-text"]').fill('ひらがな')
await sleep(200)
assert((await textOf(page.locator('[data-testid="tools-translit-output"]'))) === 'hiragana', 'wasm tools: transliterate("ひらがな", "Hiragana-Latin") is "hiragana"')
await page.locator('[data-testid="tools-tab-units"]').click()
await page.waitForFunction(
  () => document.querySelector('[data-testid="tools-unit-output"]')?.textContent?.trim() === '3.10685596118667',
  null,
  { timeout: 45000 },
)
assert((await textOf(page.locator('[data-testid="tools-unit-output"]'))) === '3.10685596118667', 'wasm tools: convert_unit("5", "kilometer", "mile")')
await page.locator('[data-testid="tools-unit-value"]').fill('100')
await page.locator('[data-testid="tools-unit-from"]').fill('celsius')
await page.locator('[data-testid="tools-unit-to"]').fill('fahrenheit')
await sleep(200)
assert((await textOf(page.locator('[data-testid="tools-unit-output"]'))) === '212', 'wasm tools: convert_unit("100", "celsius", "fahrenheit") is "212"')
assert((await textOf(page.locator('[data-testid="tools-unit-preferred"]'))).includes('"parts"'), 'wasm tools: convert_unit_to_preferred returns { unit, parts }')

assert(consoleErrors.length === errorsAfterTour, 'no console errors during the bench tests', consoleErrors.slice(errorsAfterTour, errorsAfterTour + 2).join(' | '))

// --------------------------------------------------------------- site search
await page.goto(`${BASE}/search/?q=plural`, { waitUntil: 'load' })
await page.waitForSelector('[data-testid="site-search-results"] li')
assert((await page.locator('[data-testid="site-search-input"]').inputValue()) === 'plural', 'search: ?q= seeds the input')
const resultCount = await page.locator('[data-testid="site-search-results"] li').count()
assert(resultCount >= 5, 'search: a plural query returns several pages', String(resultCount))
assert((await page.locator('[data-testid="site-search-results"] a[href^="/specs/"]').count()) >= 1, 'search: spec sections are among the results')
await page.locator('[data-testid="site-search-input"]').fill('collation')
await sleep(100)
assert((await page.evaluate(() => window.location.search)).includes('q=collation'), 'search: the query follows into ?q=')
await page.locator('[data-testid="site-search-input"]').fill('zzzqqq')
await sleep(100)
assert((await page.locator('[data-testid="site-search-results"] li').count()) === 0, 'search: a nonsense query returns nothing')

// --------------------------------------------------------- homepage / chrome
await page.goto(`${BASE}/`, { waitUntil: 'load' })
const mainText = await page.locator('main').innerText()
assert(mainText.includes('Where rhoella is used'), 'home: the use-cases section renders')
assert(mainText.includes('Start where you are'), 'home: the path chooser renders')
assert(mainText.includes('One localization semantic'), 'home: the USP headline renders')
await page.goto(`${BASE}/compare/`, { waitUntil: 'load' })
await page.waitForTimeout(400)
assert(page.url().includes('/why/'), 'redirect: /compare lands on /why')
await page.goto(`${BASE}/board/`, { waitUntil: 'load' })
await page.waitForTimeout(400)
assert(page.url().includes('/conformance/'), 'redirect: /board lands on /conformance')
await page.goto(`${BASE}/`, { waitUntil: 'load' })
await page.waitForSelector('main', { timeout: 15000 })
assert((await page.locator('main a', { hasText: '★ Star' }).count()) === 4, 'home: each fleet card carries a star link')
const footerText = await page.locator('footer').innerText()
assert(footerText.includes('crates.io') && footerText.includes('rhoella-cldr'), 'footer: registries column')
const csp = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content')
assert(csp.includes("'wasm-unsafe-eval'") && /script-src [^;]*'self'/.test(csp), 'csp: script-src allows wasm with self and hashes')
await page.goto(`${BASE}/privacy/`, { waitUntil: 'load' })
const ld = await page.locator('script[type="application/ld+json"]').textContent()
assert(ld.includes('"@type":"WebPage"'), 'privacy: WebPage JSON-LD')

await browser.close()

if (failures > 0) {
  console.error(`\ne2e: ${failures} failure(s) of ${checks}`)
  process.exit(1)
}
console.log(`\ne2e: all ${checks} checks passed`)
