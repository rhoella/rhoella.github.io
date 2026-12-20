# rhoella.github.io

The site at **www.rhoella.org** — the home of Rhoella, the minimal
Fluent (FTL) engine for Metanorma.

Astro 7 + Vue 3 + Tailwind 4, deployed to GitHub Pages by
`.github/workflows/deploy.yml`. The `src/lib/rhoella-engine.ts` file is
**vendored** from `rhoella/rhoella-ts@main` (`src/index.ts`, the pure,
platform-free core) and carries a provenance header — re-vendor from
the runtime repo, never edit it here. The playground's presets live in
`src/lib/bench-presets.ts` with fixture citations; their outputs are
transcribed from runs of the vendored engine.

`src/wasm/rhoella-wasm/` is the **vendored** wasm-bindgen build of
`rhoella/rhoella-rs` `crates/wasm` (`wasm-pack build crates/wasm --target web`):
`WasmBundle` for Fluent and `mf2_format` for MessageFormat 2. It powers
the wasm bench on `/playground` — re-vendor it from rhoella-rs, never edit
it here.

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
