import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useVideoStore } from '../../stores/videoStore';
import { useNtscProcessor } from '../../hooks/useNtscProcessor';
import './VideoPlayer.css';

export function VideoPlayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const animationRef = useRef<number>();

  const { file, metadata, currentFrame, isPlaying, setCurrentFrame, setPlaying, setMetadata, isLoading, setLoading } = useVideoStore();
  const { ready: processorReady, processFrame, error: processorError } = useNtscProcessor();

  const [previewScale] = useState(0.5); // Scale down for preview performance
  const [showOriginal, setShowOriginal] = useState(false);

  // Handle video load
  useEffect(() => {
    if (!file || !videoRef.current) return;

    const video = videoRef.current;
    const url = URL.createObjectURL(file);
    video.src = url;

    video.onloadedmetadata = () => {
      setMetadata({
        width: video.videoWidth,
        height: video.videoHeight,
        fps: 30, // Default, could detect from video
        duration: video.duration,
        totalFrames: Math.floor(video.duration * 30),
        name: file.name,
      });
      setLoading(false);
    };

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file, setMetadata]);

  // Process and render current frame
  const renderFrame = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !metadata || !processorReady) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size (scaled for preview)
    const width = Math.floor(metadata.width * previewScale);
    const height = Math.floor(metadata.height * previewScale);

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0, width, height);

    if (!showOriginal) {
      // Get pixel data
      const imageData = ctx.getImageData(0, 0, width, height);
      const buffer = new Uint8Array(imageData.data.buffer);

      try {
        // Process through NTSC effect
        const processed = await processFrame(buffer, width, height, currentFrame);

        // Put processed data back
        const processedImageData = new ImageData(
          new Uint8ClampedArray(processed),
          width,
          height
        );
        ctx.putImageData(processedImageData, 0, 0);
      } catch (err) {
        console.error('Failed to process frame:', err);
      }
    }
  }, [metadata, processorReady, processFrame, currentFrame, previewScale, showOriginal]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying || !metadata || !videoRef.current) return;

    const video = videoRef.current;
    video.play();

    const updateFrame = () => {
      const frame = Math.floor(video.currentTime * metadata.fps);
      setCurrentFrame(frame);
      renderFrame();

      if (!video.paused && !video.ended) {
        animationRef.current = requestAnimationFrame(updateFrame);
      }
    };

    animationRef.current = requestAnimationFrame(updateFrame);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      video.pause();
    };
  }, [isPlaying, metadata, setCurrentFrame, renderFrame]);

  // Update frame when scrubbing
  useEffect(() => {
    if (!metadata || !videoRef.current || isPlaying) return;

    const video = videoRef.current;
    video.currentTime = currentFrame / metadata.fps;
    renderFrame();
  }, [currentFrame, metadata, isPlaying, renderFrame]);

  // Initial render when processor becomes ready
  useEffect(() => {
    if (processorReady && metadata) {
      renderFrame();
    }
  }, [processorReady, metadata, renderFrame]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentFrame(Number(e.target.value));
  };

  const togglePlayback = () => {
    setPlaying(!isPlaying);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="video-player">
      {/* Hidden video element for decoding */}
      <video ref={videoRef} style={{ display: 'none' }} crossOrigin="anonymous" />

      {/* Preview canvas */}
      <div className="preview-container">
        {!file ? (
          <div className="no-video">
            <p>Drop a video file here or click to select</p>
          </div>
        ) : !processorReady ? (
          <div className="loading-overlay">
            <p>Initializing effect processor...</p>
            {processorError && <p className="error">{processorError}</p>}
          </div>
        ) : isLoading ? (
          <div className="loading-overlay">
            <p>Loading video...</p>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="preview-canvas"
            style={{
              width: metadata ? metadata.width * previewScale : 640,
              height: metadata ? metadata.height * previewScale : 480,
            }}
          />
        )}
      </div>

      {/* Controls */}
      {metadata && (
        <div className="video-controls">
          <button onClick={togglePlayback} className="play-button">
            {isPlaying ? '⏸' : '▶'}
          </button>

          <span className="time-display">
            {formatTime(currentFrame / metadata.fps)} / {formatTime(metadata.duration)}
          </span>

          <input
            type="range"
            min={0}
            max={metadata.totalFrames - 1}
            value={currentFrame}
            onChange={handleSeek}
            className="timeline-slider"
          />

          <label className="original-toggle">
            <input
              type="checkbox"
              checked={showOriginal}
              onChange={(e) => setShowOriginal(e.target.checked)}
            />
            Original
          </label>
        </div>
      )}
    </div>
  );
}
