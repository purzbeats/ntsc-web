import { useEffect, useRef, useState, useCallback } from 'react';
import { useSettingsStore } from '../stores/settingsStore';
import type { NtscProcessor, SettingDescriptor, NtscSettings } from '../lib/ntscrs/types';

type ProcessorMessage =
  | { type: 'INIT' }
  | { type: 'PROCESS_FRAME'; buffer: Uint8Array; width: number; height: number; frameNum: number }
  | { type: 'UPDATE_SETTINGS'; json: string }
  | { type: 'GET_DESCRIPTORS' }
  | { type: 'GET_DEFAULT_SETTINGS' };

type ProcessorResponse =
  | { type: 'READY' }
  | { type: 'FRAME_PROCESSED'; buffer: Uint8Array; frameNum: number }
  | { type: 'DESCRIPTORS'; descriptors: SettingDescriptor[] }
  | { type: 'DEFAULT_SETTINGS'; json: string }
  | { type: 'ERROR'; message: string };

interface UseNtscProcessorResult {
  /** Whether the processor is ready */
  ready: boolean;
  /** Process a frame - returns processed buffer */
  processFrame: (buffer: Uint8Array, width: number, height: number, frameNum: number) => Promise<Uint8Array>;
  /** Update settings in the processor */
  updateSettings: (settings: NtscSettings) => void;
  /** Error message if initialization failed */
  error: string | null;
}

export function useNtscProcessor(): UseNtscProcessorResult {
  const workerRef = useRef<Worker | null>(null);
  const pendingFrames = useRef<Map<number, (buffer: Uint8Array) => void>>(new Map());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialize = useSettingsStore((s) => s.initialize);
  const settings = useSettingsStore((s) => s.settings);

  // Initialize worker on mount
  useEffect(() => {
    const worker = new Worker(
      new URL('../workers/processor.worker.ts', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = (e: MessageEvent<ProcessorResponse>) => {
      switch (e.data.type) {
        case 'READY':
          // Request descriptors and default settings
          worker.postMessage({ type: 'GET_DESCRIPTORS' });
          worker.postMessage({ type: 'GET_DEFAULT_SETTINGS' });
          break;

        case 'DESCRIPTORS':
          // Store will be initialized when we also have default settings
          (window as unknown as { _ntscDescriptors: SettingDescriptor[] })._ntscDescriptors = e.data.descriptors;
          checkInitialized();
          break;

        case 'DEFAULT_SETTINGS':
          try {
            const defaultSettings = JSON.parse(e.data.json) as NtscSettings;
            (window as unknown as { _ntscDefaults: NtscSettings })._ntscDefaults = defaultSettings;
            checkInitialized();
          } catch (err) {
            setError('Failed to parse default settings');
          }
          break;

        case 'FRAME_PROCESSED':
          const resolve = pendingFrames.current.get(e.data.frameNum);
          if (resolve) {
            resolve(e.data.buffer);
            pendingFrames.current.delete(e.data.frameNum);
          }
          break;

        case 'ERROR':
          setError(e.data.message);
          break;
      }
    };

    worker.onerror = (e) => {
      setError(`Worker error: ${e.message}`);
    };

    // Start initialization
    worker.postMessage({ type: 'INIT' });
    workerRef.current = worker;

    function checkInitialized() {
      const w = window as unknown as { _ntscDescriptors?: SettingDescriptor[]; _ntscDefaults?: NtscSettings };
      if (w._ntscDescriptors && w._ntscDefaults) {
        initialize(w._ntscDescriptors, w._ntscDefaults);
        setReady(true);
        // Clean up
        delete w._ntscDescriptors;
        delete w._ntscDefaults;
      }
    }

    return () => {
      worker.terminate();
    };
  }, [initialize]);

  // Sync settings to worker when they change
  useEffect(() => {
    if (ready && workerRef.current) {
      workerRef.current.postMessage({
        type: 'UPDATE_SETTINGS',
        json: JSON.stringify(settings),
      });
    }
  }, [settings, ready]);

  const processFrame = useCallback(
    (buffer: Uint8Array, width: number, height: number, frameNum: number): Promise<Uint8Array> => {
      return new Promise((resolve, reject) => {
        if (!workerRef.current || !ready) {
          reject(new Error('Processor not ready'));
          return;
        }

        pendingFrames.current.set(frameNum, resolve);

        // Transfer ownership of buffer to worker
        workerRef.current.postMessage(
          {
            type: 'PROCESS_FRAME',
            buffer,
            width,
            height,
            frameNum,
          } as ProcessorMessage,
          [buffer.buffer]
        );
      });
    },
    [ready]
  );

  const updateSettings = useCallback(
    (newSettings: NtscSettings) => {
      if (workerRef.current && ready) {
        workerRef.current.postMessage({
          type: 'UPDATE_SETTINGS',
          json: JSON.stringify(newSettings),
        });
      }
    },
    [ready]
  );

  return { ready, processFrame, updateSettings, error };
}
