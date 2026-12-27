/*
 * MessageFormat 2 presets for the playground. The sources are cases from
 * rhoella's 182-case MF2 oracle (rhoella/rhoella
 * testsuite/fuzz/mf2-oracle.json) — the same shapes the four runtimes
 * replay in CI.
 */

export interface Mf2Preset {
  id: string
  label: string
  description: string
  source: string
  args: string
}

export const MF2_PRESETS: Mf2Preset[] = [
  {
    id: 'hello',
    label: 'Variable',
    description: 'A simple message with a variable placeholder (hello {$place}).',
    source: 'hello {$place}',
    args: '{\n  "place": "world"\n}',
  },
  {
    id: 'quoted',
    label: 'Quoted literal',
    description: 'A quoted literal placeholder {|world|}.',
    source: 'hello {|world|}',
    args: '{}',
  },
  {
    id: 'escapes',
    label: 'Escapes',
    description: 'The four MF2 escapes: \\\\ \\{ \\| \\}.',
    source: 'hello {|a\\|b \\\\ c|}',
    args: '{}',
  },
  {
    id: 'local',
    label: '.local declaration',
    description: 'A local declared from a quoted literal and used in the {{ body }}.',
    source: '.local $name = {|Ada|} {{Hello, {$name}!}}',
    args: '{}',
  },
  {
    id: 'input-number',
    label: '.input + :number',
    description: 'An input annotated :number. The playground attaches the sealed CLDR demo subset on load, so 1234.5 formats as 1,234.5.',
    source: '.input {$n :number} {{Total: {$n}}}',
    args: '{\n  "n": "1234.5"\n}',
  },
  {
    id: 'number-options',
    label: ':number options',
    description: 'A number literal with options (minimumFractionDigits=2).',
    source: '{1234.5 :number minimumFractionDigits=2}',
    args: '{}',
  },
  {
    id: 'spellout',
    label: ':spellout function',
    description: 'The mapped :spellout registry function.',
    source: '{42 :spellout}',
    args: '{}',
  },
  {
    id: 'match-plural',
    label: '.match selection',
    description: 'An annotated input selected by exact number, then CLDR plural category, then the catch-all. Try n = 1.',
    source: '.input {$n :number} .match $n 1 {{just one}} one {{one item}} * {{{$n} items}}',
    args: '{\n  "n": 3\n}',
  },
  {
    id: 'currency',
    label: ':currency function',
    description: 'The CLDR currency pattern and fraction digits (currency=USD).',
    source: '{1234.5 :currency currency=USD}',
    args: '{}',
  },
  {
    id: 'date',
    label: ':date function',
    description: 'An ISO-8601 literal through the CLDR date skeleton (year, short month, day).',
    source: '{|2026-12-27| :date year=numeric month=short day=numeric}',
    args: '{}',
  },
  {
    id: 'markup',
    label: 'Markup',
    description: 'Markup placeholders ({#b}…{/b}) carry structure: nothing in the string, a part for the host.',
    source: '{#b}Hello{/b}, {$name}!',
    args: '{\n  "name": "Ada"\n}',
  },
]
