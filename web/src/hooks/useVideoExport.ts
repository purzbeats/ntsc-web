import { useState, useCallback, useRef } from 'react';
import { useVideoStore } from '../stores/videoStore';

interface ExportProgress {
  currentFrame: number;
  totalFrames: number;
  percent: number;
  stage: 'idle' | 'processing' | 'encoding' | 'done' | 'error';
  error?: string;
}

interface UseVideoExportResult {
  progress: ExportProgress;
  isExporting: boolean;
  startExport: (
    videoElement: HTMLVideoElement,
    processFrame: (buffer: Uint8Array, width: number, height: number, frameNum: number) => Promise<Uint8Array>
  ) => Promise<void>;
  cancelExport: () => void;
}

export function useVideoExport(): UseVideoExportResult {
  const [progress, setProgress] = useState<ExportProgress>({
    currentFrame: 0,
    totalFrames: 0,
    percent: 0,
    stage: 'idle',
  });
  const [isExporting, setIsExporting] = useState(false);
  const cancelledRef = useRef(false);

  const metadata = useVideoStore((s) => s.metadata);

  const startExport = useCallback(
    async (
      videoElement: HTMLVideoElement,
      processFrame: (buffer: Uint8Array, width: number, height: number, frameNum: number) => Promise<Uint8Array>
    ) => {
      if (!metadata || isExporting) return;

      cancelledRef.current = false;
      setIsExporting(true);

      const { width, height, fps, totalFrames } = metadata;

      // Create offscreen canvas for rendering
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;

      // Set up MediaRecorder
      const stream = canvas.captureStream(fps);
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 8000000, // 8 Mbps
      });

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      const exportPromise = new Promise<Blob>((resolve, reject) => {
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          resolve(blob);
        };
        mediaRecorder.onerror = (e) => reject(e);
      });

      mediaRecorder.start();

      setProgress({
        currentFrame: 0,
        totalFrames,
        percent: 0,
        stage: 'processing',
      });

      try {
        // Process each frame
        const frameDuration = 1 / fps;

        for (let frameNum = 0; frameNum < totalFrames; frameNum++) {
          if (cancelledRef.current) {
            mediaRecorder.stop();
            throw new Error('Export cancelled');
          }

          // Seek video to frame
          videoElement.currentTime = frameNum * frameDuration;
          await new Promise<void>((resolve) => {
            const onSeeked = () => {
              videoElement.removeEventListener('seeked', onSeeked);
              resolve();
            };
            videoElement.addEventListener('seeked', onSeeked);
          });

          // Draw video frame to canvas
          ctx.drawImage(videoElement, 0, 0, width, height);

          // Get pixel data
          const imageData = ctx.getImageData(0, 0, width, height);
          const buffer = new Uint8Array(imageData.data.buffer);

          // Process through NTSC effect
          const processed = await processFrame(buffer, width, height, frameNum);

          // Put processed data back
          const processedImageData = new ImageData(
            new Uint8ClampedArray(processed),
            width,
            height
          );
          ctx.putImageData(processedImageData, 0, 0);

          // Update progress
          setProgress({
            currentFrame: frameNum + 1,
            totalFrames,
            percent: Math.round(((frameNum + 1) / totalFrames) * 100),
            stage: 'processing',
          });

          // Small delay to allow MediaRecorder to capture the frame
          await new Promise((resolve) => setTimeout(resolve, 1000 / fps));
        }

        setProgress((p) => ({ ...p, stage: 'encoding' }));

        // Stop recording and wait for blob
        mediaRecorder.stop();
        const blob = await exportPromise;

        // Download the file
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${metadata.name.replace(/\.[^/.]+$/, '')}_ntsc.webm`;
        a.click();
        URL.revokeObjectURL(url);

        setProgress({
          currentFrame: totalFrames,
          totalFrames,
          percent: 100,
          stage: 'done',
        });
      } catch (err) {
        setProgress({
          currentFrame: 0,
          totalFrames: 0,
          percent: 0,
          stage: 'error',
          error: err instanceof Error ? err.message : String(err),
        });
      } finally {
        setIsExporting(false);
      }
    },
    [metadata, isExporting]
  );

  const cancelExport = useCallback(() => {
    cancelledRef.current = true;
  }, []);

  return { progress, isExporting, startExport, cancelExport };
}
