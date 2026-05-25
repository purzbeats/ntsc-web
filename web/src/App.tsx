import React, { useCallback, useRef } from 'react';
import { VideoPlayer } from './components/VideoPlayer/VideoPlayer';
import { SettingsPanel } from './components/Settings/SettingsPanel';
import { useVideoStore } from './stores/videoStore';
import { useSettingsStore } from './stores/settingsStore';
import './App.css';

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setFile, setLoading, file, metadata } = useVideoStore();
  const settings = useSettingsStore((s) => s.settings);

  const handleFileSelect = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;

      const selectedFile = files[0];
      if (!selectedFile.type.startsWith('video/')) {
        alert('Please select a video file');
        return;
      }

      setLoading(true);
      setFile(selectedFile);
    },
    [setFile, setLoading]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      handleFileSelect(e.dataTransfer.files);
    },
    [handleFileSelect]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleExportSettings = () => {
    const json = JSON.stringify(settings, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ntsc-preset.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSettings = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        useSettingsStore.getState().loadPreset(text);
      } catch (err) {
        alert('Failed to load preset');
      }
    };
    input.click();
  };

  return (
    <div
      className="app"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <h1>ntsc-rs</h1>
          <span className="subtitle">NTSC Video Effect</span>
        </div>
        <div className="header-right">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={(e) => handleFileSelect(e.target.files)}
            style={{ display: 'none' }}
          />
          <button
            className="header-button"
            onClick={() => fileInputRef.current?.click()}
          >
            Open Video
          </button>
          <button className="header-button" onClick={handleImportSettings}>
            Import Preset
          </button>
          <button className="header-button" onClick={handleExportSettings}>
            Export Preset
          </button>
          {metadata && (
            <button className="header-button primary">
              Export Video
            </button>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="app-main">
        <div className="video-section">
          <VideoPlayer />
        </div>
        <div className="settings-section">
          <SettingsPanel />
        </div>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        {metadata ? (
          <span>
            {metadata.name} - {metadata.width}x{metadata.height} @ {metadata.fps}fps
          </span>
        ) : (
          <span>Drop a video file to get started</span>
        )}
      </footer>
    </div>
  );
}

export default App;
