# NEXUS — BEYOND REALITY

A single-page, cinematic digital-art portfolio. Everything you see inside the
hero, the digital universe, the six covers and the laboratory is rendered live
with WebGL — there are no screenshots or pre-rendered videos standing in for a
3D scene.

## Requirements

- Node.js **20.19+** (or a newer LTS)
- npm
- A browser with WebGL 2 (Chrome, Edge, Firefox, Safari 15+). Without WebGL the
  page falls back to complete, readable static versions of every scene.

## Commands

```bash
npm install       # install dependencies
npm run dev       # development server (http://127.0.0.1:5173)
npm run build     # type-check with tsc, then build a static bundle into dist/
npm run preview   # serve the built bundle (http://127.0.0.1:4173)
npm run typecheck # tsc --noEmit only
```

`dist/` is a plain static site: serve it from any static host (the site uses no
server-side code). Fonts and the favicon are bundled locally, so no external
requests are made at runtime.

## Live site (GitHub Pages)

- **Live URL:** <https://loudongjie-ab.github.io/nexus/>
- **Repository:** <https://github.com/loudongjie-ab/nexus>
- The live site is served from the `gh-pages` branch (classic GitHub Pages, no
  Actions workflow). Source lives on `main`.

GitHub Pages hosts the project under `/nexus/`, so the build needs that base
path — use the dedicated script and publish its output to `gh-pages`:

```bash
npm run build:pages   # tsc + vite build --base=/nexus/  → dist/
```

To update the live site, rebuild, replace the contents of the `gh-pages` branch
with `dist/` (keep the `.nojekyll` file) and push. No changes are needed in the
source for the base path; `npm run build` still produces a root-relative build
for local use.

## Development-only switches

These exist only to inspect edge cases while running `npm run dev`. They are
compiled out of production builds (`import.meta.env.DEV`), so `?nogl`,
`?still` and `?reduced` do nothing in `dist/`.

| URL | What it simulates |
| --- | --- |
| `/?still` | Skips the opening sequence so scenes can be inspected immediately. |
| `/?nogl` | Pretends WebGL is unavailable; shows every static fallback. |
| `/?reduced` | Pretends `prefers-reduced-motion: reduce`; static hero, no scroll camera, short loader. |

## Languages

The site is fully bilingual (English / 简体中文). The header has one toggle
button (`EN` ⇄ `中文`); the choice is stored in `localStorage` (`nexus.lang`) and
also updates `<html lang>`, the document title and the meta description.

First visit without a saved choice: a Chinese browser language gets Chinese,
everything else gets English.

All copy lives in parallel, typed data files — a missing translation fails
`npm run typecheck` instead of shipping a half-translated page:

| English | Chinese |
| --- | --- |
| `src/data/site.ts` | `src/data/site.zh.ts` |
| `src/data/works.ts` | `src/data/works.zh.ts` (category, summary, description, medium, cursor) |
| `src/data/i18n.ts` → `ui.en` | `src/data/i18n.ts` → `ui.zh` (nav, loader, buttons, a11y labels) |
| `src/data/lab.ts` option labels | the same entries' `labelZh` |

Components read copy through the hooks in `src/lib/i18n.ts`
(`useSite`, `useWorks`, `useUI`, `useLang`), so switching language only changes
words: animations and WebGL scenes are not restarted. When you edit one
language, edit its counterpart — both files share the same TypeScript type.

## Content — everything editable lives in `src/data/`

No component needs to change to update the copy. The data files are typed, so
`npm run typecheck` catches a broken edit.

### `src/data/site.ts` (and `site.zh.ts`)

Site-wide text and links: name, tagline, navigation, universe chapters, work
section titles, about section (six capabilities, skills), contact section and
footer.

The profile is filled in (name, role, location, statement, bio). Edit
`about.creator` in both `site.ts` and `site.zh.ts` to change it; any value still
written in `[BRACKETS]` (Chinese `[占位符]`) is a placeholder to replace.
- `contact.email`, `contact.social[]`, `contact.portfolio` — a filled `href`
  makes the entry a real link with the hover letter-wave. A plain handle
  (WeChat ID, Douyin ID) stays readable without a fake link; only handles still
  written as `[PLACEHOLDER]` show the "not linked yet" hint. The current
  configuration is email + WeChat + Douyin, with the portfolio marked
  "IN PROGRESS / 制作中"; add, remove or relabel entries in both `site.ts` and
  `site.zh.ts`.

### `src/data/works.ts` (and `works.zh.ts`)

The six works and their metadata: `id`, `index`, `title`, `category`,
`summary`, `description`, `year`, `medium`, `accent`, cover `format`
(`wide`/`tall`) and the cursor word. Titles and years are the artwork's own name
and stay the same in both languages; `works.zh.ts` translates the description
fields. The live cover for each `id` is mapped in `src/three/covers/index.ts`; a
new work needs both an entry here and a stage component there.

### `src/data/lab.ts`

The laboratory's option lists and ranges — shape, colour scheme and lighting
modes (with their real light rigs), particle and speed slider ranges, the
default parameters and the `RESET` values. Every option carries an English
`label` and a Chinese `labelZh`. The control panel builds itself from this file,
and the scene reads the same values, so the two never drift apart.

## Project structure

```
index.html                    Vite entry (no dev helpers ship with it)
public/favicon.svg
src/
  main.tsx                    React root
  App.tsx                     page composition, root error boundary, scroll lock
  index.css                   Tailwind theme tokens, base styles, custom rules
  data/                       site.ts + site.zh.ts, works.ts + works.zh.ts,
                              lab.ts, i18n.ts  (copy, in both languages)
  store/                      app.ts (phase, device tier, language, active work),
                              lab.ts (laboratory parameters)
  lib/
    device.ts                 device tier detection + quality budget per tier
    gsap.ts                   GSAP/ScrollTrigger setup (single registration)
    hooks.ts                  viewport-presence hook for heavy canvases
    i18n.ts                   useSite / useWorks / useUI / useLang hooks
    pointer.ts, scenePointer.ts   pointer state for DOM and scenes
    math.ts, glsl.ts          shared helpers and GLSL snippets
  components/
    Preloader.tsx             opening loader driven by real load progress
    Nav.tsx                   fixed navigation + full-screen mobile menu
    Cursor.tsx                custom cursor / hover labels
    Reveal.tsx                masked text and scroll reveals
    SceneCanvas.tsx           one self-contained WebGL canvas (covers, detail, lab)
    SceneBoundary.tsx         error boundary that swaps a failed scene for its fallback
    WorkSceneHost.tsx         mounts a work's live cover on demand
  sections/                   Hero, Universe, Works, WorkDetail, Playground,
                              LabPanel, About, Contact
  three/
    world/                    the persistent background scene: hero installation,
                              title, digital universe, camera rig, adaptive resolution
    covers/                   six real-time cover scenes + their registry
    lab/LabStage.tsx          the laboratory sculpture
    Effects.tsx, Studio.tsx, LiquidMaterial.ts, FirstFrame.tsx
```

## Rendering and performance

- **One world canvas** behind the page carries the hero and the digital universe.
  It stops rendering whenever it is covered by another section and resumes on
  return; covers and the lab canvas mount only near the viewport.
- **Device tiers** (`src/lib/device.ts`) pick the starting budget: pixel-ratio
  range, particle count, environment resolution, refraction buffer, light
  shafts and anti-aliasing. Tier changes the budget, never the composition.
- **Runtime adaptation** (`src/three/world/AdaptiveResolution.tsx`): if the
  world sustains frame times below ~38 fps after the opening, it lowers the
  render resolution (within the tier's `[dprMin, dprMax]` range) and restores it
  once frames are consistently fast again. The opening itself is never shown at
  reduced resolution.
- **Fallbacks**: no WebGL, a lost GPU context, or a thrown scene error all fall
  back to static scenes while the page keeps working. `prefers-reduced-motion`
  removes the opening, the camera travel, the cursor and the continuous loops.
- Canvases dispose their contexts on unmount; heavy scenes are lazily mounted.

## Known limitations

- The touch experience (coarse-pointer tier, drag gestures, cursor disabled on
  touch) was verified by emulated mobile viewports, not on physical devices.
- `@react-three/fiber` still constructs `THREE.Clock`, so the console prints one
  harmless deprecation warning; it comes from the dependency, not this code.
- WebGL 2 is required for the live scenes; the static fallbacks cover older
  browsers.
- The two languages are maintained as parallel typed data files. `typecheck`
  guarantees the same shape, not that both sides say the same thing: when you
  edit one language, edit its counterpart.
- The artwork concept, copy and the placeholder profile are intentionally
  generic: replace `src/data/site.ts` and `src/data/site.zh.ts` before
  publishing.
