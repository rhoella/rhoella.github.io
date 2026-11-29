/*
 * Bench presets for the playground. The strings and argument bags in
 * this module are the single source for both the island and the tsx
 * verification lab, so the outputs the page documents are the outputs
 * the engine produces. Each preset cites the upstream behavior fixture
 * (rhoella/rhoella testsuite/upstream/behavior) whose shape it borrows;
 * every output was additionally confirmed against the vendored engine
 * before it was described in the interface copy.
 */

export interface BenchPreset {
  id: string
  label: string
  description: string
  /** Message id the probe focuses when the preset loads. */
  focus: string
  /** The named-argument JSON as the arguments editor holds it. */
  args: string
  source: string | (() => string)
}

/**
 * The billion-laughs generator for the budget preset. Levels fan out
 * `width` references per level, which demands far more than the
 * engine's Budget.LIMIT of 1000 placeables once lol3 expands. The shape
 * cites bomb.yaml ("Reference bombs / Billion Laughs").
 */
export function bombResource(levels = 6, width = 10): string {
  const lines = [
    '# Billion-laughs gauge, generated. Shape cites rhoella testsuite/',
    '# upstream/behavior/bomb.yaml: each level fans out ten references,',
    '# and the Budget of 1000 placeables stops the flood mid-pattern.',
    'lol0 = LOL',
  ]
  for (let i = 1; i <= levels; i++) {
    lines.push(`lol${i} = ${Array(width).fill(`{lol${i - 1}}`).join(' ')}`)
  }
  lines.push(`lolz = {lol${levels}}`)
  return lines.join('\n')
}

export const BENCH_PRESETS: BenchPreset[] = [
  {
    id: 'default',
    label: 'River gauge',
    description:
      'The catalog exercises variables, message attributes, a term with call parameters, a select expression and string escapes. Variant keys match as raw strings, so the [one] arm never matches the number 1 and the count of 1 falls to the default arm.',
    focus: 'greeting',
    args: '{\n  "name": "Ada",\n  "count": 3\n}',
    source: `# The river-gauge catalog: every construct the engine carries.
-brand = Rhoella
  .tagline = the flow engine
  .kind = minimal Fluent

-pilot = { $name } at the helm

hello = Current reading: Hello, { $name }!
unread = { $count ->
    [one]   { $name } has one unread message
    [3]     { $name } has exactly three unread messages
   *[other] { $name } has { $count } unread messages
}
greeting = The log reads: { -pilot(name: "Ada") }.
bare-term = The bare term falls back: { -pilot }.
signature = Sailed under { -brand.tagline } {"\\u2014"} {"\\U01F30A"} open water.`,
  },
  {
    id: 'fallbacks',
    label: 'Fallbacks',
    description:
      'The resource demonstrates every source-form fallback: an absent variable, an absent message, an unknown attribute, a cyclic reference, an unregistered function and an attributes-only message. The unknown-attribute shape cites attributes.yaml.',
    focus: 'cycle',
    args: '{}',
    source: `# Fallback shapes: the river going around a stone.
# The unknown-attribute shape cites rhoella testsuite/upstream/
# behavior/attributes.yaml; every output is engine-verified.
foo = Foo
bar = Bar
  .attr = Bar Attribute
cap =
  .short = CAP
  .long = Caption text
missing-var = Value: { $absent }.
missing-msg = Ref: { ghost }.
missing-attr = Attr: { bar.absent }.
cycle = { cycle }
func = Gauge: { NUMBER(3) }.
sail = The ship sails { -vessel }.

-vessel = { $ship ->
   [she] she
  *[other] it
}`,
  },
  {
    id: 'select',
    label: 'Select and plurals',
    description:
      'The selectors are a string, a number and two literals, and the missing selector falls to its default arm. Variant keys match as raw strings, which cites select_expression.yaml and literals.yaml; the engine registers no plural rules.',
    focus: 'nested',
    args: '{\n  "selector": 0,\n  "size": "big"\n}',
    source: `# Select expressions: variant keys match as raw strings, and the
# engine registers no plural rules. Cites rhoella testsuite/upstream/
# behavior/select_expression.yaml and literals.yaml.
string-sel = { $selector ->
    [a] A
   *[b] B
}
number-sel = { $selector ->
    [0] Zero
    [1] One
   *[other] Many
}
literal-sel = { "a" ->
    [a] Literal A
   *[b] Literal B
}
missing-sel = { $none ->
    [a] A
   *[b] B (no selector)
}
nested = { $size ->
    [big] { number-sel }
   *[small] Small gauge
}`,
  },
  {
    id: 'bomb',
    label: 'Budget bomb',
    description:
      'A generator builds the billion-laughs cascade in memory, and the budget of 1000 placeables stops the expansion. Levels through lol2 resolve; lol3 and everything above raises the ResolutionError "too many placeables", which cites bomb.yaml.',
    focus: 'lolz',
    args: '{}',
    source: bombResource,
  },
]
