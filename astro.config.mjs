import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://www.rhoella.org',
  integrations: [vue(), sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  security: {
    csp: {
      // Scripts stay hash-locked ('self' + Astro's inline-script hashes);
      // styles allow inline because the Vue islands toggle v-show styles
      // and Astro's own view-transition plumbing sets style attributes.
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
