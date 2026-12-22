import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://www.rhoella.org',
  integrations: [vue(), sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  markdown: {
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
