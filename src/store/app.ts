import { create } from 'zustand'
import type { Tier } from '../lib/device'
import type { Lang } from '../data/i18n'
import type { WorkId } from '../data/works'

export type Phase = 'loading' | 'intro' | 'ready'

const LANG_STORAGE_KEY = 'nexus.lang'

/** The visitor's saved choice, then their browser language, then the original English. */
function preferredLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY)
    if (saved === 'en' || saved === 'zh') return saved
  } catch {
    /* storage can be unavailable in private mode */
  }
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh')) return 'zh'
  return 'en'
}

function applyDocumentLang(lang: Lang) {
  if (typeof document !== 'undefined') document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
}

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
  /** Interface language; copy and the <html lang> attribute follow it. */
  lang: Lang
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
  setLang: (lang: Lang) => void
  toggleLang: () => void
  openWork: (id: WorkId, origin: RectLike | null) => void
  closeWork: () => void
}

export const useAppStore = create<AppState>()((set, get) => ({
  phase: 'loading',
  tier: 'medium',
  webgl: true,
  reduced: false,
  finePointer: true,
  lang: preferredLang(),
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
  setLang: (lang) => {
    set({ lang })
    applyDocumentLang(lang)
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang)
    } catch {
      /* ignore unavailable storage */
    }
  },
  toggleLang: () => get().setLang(get().lang === 'en' ? 'zh' : 'en'),
  openWork: (activeWork, workOrigin) => set({ activeWork, workOrigin, menuOpen: false }),
  closeWork: () => set({ activeWork: null }),
}))

// Keep the document language correct from the very first paint.
applyDocumentLang(useAppStore.getState().lang)

/** True while a full-screen layer hides the page: every scene stops rendering. */
export const selectPaused = (s: AppState) => s.menuOpen || s.activeWork !== null

/** Snapshot for use outside React. */
export const appState = () => useAppStore.getState()
