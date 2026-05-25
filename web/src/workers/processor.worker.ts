// Web Worker for NTSC frame processing
// This runs in a separate thread to keep the UI responsive

import { initWasm, createProcessor, type NtscProcessor } from '../lib/ntscrs';

let processor: ReturnType<typeof createProcessor> | null = null;

type ProcessorMessage =
  | { type: 'INIT' }
  | { type: 'PROCESS_FRAME'; buffer: Uint8Array; width: number; height: number; frameNum: number }
  | { type: 'UPDATE_SETTINGS'; json: string }
  | { type: 'GET_DESCRIPTORS' }
  | { type: 'GET_DEFAULT_SETTINGS' };

self.onmessage = async (e: MessageEvent<ProcessorMessage>) => {
  const { type } = e.data;

  try {
    switch (type) {
      case 'INIT': {
        await initWasm();
        processor = createProcessor();
        self.postMessage({ type: 'READY' });
        break;
      }

      case 'PROCESS_FRAME': {
        if (!processor) {
          self.postMessage({ type: 'ERROR', message: 'Processor not initialized' });
          return;
        }

        const { buffer, width, height, frameNum } = e.data;

        // Process the frame in-place
        processor.process_frame(buffer, width, height, frameNum);

        // Transfer the buffer back to main thread
        self.postMessage(
          { type: 'FRAME_PROCESSED', buffer, frameNum },
          [buffer.buffer]
        );
        break;
      }

      case 'UPDATE_SETTINGS': {
        if (!processor) {
          self.postMessage({ type: 'ERROR', message: 'Processor not initialized' });
          return;
        }

        const { json } = e.data;
        processor.set_settings_json(json);
        break;
      }

      case 'GET_DESCRIPTORS': {
        if (!processor) {
          self.postMessage({ type: 'ERROR', message: 'Processor not initialized' });
          return;
        }

        const descriptors = processor.get_settings_descriptors();
        self.postMessage({ type: 'DESCRIPTORS', descriptors });
        break;
      }

      case 'GET_DEFAULT_SETTINGS': {
        if (!processor) {
          self.postMessage({ type: 'ERROR', message: 'Processor not initialized' });
          return;
        }

        const json = processor.get_default_settings_json();
        self.postMessage({ type: 'DEFAULT_SETTINGS', json });
        break;
      }
    }
  } catch (err) {
    self.postMessage({
      type: 'ERROR',
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
