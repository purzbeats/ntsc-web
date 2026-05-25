import { create } from 'zustand';

export interface VideoMetadata {
  width: number;
  height: number;
  fps: number;
  duration: number;
  totalFrames: number;
  name: string;
}

interface VideoState {
  /** Loaded video file */
  file: File | null;
  /** Video metadata after decoding */
  metadata: VideoMetadata | null;
  /** Current playback position (frame number) */
  currentFrame: number;
  /** Whether video is playing */
  isPlaying: boolean;
  /** Loading state */
  isLoading: boolean;
  /** Error message if loading failed */
  error: string | null;

  /** Set the video file */
  setFile: (file: File | null) => void;
  /** Set video metadata after decoding */
  setMetadata: (metadata: VideoMetadata | null) => void;
  /** Set current frame */
  setCurrentFrame: (frame: number) => void;
  /** Toggle playback */
  togglePlayback: () => void;
  /** Set playing state */
  setPlaying: (playing: boolean) => void;
  /** Set loading state */
  setLoading: (loading: boolean) => void;
  /** Set error */
  setError: (error: string | null) => void;
  /** Reset state */
  reset: () => void;
}

export const useVideoStore = create<VideoState>()((set) => ({
  file: null,
  metadata: null,
  currentFrame: 0,
  isPlaying: false,
  isLoading: false,
  error: null,

  setFile: (file) => set({ file, error: null }),
  setMetadata: (metadata) => set({ metadata }),
  setCurrentFrame: (frame) => set({ currentFrame: frame }),
  togglePlayback: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setPlaying: (playing) => set({ isPlaying: playing }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error, isLoading: false }),
  reset: () =>
    set({
      file: null,
      metadata: null,
      currentFrame: 0,
      isPlaying: false,
      isLoading: false,
      error: null,
    }),
}));
