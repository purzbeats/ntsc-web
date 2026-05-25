import React from 'react';
import type { SettingDescriptor, SettingKind } from '../../lib/ntscrs/types';
import { useSettingsStore } from '../../stores/settingsStore';
import './Settings.css';

interface SettingControlProps {
  descriptor: SettingDescriptor;
  depth?: number;
}

export function SettingControl({ descriptor, depth = 0 }: SettingControlProps) {
  const settings = useSettingsStore((s) => s.settings);
  const updateSetting = useSettingsStore((s) => s.updateSetting);

  const value = settings[descriptor.id];
  const { kind, label, description } = descriptor;

  const onChange = (newValue: unknown) => {
    updateSetting(descriptor.id, newValue);
  };

  const renderControl = () => {
    switch (kind.type) {
      case 'enumeration':
        return (
          <select
            value={value as number}
            onChange={(e) => onChange(Number(e.target.value))}
            className="setting-select"
          >
            {kind.options.map((opt) => (
              <option key={opt.index} value={opt.index} title={opt.description || undefined}>
                {opt.label}
              </option>
            ))}
          </select>
        );

      case 'percentage':
        return (
          <div className="slider-container">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={value as number}
              onChange={(e) => onChange(Number(e.target.value))}
              className="setting-slider"
            />
            <span className="slider-value">{Math.round((value as number) * 100)}%</span>
          </div>
        );

      case 'floatRange':
        return (
          <div className="slider-container">
            <input
              type="range"
              min={kind.min}
              max={kind.max}
              step={(kind.max - kind.min) / 100}
              value={value as number}
              onChange={(e) => onChange(Number(e.target.value))}
              className="setting-slider"
            />
            <span className="slider-value">{(value as number).toFixed(2)}</span>
          </div>
        );

      case 'intRange':
        return (
          <div className="slider-container">
            <input
              type="range"
              min={kind.min}
              max={kind.max}
              step={1}
              value={value as number}
              onChange={(e) => onChange(Number(e.target.value))}
              className="setting-slider"
            />
            <span className="slider-value">{value as number}</span>
          </div>
        );

      case 'boolean':
        return (
          <label className="toggle-container">
            <input
              type="checkbox"
              checked={value as boolean}
              onChange={(e) => onChange(e.target.checked)}
              className="setting-checkbox"
            />
            <span className="toggle-slider"></span>
          </label>
        );

      case 'group':
        return (
          <GroupControl
            descriptor={descriptor}
            enabled={value as boolean}
            children={kind.children}
            depth={depth}
            onChange={onChange}
          />
        );
    }
  };

  // Groups render differently
  if (kind.type === 'group') {
    return renderControl();
  }

  return (
    <div className="setting-row" style={{ paddingLeft: depth * 16 }}>
      <label className="setting-label" title={description || undefined}>
        {label}
      </label>
      <div className="setting-control">
        {renderControl()}
      </div>
    </div>
  );
}

interface GroupControlProps {
  descriptor: SettingDescriptor;
  enabled: boolean;
  children: SettingDescriptor[];
  depth: number;
  onChange: (enabled: boolean) => void;
}

function GroupControl({ descriptor, enabled, children, depth, onChange }: GroupControlProps) {
  const [expanded, setExpanded] = React.useState(true);

  return (
    <div className={`setting-group ${enabled ? '' : 'disabled'}`}>
      <div className="group-header" onClick={() => setExpanded(!expanded)}>
        <span className={`expand-icon ${expanded ? 'expanded' : ''}`}>▶</span>
        <label className="group-label" title={descriptor.description || undefined}>
          {descriptor.label}
        </label>
        <label className="toggle-container" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onChange(e.target.checked)}
            className="setting-checkbox"
          />
          <span className="toggle-slider"></span>
        </label>
      </div>
      {expanded && enabled && (
        <div className="group-children">
          {children.map((child) => (
            <SettingControl
              key={child.id}
              descriptor={child}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
