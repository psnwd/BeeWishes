import { create } from 'zustand';

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Burst {
  id: number;
  position: [number, number, number];
  color: string;
}

interface SceneState {
  insets: Insets;
  setInsets: (insets: Insets) => void;
  reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
  hoveredGift: string | null;
  setHoveredGift: (id: string | null) => void;
  burst: Burst | null;
  triggerBurst: (position: [number, number, number], color: string) => void;
  ready: boolean;
  setReady: (value: boolean) => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
  setInsets: (insets) => set({ insets }),
  reducedMotion: false,
  setReducedMotion: (value) => set({ reducedMotion: value }),
  hoveredGift: null,
  setHoveredGift: (id) => set({ hoveredGift: id }),
  burst: null,
  triggerBurst: (position, color) => set({ burst: { id: Date.now() + Math.random(), position, color } }),
  ready: false,
  setReady: (value) => set({ ready: value }),
}));
