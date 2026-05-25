// Re-export types
export type {
  MenuItem,
  SettingKind,
  SettingDescriptor,
  NtscSettings,
  NtscProcessor,
} from './types';

// The WASM module will be built by wasm-pack to ./pkg/
// Run: npm run build:wasm
// Then import: import init, { NtscProcessor } from './pkg/ntscrs_wasm';

let wasmModule: typeof import('./pkg/ntscrs_wasm') | null = null;

/**
 * Initialize the WASM module. Must be called before using NtscProcessor.
 */
export async function initWasm(): Promise<void> {
  if (wasmModule) return;

  // Dynamic import to handle the case where WASM isn't built yet
  try {
    wasmModule = await import('./pkg/ntscrs_wasm');
    await wasmModule.default();
  } catch (e) {
    console.error('Failed to load WASM module. Did you run `npm run build:wasm`?', e);
    throw e;
  }
}

/**
 * Create a new NtscProcessor instance.
 * Must call initWasm() first.
 */
export function createProcessor() {
  if (!wasmModule) {
    throw new Error('WASM module not initialized. Call initWasm() first.');
  }
  return new wasmModule.NtscProcessor();
}

/**
 * Check if WASM is initialized
 */
export function isWasmInitialized(): boolean {
  return wasmModule !== null;
}
