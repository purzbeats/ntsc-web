/** Menu item for enumeration settings */
export interface MenuItem {
  label: string;
  description: string | null;
  index: number;
}

/** All possible setting kinds - discriminated union */
export type SettingKind =
  | { type: 'enumeration'; options: MenuItem[] }
  | { type: 'percentage'; logarithmic: boolean }
  | { type: 'intRange'; min: number; max: number }
  | { type: 'floatRange'; min: number; max: number; logarithmic: boolean }
  | { type: 'boolean' }
  | { type: 'group'; children: SettingDescriptor[] };

/** Description of a single setting for UI generation */
export interface SettingDescriptor {
  label: string;
  description: string | null;
  kind: SettingKind;
  id: string;
}

/** Settings JSON structure */
export interface NtscSettings {
  version: number;
  [key: string]: unknown;
}

/** WASM module interface */
export interface NtscProcessor {
  process_frame(buffer: Uint8Array, width: number, height: number, frameNum: number): void;
  set_settings_json(json: string): void;
  get_settings_json(): string;
  get_default_settings_json(): string;
  get_settings_descriptors(): SettingDescriptor[];
  free(): void;
}

/** WASM module exports */
export interface NtscWasmModule {
  default: () => Promise<void>;
  NtscProcessor: new () => NtscProcessor;
}
