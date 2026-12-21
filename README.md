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
the sealed `rhoella-cldr` package.

## Develop

```sh
npm install
npm run dev
```

## Deploy

Push to `main` (or dispatch the workflow). Pages serves via the
`rhoella.github.io` → `www.rhoella.org` CNAME.

## Neighbors

www.kaleidl.org — the LADL (MN 112) labeling engine whose label
catalogs rhoella resolves. Its repo: `kaleidl/kaleidl.github.io`.
