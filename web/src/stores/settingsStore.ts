import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SettingDescriptor, NtscSettings } from '../lib/ntscrs/types';

interface SettingsState {
  /** Current effect settings */
  settings: NtscSettings;
  /** Setting descriptors from WASM (for UI generation) */
  descriptors: SettingDescriptor[];
  /** Whether settings have been loaded from WASM */
  initialized: boolean;

  /** Initialize with descriptors and default settings from WASM */
  initialize: (descriptors: SettingDescriptor[], defaultSettings: NtscSettings) => void;
  /** Set all settings at once */
  setSettings: (settings: NtscSettings) => void;
  /** Update a single setting by ID */
  updateSetting: (id: string, value: unknown) => void;
  /** Load settings from a JSON string (preset) */
  loadPreset: (json: string) => void;
  /** Reset to default settings */
  resetToDefaults: () => void;
}

// Store default settings after initialization
let defaultSettings: NtscSettings = { version: 1 };

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      settings: { version: 1 },
      descriptors: [],
      initialized: false,

      initialize: (descriptors, defaults) => {
        defaultSettings = defaults;
        // Only set settings if they haven't been persisted before
        const current = get();
        if (!current.initialized || Object.keys(current.settings).length <= 1) {
          set({
            settings: defaults,
            descriptors,
            initialized: true,
          });
        } else {
          // Keep persisted settings but update descriptors
          set({
            descriptors,
            initialized: true,
          });
        }
      },

      setSettings: (settings) => set({ settings }),

      updateSetting: (id, value) =>
        set((state) => ({
          settings: { ...state.settings, [id]: value },
        })),

      loadPreset: (json) => {
        try {
          const parsed = JSON.parse(json) as NtscSettings;
          set({ settings: parsed });
        } catch (e) {
          console.error('Failed to parse preset:', e);
        }
      },

      resetToDefaults: () => set({ settings: defaultSettings }),
    }),
    {
      name: 'ntscrs-settings',
      partialize: (state) => ({
        settings: state.settings,
        initialized: state.initialized,
      }),
    }
  )
);
