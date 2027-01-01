# rhoella.github.io

The site at **www.rhoella.org** — the home of Rhoella, the minimal
Fluent (FTL) engine for Metanorma.

Astro 7 + Vue 3 + Tailwind 4, deployed to GitHub Pages by
`.github/workflows/deploy.yml`. The engines are the published npm package
[`rhoella`](https://www.npmjs.com/package/rhoella): `src/lib/rhoella-engine.ts`
re-exports `rhoella/browser` (the pure, platform-free core) and the wasm bench
imports `rhoella/wasm` (the Rust core compiled to WebAssembly, shipped inside
the package since 0.3.59). The playground's presets live in
`src/lib/bench-presets.ts` and `src/lib/mf2-presets.ts` with fixture
citations; the CLDR demo subset under `public/cldr/` is copied verbatim from
the sealed `rhoella-cldr` package by rhoella-ts's
`scripts/build-cldr-subset.mjs` (the manifest seal verifies every read). The
subset carries the text-tool root artifacts (segmentation, transforms, unit
conversion) for the wasm bench's **Text tools (wasm)** tab
(`src/islands/WasmTools.vue`): each tool asks `WasmCldrLoader` for its own
family on demand, and `src/lib/cldr-demo.ts` leaves those artifacts out of
the playground's eager demo fetch (`LAZY_DEMO_ARTIFACTS`).

## Develop

```sh
npm install
npm run dev
```

## Checks (same as CI)

```sh
npm run check             # astro check (types + diagnostics)
npm run check:presets     # every playground preset + quickstart through the engine
npm run check:state       # the Copy-link URL-fragment state codec
npm run build             # build + the NewsML-G2 feed + the search index
npm run check:budget      # weight budgets: JS chunks, CSS, wasm, total dist
npm run check:conformance # routes, home-page chrome, internal link integrity
npm run check:links       # external link checker (registry and doc links)
npm audit --omit=dev --audit-level=high
npm run preview -- --port 4321   # then, in another shell:
npm run check:e2e         # Chromium smoke: every sitemap page + the playground benches + search
npm run check:a11y        # axe-core WCAG 2.0/2.1 A + AA over the key pages
```

## Content conventions

- **Specifications**: `src/content/specs/` is a synced copy of the nine
  `docs/*.md` contracts from the `rhoella/rhoella` gem; the title / word-count
  metadata is in `src/lib/specs.ts`. Rendered at `/specs/<slug>/` from the
  content collection; the heading anchors feed the client-side search
  (`/specs/search-index.json`). When the gem's docs change, re-copy the files
  and update the word counts.
- **Conformance numbers**: every count on the site comes from
  `src/lib/conformance.ts` (39 parser fixtures, 172 behavior asserts, 7
  skipped, 113 resolution vectors …) and each carries its evidence link.
- **Computed examples**: the guide's lesson outputs, the MF2 lesson, the
  recipes page and the quickstart outputs are computed at build time by the
  same engine the playground runs (with the demo CLDR subset attached via
  `src/lib/cldr-demo-server.ts`) — never transcribed by hand.
- **OG images**: `npm run og` renders `public/og/*.png` from an SVG card
  (one per page, blog post and spec); `npm run icons` rasterizes
  `public/favicon.svg` into the touch/192/512 icons. Both are committed;
  re-run after adding a page or changing a title.
- **Playground state**: each bench's *Copy link* encodes its state in the URL
  fragment (`#ftl~<base64url JSON>`, `#mf2~…`, `#cst~…`, `#wasm~…` —
  `src/lib/share-state.ts`), the address bar follows edits while the bench is
  the visible tab, and a localStorage draft (`rhoella.playground.v1.<syntax>`)
  survives a reload; *Reset* clears the draft and returns to the default
  preset. The wasm bench attaches the same `/cldr/` demo subset through
  `set_cldr_manifest` / `add_cldr_artifact` and takes its message inventory
  and attribute names from the bundle's own `message_ids()` /
  `message_attributes()` (rhoella 0.3.60); `src/lib/highlight.ts` and
  `editor.ts` are shared between the pure and wasm FTL editors.
- **Search**: `scripts/build-search-index.mjs` runs after `astro build` and
  writes `dist/search-index.json` (every page's title, description and h2/h3
  headings with their anchor ids); the `/search` page's `SiteSearch.vue`
  island filters it in the browser and keeps the query in `?q=`. The `/specs`
  page keeps its scoped `SpecSearch`.
- **FTL editor**: `src/components/FtlEditor.vue` is shared by the pure and
  wasm benches — highlight overlay, line-number gutter (scrolled with the
  text), sandbar marks on junk / error lines (`markedLines` from
  `src/lib/ftl-diagnostics.ts`), Tab-indent with ⌘/Ctrl+Tab as the escape,
  and ⌘/Ctrl+Enter emitting `run` (the benches copy the probe output).
- **Accessibility**: `check:a11y` runs axe-core (WCAG 2.0/2.1 A + AA) on the
  key pages; Shiki renders dual themes (`github-light-high-contrast` /
  `github-dark-high-contrast`, switched by the `--shiki-dark` vars in
  `global.css`); `.spec-body table` gets `tabindex="0"` from the Layout
  script so the horizontal scroll is keyboard-reachable.
- **CSP**: `security.csp` in `astro.config.mjs` emits a hashed
  `content-security-policy` meta tag (scripts hash-locked; `'wasm-unsafe-eval'`
  lets the WebAssembly bench instantiate the wasm core; styles allow inline
  for the Vue islands and the view-transition plumbing).

## Deploy

Push to `main` (or dispatch the workflow). Pages serves via the
`rhoella.github.io` → `www.rhoella.org` CNAME.

## Neighbors

www.kaleidl.org — the LADL (MN 112) labeling engine whose label
catalogs rhoella resolves. Its repo: `kaleidl/kaleidl.github.io`.
