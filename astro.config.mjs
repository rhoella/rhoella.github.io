import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { satteri } from '@astrojs/markdown-satteri'

// Spec documents are synced verbatim from the rhoella gem's docs/ and
// cross-reference each other by file name ([docs/dates.md](dates.md)).
// On the site every spec lives at /specs/<slug>/ (slug = file stem), so
// rewrite those relative .md links to the rendered page.
const specLinkPlugin = {
  name: 'rhoella-spec-links',
  element: {
    filter: ['a'],
    visit(node, ctx) {
      const href = node.properties && node.properties.href
      if (typeof href === 'string') {
        const m = /^(?:\.\/)?([a-z0-9-]+)\.md(#[^#]*)?$/.exec(href)
        if (m) ctx.setProperty(node, 'href', `/specs/${m[1]}/${m[2] || ''}`)
      }
    },
  },
}

export default defineConfig({
  site: 'https://www.rhoella.org',
  integrations: [vue(), sitemap()],
  // The customer-first IA (2026-12-31): /compare became /why and /board
  // became /conformance. Static meta-refresh pages keep the old URLs
  // alive for bookmarks, search results and external links.
  redirects: {
    '/compare': '/why/',
    '/board': '/conformance/',
  },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  markdown: {
    processor: satteri({ hastPlugins: [specLinkPlugin] }),
    // Dual Shiki themes: light tokens in the light scheme, dark tokens
    // under html.dark (switched in global.css via the --shiki-* vars).
    shikiConfig: {
      themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
    },
  },
  security: {
    csp: {
      // Scripts stay hash-locked ('self' + Astro's inline-script hashes);
      // 'wasm-unsafe-eval' lets the WebAssembly bench instantiate the
      // rhoella/wasm module (it does not allow eval() of JS strings).
      // Resources override the defaults, so 'self' must be listed.
      // Styles allow inline because the Vue islands toggle v-show styles
      // and Astro's own view-transition plumbing sets style attributes.
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"] },
      styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
      ],
    },
  },
  vite: { plugins: [tailwindcss()] },
})
