/**
 * The rhoella/wasm CLDR locale exports the site's wasm CLDR bench calls
 * (rhoella/rhoella-ts#109) — the subset of the module's TypeScript
 * declarations `WasmCldrBench.vue` needs, shared with `WasmPlayground.vue`
 * so the loaded module is typed once.
 */
export interface WasmCldrModule {
  set_cldr_manifest(manifest: string): void
  add_cldr_artifact(path: string, text: string): void
  plural_category(number: string, locale?: string | null, pluralType?: string | null): string
  plural_rules(locale: string, pluralType?: string | null): Record<string, string> | null
  plural_range(start: string, end: string, locale?: string | null): string
  list(items: string[], locale?: string | null, conj?: string | null, style?: string | null): string
  display_name(code: string, locale?: string | null, kind?: string | null): string | null
  number_format(locale: string): Record<string, unknown> | null
  number_symbols(locale: string): Record<string, unknown> | null
  date_pattern(locale: string, kind?: string | null, format?: string | null): string | null
  date_skeleton(locale: string, skeleton: string): string | null
  date_interval_pattern(locale: string, skeleton: string, greatestDifference: string): string | null
  date_field_name(field: string, locale?: string | null): string | null
  unit_name(unit: string, locale?: string | null, form?: string | null): string | null
  unit_pattern(unit: string, count: string, locale?: string | null, form?: string | null): string | null
  unit_compound_pattern(
    compound: string,
    count?: string | null,
    locale?: string | null,
    form?: string | null,
  ): string | null
  unit_sequence(items: string[], locale?: string | null, form?: string | null): string
  currency_name(code: string, locale?: string | null): string | null
  currency_symbol(code: string, locale?: string | null, form?: string | null): string | null
  currency_pattern(code: string, count: string, locale?: string | null): string | null
  canonical_locale(locale?: string | null): string
  week_data(locale?: string | null): Record<string, unknown> | null
}
