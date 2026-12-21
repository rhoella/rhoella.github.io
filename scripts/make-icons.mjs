#!/usr/bin/env node
/*
 * Rasterize the site mark (public/favicon.svg) into the PNG icons the
 * manifest and iOS/Android home screens want: apple-touch-icon.png
 * (180), icon-192.png, icon-512.png. Run by hand; the PNGs are
 * committed under public/.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const svg = readFileSync(resolve(root, 'public/favicon.svg'))
// iOS masks the corners itself: the touch icon is full-bleed, not rounded.
const squareSvg = Buffer.from(
  svg.toString('utf8').replace('<rect width="32" height="32" rx="6" fill="#0c6b70"/>', '<rect width="32" height="32" fill="#0c6b70"/>'),
)

const targets = [
  { file: 'public/apple-touch-icon.png', size: 180, source: squareSvg },
  { file: 'public/icon-192.png', size: 192, source: svg },
  { file: 'public/icon-512.png', size: 512, source: svg },
]

for (const { file, size, source } of targets) {
  const png = await sharp(source, { density: 72 * (size / 32) })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer()
  writeFileSync(resolve(root, file), png)
  console.log(`icon: ${file} (${size}×${size})`)
}
