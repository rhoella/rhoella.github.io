---
author: "Rhoella Team"
title: "Packing 80 MiB of sealed CLDR into a 7 MB crate"
description: "crates.io caps uploads at 10 MiB. The rhoella-cldr crate ships the 83 MB sealed tree as a 7.3 MB zstd payload unpacked by build.rs."
categories: ["engineering"]
---

How do you ship an 83 MB sealed data tree inside a crate when the registry refuses anything over 10 MiB? For `rhoella-cldr` the answer was to compress it — and to make the compressed bytes reproducible.

The `rhoella-cldr` Rust crate is a wrapper around the sealed CLDR tree. The JSON artifacts are embedded at compile time (`include_bytes!`), so a binary carrying the crate needs no filesystem at runtime. That worked fine until the tree itself grew past crates.io's upload cap. If you publish a Rust binary that embeds the sealed tree, you would have hit the same wall.

## Why the tree is embedded

The crate's contract is that a binary carrying it needs no filesystem at runtime. The sealed tree is a directory of checksummed JSON with a manifest that names every artifact's digest. A loader that reads it from a path trusts whatever path it was handed. The engines are meant to work inside sealed, offline deployments: the Metanorma toolchain ships as tebako binaries, and an embedded Rust core wants the same. Embedding the files at compile time turns the data into part of the binary. It is verified against the same manifest when any read happens, with no install step to forget and no directory to point at.

## The wall

crates.io rejects any upload above **10,485,760 bytes** (10 MiB). By v0.2.38 the sealed tree in `data/` is 83 MB. The previous crate reached **10,615,435 bytes**: it embedded the tree file-by-file through a symlink and a generated `include_bytes!` table. The publish response was `413 Payload Too Large`.

We could not shrink the data. Every artifact is checksum-sealed and the manifest is the contract, so the packaging had to change.

The overshoot was small — 129,675 bytes over the cap, about 1.2% of it. That is why we reached for a container rather than a diet. The tree has to stay whole, so the same sealed bytes had to travel compressed. They do. At 7,257,465 bytes, the crate leaves roughly 3.2 MB of headroom under the limit.

## The payload

We pack the sealed `data/` tree into a single `rust/payload.tar.zst` with [`tools/bake_crate_payload.rb`](https://github.com/rhoella/rhoella-cldr/blob/main/tools/bake_crate_payload.rb):

- a tar with sorted entries, fixed mtime (2006-07-24), uid/gid 0, no uname/gname — deterministic byte for byte;
- compressed with `zstd -19` to **7,257,465 bytes** (~7.3 MB) — the crate now sits comfortably under the cap;
- committed beside the crate source, listed in `Cargo.toml`'s `include = [...]`.

`build.rs` reverses it at compile time. It decodes the zstd stream, unpacks the tar into `OUT_DIR/data`, walks the tree to generate the `(manifest key, include_bytes! path)` table, and emits it as `embedded.rs`. The runtime loader is unchanged: the same sealed bytes, the same SHA-256 verification, the same `manifest.json` seal.

```toml
# rust/Cargo.toml
include = ["src/**", "tests/**", "build.rs", "Cargo.toml", "payload.tar.zst"]
build = "build.rs"

[build-dependencies]
tar = "0.4"
zstd = "0.13"
```

The payload is not a second copy of the data. It is the same sealed tree, bytes for byte, in a container. `verify_cldr.rb` still walks the seal, every read still recomputes the artifact's SHA-256 against `manifest.json`, and the manifest is unchanged. Only the way the bytes reach the compiler is different. And because the tar fixes every header field and the zstd level is pinned, the committed payload is byte-stable: a re-bake reproduces the file, so you can diff and gate it like any other committed artifact.

At build time the unpack happens once per build into `OUT_DIR`, the generated `embedded.rs` is compiled in, and the compressed payload itself stays out of the binary. What your binary carries is the same uncompressed JSON it always carried.

## Two details that bit

**Tar headers carry their own checksum.** The bake tool stamps a fixed mtime onto each header after writing the archive. Any byte edit to a tar header invalidates the 8-byte checksum field, so the header checksum is recomputed (the field treated as spaces, then written back as `%06o\0 `). Without that, `tar::Archive::unpack` fails with an "archive header checksum mismatch".

**Windows paths in `include_bytes!`.** The generated table passes each path through `{:?}` — Rust's debug string escaping. That way a backslash in a Windows path cannot be read as an escape inside the macro invocation. A nice detail to carry into every generated-code path.

Both details exist because the payload must be reproducible. A tar that recorded the bake machine's timestamps and user ids would change its bytes with every run. A generated-code path that behaved differently on Windows would make the crate fail to build there.

## The result

`rhoella-cldr` 0.2.38 published on [crates.io](https://crates.io/crates/rhoella-cldr) with the same sealed data as the RubyGems, npm and PyPI wrappers: no manifest changes, no artifact changes, just a crate payload that fits. The bake joins the offline pipeline beside `bake_delta.rb` and `verify_cldr.rb`, so any re-bake can reproduce the payload's exact bytes.

For a consumer of the crate nothing about the API changed. The generated table maps the same manifest keys to `include_bytes!` paths, and the runtime loader is unchanged — the same sealed bytes, the same SHA-256 verification, the same `manifest.json` seal. What changed is the path the bytes take to the compiler.

## Compatibility and known issues

The change touches only the crate packaging. The RubyGems, npm and PyPI wrappers are unaffected: the sealed JSON is byte-identical across all four. The crate build now has `tar` and `zstd` as build-dependencies (see the `Cargo.toml` excerpt above). The payload is required at build time: it is committed beside the crate source and listed in `include`, so both the published package and a git checkout carry it.

When `data/` changes, the payload must be re-baked. `bake_all.rb` runs `bake_crate_payload.rb` in the canonical order — after the family bakes and the delta, before `verify_cldr.rb` — and a re-bake run fails if `data/` or `rust/payload.tar.zst` is left dirty, so the committed payload is known to be the output of the pipeline.

Read the [locale data package spec](/specs/locale-data-package/) for the seal contract, the [data distribution notes](https://github.com/rhoella/rhoella-cldr/blob/main/docs/data-distribution.md) for the loaders, and the [versions page](/versions/) for the current release.
