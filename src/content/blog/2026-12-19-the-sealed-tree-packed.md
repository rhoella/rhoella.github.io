---
author: "Rhoella Team"
title: "The sealed tree, packed: 80 MiB of CLDR in a 7 MB crate"
description: "crates.io refuses uploads over 10 MiB. The rhoella-cldr Rust crate embeds the entire sealed data tree at compile time — 83 MB of JSON — so the crate now ships it as a deterministic zstd payload that build.rs unpacks into OUT_DIR."
categories: ["engineering"]
---

The `rhoella-cldr` Rust crate is a wrapper around the sealed CLDR tree:
the JSON artifacts are embedded at compile time (`include_bytes!`) so a
binary carrying the crate needs no filesystem at runtime. That worked
fine until the tree itself grew past crates.io's upload cap.

## Why the tree is embedded

The crate's contract is that a binary carrying it needs no filesystem at
runtime. The sealed tree is a directory of checksummed JSON with a
manifest that names every artifact's digest — a loader that reads it from
a path is a loader that trusts whatever path it was handed — and the
engines are meant to work inside sealed, offline deployments: the
Metanorma toolchain ships as tebako binaries, and an embedded Rust core
wants the same. Embedding the files at compile time turns the data into
part of the binary, verified against the same manifest when any read
happens, with no install step to forget and no directory to point at.

## The wall

crates.io rejects any upload above **10,485,760 bytes** (10 MiB). By
v0.2.38 the sealed tree in `data/` is 83 MB, and the previous crate —
which embedded the tree file-by-file through a symlink and a generated
`include_bytes!` table — packaged to **10,615,435 bytes**. Publish
response: `413 Payload Too Large`.

The data could not shrink: every artifact is checksum-sealed and the
manifest is the contract. The packaging had to change.

The overshoot was small — 129,675 bytes over the cap, about 1.2% of it —
which is why the answer was a container rather than a diet: the tree has
to stay whole, so the same sealed bytes had to travel compressed. The
payload does: at 7,257,465 bytes, the crate leaves roughly 3.2 MB of
headroom under the limit.

## The payload

`tools/bake_crate_payload.rb` packs the sealed `data/` tree into a
single `rust/payload.tar.zst`:

- a tar with sorted entries, fixed mtime (2006-07-24), uid/gid 0, no
  uname/gname — deterministic byte for byte;
- compressed with `zstd -19` to **7,257,465 bytes** (~7.3 MB) — the
  crate now sits comfortably under the cap;
- committed beside the crate source, listed in `Cargo.toml`'s
  `include = [...]`.

`build.rs` reverses it at compile time: decode the zstd stream, unpack
the tar into `OUT_DIR/data`, walk it to generate the `(manifest key,
include_bytes! path)` table, and emit it as `embedded.rs`. The runtime
loader is unchanged — the same sealed bytes, the same SHA-256
verification, the same `manifest.json` seal.

```toml
# rust/Cargo.toml
include = ["src/**", "tests/**", "build.rs", "Cargo.toml", "payload.tar.zst"]
build = "build.rs"

[build-dependencies]
tar = "0.4"
zstd = "0.13"
```

The payload is not a second copy of the data — it is the same sealed
tree, bytes for byte, in a container. `verify_cldr.rb` still walks the
seal, every read still recomputes the artifact's SHA-256 against
`manifest.json`, and the manifest is unchanged; only the way the bytes
reach the compiler is different. And because the tar fixes every header
field and the zstd level is pinned, the committed payload is
byte-stable: a re-bake reproduces the file, so the payload can be
diffed and gated like any other committed artifact.

At build time the unpack happens once per build into `OUT_DIR`, the
generated `embedded.rs` is compiled in, and the compressed payload
itself stays out of the binary — what a consumer's binary carries is the
same uncompressed JSON it always carried.

## Two details that bit

**Tar headers carry their own checksum.** The bake tool stamps a fixed
mtime onto each header after writing the archive — and any byte edit to
a tar header invalidates the 8-byte checksum field, so the header
checksum is recomputed (the field treated as spaces, then written back
as `%06o\0 `). Without that, `tar::Archive::unpack` fails with an
"archive header checksum mismatch".

**Windows paths in `include_bytes!`.** The generated table passes each
path through `{:?}` — Rust's debug string escaping — so a backslash in a
Windows path cannot be read as an escape inside the macro invocation.
A nice detail to carry into every generated-code path.

Both details exist because the payload is required to be reproducible: a
tar that recorded the bake machine's timestamps and user ids would
change its bytes with every run, and a generated-code path that behaved
differently on Windows would make the crate fail to build there.

## The result

`rhoella-cldr` 0.2.38 published on crates.io with the same sealed data
as the RubyGems, npm, and PyPI wrappers — no manifest changes, no
artifact changes, just a crate payload that fits. The
`tools/bake_crate_payload.rb` bake joins the offline pipeline beside
`bake_delta.rb` and `verify_cldr.rb`, so any re-bake can reproduce the
payload's exact bytes.

For a consumer of the crate nothing about the API changed: the generated
table maps the same manifest keys to `include_bytes!` paths, and the
runtime loader is unchanged — the same sealed bytes, the same SHA-256
verification, the same `manifest.json` seal. What changed is the path the
bytes take to the compiler. The gate that keeps it honest is the bake's
own: `bake_all.rb` runs `bake_crate_payload.rb` in the canonical order —
after the family bakes and the delta, before `verify_cldr.rb` — and a
re-bake run fails if `data/` or `rust/payload.tar.zst` is left dirty, so
the committed payload is known to be the output of the pipeline.
