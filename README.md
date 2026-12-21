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
the sealed `rhoella-cldr` package (the manifest seal verifies every read).

## Develop

```sh
npm install
npm run dev
```

## Checks (same as CI)

```sh
npm run check             # astro check (types + diagnostics)
npm run check:presets     # every playground preset + quickstart through the engine
npm run build             # build + the NewsML-G2 feed
npm run check:budget      # weight budgets: JS chunks, CSS, wasm, total dist
npm run check:conformance # routes, home-page chrome, internal link integrity
npm run check:links       # external link checker (registry and doc links)
npm audit --omit=dev --audit-level=high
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
- **CSP**: `security.csp` in `astro.config.mjs` emits a hashed
  `content-security-policy` meta tag (scripts hash-locked; styles allow inline
  for the Vue islands and the view-transition plumbing).

## Deploy

Push to `main` (or dispatch the workflow). Pages serves via the
`rhoella.github.io` → `www.rhoella.org` CNAME.

## Neighbors

www.kaleidl.org — the LADL (MN 112) labeling engine whose label
catalogs rhoella resolves. Its repo: `kaleidl/kaleidl.github.io`.
