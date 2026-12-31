#!/usr/bin/env node
/*
 * Per-page Open Graph cards: a 1200×630 PNG per page, blog post and
 * specification, rendered from an SVG in the site's identity (chalk
 * paper, river ink, the current). Run by hand (`npm run og`) when a
 * page is added or a title changes; the generated PNGs are committed
 * under public/og/ so the build itself has no image dependency.
 */
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { load as yamlLoad } from 'js-yaml'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'public/og')

const W = 1200
const H = 630
const CHALK = '#f6f5ef'
const INK = '#1b2a2e'
const INK_SOFT = '#45565b'
const CURRENT = '#0c6b70'
const GRAPHITE = '#5e6f6b'
const RULE = '#d7d9cd'

// The pages: slug (the PNG name) → kicker + title + description.
const PAGES = [
  { slug: 'start', kicker: 'Get started', title: 'Three steps, four runtimes', description: 'Install, write a Fluent resource, format its messages — Ruby, TypeScript, Python, Rust.' },
  { slug: 'guide', kicker: 'The guide', title: 'FTL in seven lessons, each one run', description: 'A resource, a format call, and the engine’s output — taught through the engine itself.' },
  { slug: 'syntax', kicker: 'Syntax', title: 'A minimal Fluent subset, specified by fixtures', description: 'Messages, terms, attributes, placeables, literals, selects and fallbacks — the whole subset.' },
  { slug: 'syntax-spec', kicker: 'Syntax specification', title: 'The FTL subset, rule by rule', description: 'Every rule grounded in the fixture that pins it, rendered through the engine.' },
  { slug: 'formats', kicker: 'Formats', title: 'Fluent and MessageFormat 2', description: 'Two message formats, compared — and rhoella’s MessageFormat 2 v1 core subset.' },
  { slug: 'mf2', kicker: 'Formats · MessageFormat 2', title: 'MessageFormat 2, in five minutes', description: 'Simple messages, literals and escapes, .input and .local, functions, fallbacks, errors.' },
  { slug: 'playground', kicker: 'Playground', title: 'The river, live', description: 'FTL, MessageFormat 2, the CST inspector, the CLDR locale API and the wasm core.' },
  { slug: 'recipes', kicker: 'Recipes', title: 'Short answers, run by the engine', description: 'Plurals, lists, dates, units, currencies, locale tags — each output computed at build time.' },
  { slug: 'specs', kicker: 'Specifications', title: 'The contracts, rendered', description: 'Eleven normative technical contracts, searchable and anchored.' },
  { slug: 'versions', kicker: 'Versions', title: 'The shipped fleet', description: 'Every leg’s current version, what it carries, and the release process.' },
  { slug: 'blog', kicker: 'Blog', title: 'Releases and notes from the rhoella fleet', description: 'Announcements, waves and the road behind the engine.' },
  { slug: 'about', kicker: 'About', title: 'ῥοία, rhoia — the flow', description: 'Where the name comes from, and how four runtimes keep one semantic.' },
  { slug: 'faq', kicker: 'FAQ', title: 'Questions, answered plainly', description: 'The Fluent subset, the sealed CLDR package, the number boundary, the four runtimes.' },
  { slug: 'why', kicker: 'Why rhoella', title: 'Same message. Same bytes. Every runtime.', description: 'One localization semantic across Ruby, Rust, TypeScript and Python, over a sealed CLDR data layer with no ICU.' },
  { slug: 'conformance', kicker: 'Conformance', title: 'Evidence, row by row', description: 'MessageFormat 2, the Fluent behaviour suite, the CLDR family oracles, the ICU gates and the ICU4X harness.' },
  { slug: 'benchmarks', kicker: 'Benchmarks', title: 'Measured, not claimed', description: 'rhoella against fluent-rs, ICU4X, fluent.js and intl-messageformat on the same sources.' },
  { slug: 'data', kicker: 'Data', title: 'The locale layer, sealed', description: 'rhoella-cldr: the sealed CLDR 49.1 package, the subset builder and the verified loaders.' },
  { slug: 'use-cases', kicker: 'Use cases', title: 'Where rhoella is used', description: 'Polyglot teams, browser and edge, normative publishing, editors and agents, offline and verifiable.' },
  { slug: 'attribution', kicker: 'Attribution', title: 'Standing on upstream shoulders', description: 'Upstream fixtures, Unicode CLDR, and the site’s tools and typefaces.' },
  { slug: 'search', kicker: 'Search', title: 'Find a page, a heading, a term', description: 'The whole site — pages, specs, recipes and blog sections — indexed in the browser.' },
]

const xml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Greedy wrap: approximate the serif advance (≈0.52 × font size).
function wrapTitle(text, fontSize, maxWidth) {
  const words = String(text).split(/\s+/)
  const maxChars = Math.floor(maxWidth / (fontSize * 0.52))
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (next.length <= maxChars || !line) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

function wrapBody(text, fontSize, maxWidth) {
  const words = String(text).split(/\s+/)
  const maxChars = Math.floor(maxWidth / (fontSize * 0.5))
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (next.length <= maxChars || !line) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

function cardSvg({ kicker, title, description }) {
  // Fit the title: try 72px down to 44px until it wraps into ≤3 lines.
  let fontSize = 72
  let titleLines = wrapTitle(title, fontSize, 1040)
  while (titleLines.length > 3 && fontSize > 44) {
    fontSize -= 4
    titleLines = wrapTitle(title, fontSize, 1040)
  }
  const lineHeight = Math.round(fontSize * 1.12)
  const titleTop = 236
  const titleBottom = titleTop + (titleLines.length - 1) * lineHeight
  const descLines = wrapBody(description, 24, 1000).slice(0, 2)
  const descTop = Math.max(titleBottom + 56, 470)

  const lines = titleLines
    .map(
      (line, i) =>
        `<text x="60" y="${titleTop + i * lineHeight}" font-family="Georgia, 'Times New Roman', 'DejaVu Serif', serif" font-size="${fontSize}" font-weight="600" letter-spacing="-1.5" fill="${INK}">${xml(line)}</text>`,
    )
    .join('\n  ')

  const desc = descLines
    .map(
      (line, i) =>
        `<text x="60" y="${descTop + i * 32}" font-family="'Helvetica Neue', Helvetica, Arial, 'DejaVu Sans', sans-serif" font-size="24" fill="${INK_SOFT}">${xml(line)}</text>`,
    )
    .join('\n  ')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="wl" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${CURRENT}"/>
      <stop offset="0.55" stop-color="${CURRENT}" stop-opacity="0.45"/>
      <stop offset="1" stop-color="${CURRENT}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${CHALK}"/>
  <line x1="60" y1="104" x2="1140" y2="104" stroke="${RULE}" stroke-width="1.5"/>
  <line x1="60" y1="556" x2="1140" y2="556" stroke="${RULE}" stroke-width="1.5"/>

  <g transform="translate(60 46)">
    <rect width="44" height="44" rx="9" fill="${CURRENT}"/>
    <g transform="scale(1.375)" fill="none" stroke="${CHALK}" stroke-width="2.6" stroke-linecap="round">
      <path d="M11 26c0-9 1-16 4-19"/>
      <path d="M15 7c5.2-2.6 12-.4 12 4.6 0 5.4-6.8 8.4-12 5.8"/>
    </g>
  </g>
  <text x="118" y="76" font-family="Menlo, 'DejaVu Sans Mono', monospace" font-size="19" fill="${CURRENT}">www.rhoella.org</text>
  <text x="1140" y="76" text-anchor="end" font-family="Menlo, 'DejaVu Sans Mono', monospace" font-size="17" letter-spacing="2" fill="${GRAPHITE}">${xml(String(kicker).toUpperCase())}</text>

  <rect x="60" y="${titleTop + titleLines.length * lineHeight - 8}" width="320" height="4" rx="2" fill="url(#wl)"/>
  ${lines}

  ${desc}

  <text x="60" y="596" font-family="Menlo, 'DejaVu Sans Mono', monospace" font-size="15" fill="${GRAPHITE}">Rhoella — the localization engine for normative publishing · one semantic, four runtimes</text>
</svg>`
}

// Blog posts: read the frontmatter title from src/content/blog/*.md.
function blogCards() {
  const dir = resolve(root, 'src/content/blog')
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const raw = readFileSync(resolve(dir, file), 'utf8')
      const match = raw.match(/^---\n([\s\S]*?)\n---/)
      const data = match ? (yamlLoad(match[1]) ?? {}) : {}
      const id = file.replace(/\.md$/, '')
      return {
        slug: `blog-${id}`,
        kicker: `Blog · ${id.slice(0, 10)}`,
        title: data.title ?? id,
        description: data.description ?? 'Releases and notes from the rhoella fleet.',
      }
    })
}

// Specifications: the nine contracts (titles mirror src/lib/specs.ts).
const SPEC_CARDS = [
  { slug: 'spec-fluent-engine', title: 'The Fluent engine', description: 'The FTL subset, the v3 line-machine parser, the AST, the Bundle API and resolution.' },
  { slug: 'spec-locale-data-package', title: 'The sealed CLDR data package', description: 'The code/data boundary, the manifest schema, the artifact inventory and the seal.' },
  { slug: 'spec-messageformat2', title: 'MessageFormat 2 — the v1 core subset', description: 'The MF2 grammar, the mapped function registry, the fallback law and the oracle.' },
  { slug: 'spec-number-format', title: 'Numbers, plurals, RBNF', description: 'The number boundary, the number config, TR35 plural rules and RBNF.' },
  { slug: 'spec-collation', title: 'UCA 16 collation and tailorings', description: 'The DUCET root table, the CLDR 49 tailorings, sort keys and collation search.' },
  { slug: 'spec-units-and-currencies', title: 'Units and currencies', description: 'The units vocabulary, the currency vocabulary and the {0} host boundary.' },
  { slug: 'spec-dates', title: 'Calendars, date patterns, relative dates', description: 'Calendar symbols, date patterns, intervals, relative dates and time zones.' },
  { slug: 'spec-locale-surfaces', title: 'Display names, lists, delimiters', description: 'Display names, list-pair composition and the delimiters family.' },
  { slug: 'spec-punctuation-profile', title: 'Punctuation profiles', description: 'The construct grammar, the role vocabulary and the provenance tiers.' },
  { slug: 'spec-native-engine', title: 'The native engine', description: 'The magnus extension, the platform gems, the stable-API fallback and Ractors.' },
  { slug: 'spec-cli', title: 'The rhoella command line', description: 'lint, validate, cldr verify and locales, version and help — exit codes and resolution.' },
]

const cards = [
  ...PAGES,
  ...blogCards(),
  ...SPEC_CARDS.map((s) => ({ ...s, kicker: 'Specification' })),
]

mkdirSync(outDir, { recursive: true })
for (const card of cards) {
  const svg = cardSvg(card)
  const out = resolve(outDir, `${card.slug}.png`)
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(out)
  console.log(`og: ${card.slug}.png`)
}
console.log(`og: ${cards.length} cards written to public/og/`)
