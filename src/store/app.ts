import { create } from 'zustand'
import type { Tier } from '../lib/device'
import type { WorkId } from '../data/works'

export type Phase = 'loading' | 'intro' | 'ready'

/**
 * Opening-sequence progress, driven by one GSAP timeline and read by the
 * WebGL world every frame. Deliberately not React state.
 *   particles 0→1  dust gathers
 *   sphere    0→1  the installation emerges from darkness
 *   title     0→1  the headline is written by a sweep of light
 */
export const intro = { particles: 0, sphere: 0, title: 0 }

/** Screen edges of a rectangle, in the same order as CSS `inset()`. */
type RectLike = { top: number; right: number; bottom: number; left: number }

type AppState = {
  phase: Phase
  tier: Tier
  webgl: boolean
  reduced: boolean
  finePointer: boolean
  /** Real asset readiness, 0..1. */
  loadProgress: number
  /** True once the world has drawn its first frame, or needs none (no WebGL, or it failed). */
  worldReady: boolean
  /** True when the world behind the page has failed and shows its static stand-in. */
  worldFailed: boolean
  menuOpen: boolean
  activeWork: WorkId | null
  /** On-screen rectangle of the cover the detail view grows out of. */
  workOrigin: RectLike | null

  setPhase: (phase: Phase) => void
  setWorldReady: () => void
  setWorldFailed: () => void
  setMenuOpen: (open: boolean) => void
  openWork: (id: WorkId, origin: RectLike | null) => void
  closeWork: () => void
}

export const useAppStore = create<AppState>()((set) => ({
  phase: 'loading',
  tier: 'medium',
  webgl: true,
  reduced: false,
  finePointer: true,
  loadProgress: 0,
  worldReady: false,
  worldFailed: false,
  menuOpen: false,
  activeWork: null,
  workOrigin: null,

  setPhase: (phase) => set({ phase }),
  setWorldReady: () => set({ worldReady: true }),
  // A failed world will never draw a first frame: the loading screen must not wait for one.
  setWorldFailed: () => set({ worldFailed: true, worldReady: true }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  openWork: (activeWork, workOrigin) => set({ activeWork, workOrigin, menuOpen: false }),
  closeWork: () => set({ activeWork: null }),
}))

/** True while a full-screen layer hides the page: every scene stops rendering. */
export const selectPaused = (s: AppState) => s.menuOpen || s.activeWork !== null

/** Snapshot for use outside React. */
export const appState = () => useAppStore.getState()
