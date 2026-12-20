/* tslint:disable */
/* eslint-disable */

/**
 * A Fluent bundle in WebAssembly: add FTL resources, then format
 * messages or attributes with string variables.
 */
export class WasmBundle {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Parse and add an FTL resource. Parser junk and duplicate ids are
     * recorded on the bundle's error list (the core semantics); an
     * invalid argument is a JS error.
     */
    add_resource(source: string): void;
    /**
     * The bundle's parse / override error records: `[{ type, desc }]`.
     */
    errors(): Array<any>;
    /**
     * Format a message (optionally one of its attributes) with a string
     * variable map (`{ name: "value" }`). Returns the rendered string —
     * `null` for a no-value message.
     */
    format(id: string, attribute?: string | null, vars?: any | null): string | undefined;
    /**
     * Whether the bundle defines a message.
     */
    has_message(id: string): boolean;
    /**
     * A new bundle for a locale (default "en-US"); the locale feeds the
     * plural-category selector arm.
     */
    constructor(locale?: string | null);
}

/**
 * Register one CLDR artifact's JSON text for the in-memory package
 * (see `set_cldr_manifest`), keyed by its manifest path — for example
 * `plural-rules.json`, `number-symbols.json`, `units/en.json`.
 */
export function add_cldr_artifact(path: string, text: string): void;

/**
 * Format a MessageFormat 2 message (the v1 core subset, rhoella/rhoella#269)
 * — the same contract as `rhoella::mf2_format`: the source pattern, a
 * string params map (omitted or null for none), and a locale (default
 * "en-US"). A malformed message is a JS error (the syntax error message).
 */
export function mf2_format(source: string, params?: any | null, locale?: string | null): string;

/**
 * Supply the sealed CLDR data package from host strings — there is no
 * filesystem in the browser: pass the package's `manifest.json` text
 * first, then each artifact's JSON text by its manifest path with
 * `add_cldr_artifact`. Reads stay checksum-verified against the manifest
 * seal (a mismatch is a JS error). With the package attached, the
 * locale surfaces work in wasm: Fluent's numeric plural select and
 * MF2's `:number` / `:spellout` / `:ordinal`.
 */
export function set_cldr_manifest(manifest: string): void;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_wasmbundle_free: (a: number, b: number) => void;
    readonly add_cldr_artifact: (a: number, b: number, c: number, d: number) => void;
    readonly mf2_format: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly set_cldr_manifest: (a: number, b: number) => [number, number];
    readonly wasmbundle_add_resource: (a: number, b: number, c: number) => [number, number];
    readonly wasmbundle_errors: (a: number) => any;
    readonly wasmbundle_format: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number, number];
    readonly wasmbundle_has_message: (a: number, b: number, c: number) => number;
    readonly wasmbundle_new: (a: number, b: number) => number;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
