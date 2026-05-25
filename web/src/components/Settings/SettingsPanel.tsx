import React from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import { SettingControl } from './SettingControl';
import './Settings.css';

export function SettingsPanel() {
  const descriptors = useSettingsStore((s) => s.descriptors);
  const initialized = useSettingsStore((s) => s.initialized);
  const resetToDefaults = useSettingsStore((s) => s.resetToDefaults);

  if (!initialized) {
    return (
      <div className="settings-panel">
        <div className="settings-loading">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="settings-panel">
      <div className="settings-header">
        <h2>Effect Settings</h2>
        <button onClick={resetToDefaults} className="reset-button">
          Reset
        </button>
      </div>
      <div className="settings-content">
        {descriptors.map((descriptor) => (
          <SettingControl key={descriptor.id} descriptor={descriptor} />
        ))}
      </div>
    </div>
  );
}
