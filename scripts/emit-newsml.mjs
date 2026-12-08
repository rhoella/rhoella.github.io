// Emits this site's NewsML-G2 spoke repository via the newsmlg2 library
// API, read from spoke.yaml: the dated posts under contentDir become one
// NewsItem each (filename date authoritative), rendered to XHTML with
// marked. Runs after `astro build` so outDir ships with dist/.
import { readFileSync } from 'node:fs'
import { load as yamlLoad } from 'js-yaml'
import { marked } from 'marked'
import { emitNewsml, loadMarkdownPosts, validateOutput } from 'newsmlg2'

const cfg = yamlLoad(readFileSync('spoke.yaml', 'utf8'))
const n = emitNewsml({
  spoke: { id: cfg.id, name: cfg.name, base: cfg.base, postsPath: cfg.postsPath },
  posts: loadMarkdownPosts({ contentDir: cfg.contentDir }),
  outDir: cfg.outDir,
  renderBody: (md) => marked.parse(md, { async: false }),
})
const errors = validateOutput(cfg.outDir)
if (errors.length) {
  for (const e of errors) console.error(`newsml: ${e}`)
  process.exit(1)
}
console.log(`newsml: ${n} item(s) -> ${cfg.outDir}`)
