/* tslint:disable */
/* eslint-disable */

/**
 * The main NTSC effect processor for use from JavaScript.
 * Holds the effect settings and processes video frames.
 */
export class NtscProcessor {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Get default settings as a JSON string.
     */
    get_default_settings_json(): string;
    /**
     * Get settings descriptors for dynamic UI generation.
     * Returns a JavaScript array of setting descriptors.
     */
    get_settings_descriptors(): any;
    /**
     * Get current settings as a JSON string.
     */
    get_settings_json(): string;
    /**
     * Create a new processor with default settings
     */
    constructor();
    /**
     * Process a single RGBA frame in-place.
     *
     * # Arguments
     * * `buffer` - Mutable Uint8Array containing RGBA pixel data (4 bytes per pixel)
     * * `width` - Frame width in pixels
     * * `height` - Frame height in pixels
     * * `frame_num` - Frame number (used for temporal effects like noise)
     */
    process_frame(buffer: Uint8Array, width: number, height: number, frame_num: number): void;
    /**
     * Update settings from a JSON string.
     * The JSON should match the format exported by `get_settings_json()`.
     */
    set_settings_json(json: string): void;
}

/**
 * Initialize the WASM module with better panic messages
 */
export function init(): void;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_ntscprocessor_free: (a: number, b: number) => void;
    readonly ntscprocessor_get_default_settings_json: (a: number) => [number, number, number, number];
    readonly ntscprocessor_get_settings_descriptors: (a: number) => [number, number, number];
    readonly ntscprocessor_get_settings_json: (a: number) => [number, number, number, number];
    readonly ntscprocessor_new: () => number;
    readonly ntscprocessor_process_frame: (a: number, b: number, c: number, d: any, e: number, f: number, g: number) => void;
    readonly ntscprocessor_set_settings_json: (a: number, b: number, c: number) => [number, number];
    readonly init: () => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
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
