import type { CSSProperties, ReactNode } from 'react'
import {
  lightModes,
  particleRange,
  schemes,
  schemeColors,
  shapes,
  speedRange,
  type Shape,
} from '../data/lab'
import { useLang, useUI } from '../lib/i18n'
import { useLabStore } from '../store/lab'

/* ------------------------------------------------------------------ atoms */

function Group({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <div className="border-t border-ink/10 py-5">
      <p className="eyebrow mb-4">
        <span className="mr-3 text-chrome">{index}</span>
        {title}
      </p>
      {children}
    </div>
  )
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  icon,
}: {
  options: { value: T; label: string; labelZh: string }[]
  value: T
  onChange: (next: T) => void
  label: string
  icon?: (value: T) => ReactNode
}) {
  const lang = useLang()
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          data-cursor="link"
          className={`lab-option ${option.value === value ? 'is-active' : ''}`}
        >
          {icon?.(option.value)}
          <span>{lang === 'zh' ? option.labelZh : option.label}</span>
        </button>
      ))}
    </div>
  )
}

function Slider({ label, value, min, max, step, display, onChange }: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (next: number) => void
}) {
  const fill = ((value - min) / (max - min)) * 100
  return (
    <label className="block">
      <span className="mb-2 flex items-baseline justify-between">
        <span className="eyebrow">{label}</span>
        <span className="tnum font-display text-sm text-ink">{display}</span>
      </span>
      <input
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        style={{ '--fill': `${fill}%` } as CSSProperties}
      />
    </label>
  )
}

/* ------------------------------------------------------------------ icons */

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden>
      {children}
    </svg>
  )
}

const SHAPE_GLYPH: Record<Shape, ReactNode> = {
  sphere: (
    <Glyph>
      <circle cx="8" cy="8" r="6" />
    </Glyph>
  ),
  torus: (
    <Glyph>
      <circle cx="8" cy="8" r="6" />
      <circle cx="8" cy="8" r="2.4" />
    </Glyph>
  ),
  icosahedron: (
    <Glyph>
      <path d="M8 1.6 13.7 4.9v6.2L8 14.4 2.3 11.1V4.9ZM8 1.6v5.2M13.7 4.9 8 6.8 2.3 4.9M8 6.8l-2.9 4.3h5.8L8 6.8M8 14.4 5.1 11.1M8 14.4l2.9-3.3" />
    </Glyph>
  ),
  blob: (
    <Glyph>
      <path d="M8 2.2c2.6 0 4.6 1.3 5.2 3.4.6 2.1-.5 3.4-.6 5.1-.1 1.6-1.9 2.9-4.2 2.9S4.5 12.4 3.6 10.7C2.7 9 2.6 7.3 3.4 5.6 4.2 3.9 5.8 2.2 8 2.2Z" />
    </Glyph>
  ),
}

/* ------------------------------------------------------------------ panel */

/**
 * The laboratory's control panel. Every control here writes straight into the
 * lab store, which the scene reads every frame: nothing is decorative.
 */
export function LabPanel() {
  const lab = useLabStore()
  const randomize = useLabStore((s) => s.randomize)
  const reset = useLabStore((s) => s.reset)
  const ui = useUI()
  const lang = useLang()

  return (
    <div className="border border-ink/10 bg-abyss/70">
      <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4 md:px-6">
        <p className="eyebrow text-chrome">{ui.lab.panel.title}</p>
        <p className="eyebrow">{ui.lab.panel.range}</p>
      </div>

      <div className="px-5 pb-6 md:px-6">
        <Group index="A" title={ui.lab.panel.shape}>
          <Segmented
            label={ui.lab.panel.shapeGroup}
            options={shapes}
            value={lab.shape}
            icon={(value) => SHAPE_GLYPH[value]}
            onChange={(shape) => useLabStore.getState().patch({ shape })}
          />
        </Group>

        <Group index="B" title={ui.lab.panel.color}>
          <Segmented
            label={ui.lab.panel.colorGroup}
            options={schemes}
            value={lab.scheme}
            icon={(value) => (
              <span
                aria-hidden
                className="lab-swatch"
                style={{
                  background:
                    value === 'rainbow'
                      ? 'conic-gradient(#48c8ff, #956bff, #ff6bd5, #48c8ff)'
                      : `linear-gradient(135deg, ${schemeColors[value].a}, ${schemeColors[value].b})`,
                }}
              />
            )}
            onChange={(scheme) => useLabStore.getState().patch({ scheme })}
          />
        </Group>

        <Group index="C" title={ui.lab.panel.particles}>
          <Slider
            label={ui.lab.panel.particlesSlider}
            value={lab.particles}
            min={particleRange.min}
            max={particleRange.max}
            step={particleRange.step}
            display={lab.particles.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US')}
            onChange={(particles) => useLabStore.getState().patch({ particles })}
          />
        </Group>

        <Group index="D" title={ui.lab.panel.speed}>
          <Slider
            label={ui.lab.panel.speedSlider}
            value={lab.speed}
            min={speedRange.min}
            max={speedRange.max}
            step={speedRange.step}
            display={`${lab.speed.toFixed(2)}×`}
            onChange={(speed) => useLabStore.getState().patch({ speed })}
          />
        </Group>

        <Group index="E" title={ui.lab.panel.lighting}>
          <Segmented
            label={ui.lab.panel.lightingGroup}
            options={lightModes}
            value={lab.light}
            onChange={(light) => useLabStore.getState().patch({ light })}
          />
        </Group>

        <div className="grid grid-cols-2 gap-2 border-t border-ink/10 py-5">
          <div>
            <p className="eyebrow mb-4">
              <span className="mr-3 text-chrome">F</span>
              <span className="sr-only">{ui.lab.panel.randomize}</span>
              {ui.lab.panel.generate}
            </p>
            <button type="button" onClick={randomize} data-magnetic className="lab-btn lab-btn--primary">
              {ui.lab.panel.randomize}
            </button>
          </div>
          <div>
            <p className="eyebrow mb-4">
              <span className="mr-3 text-chrome">G</span>
              <span className="sr-only">{ui.lab.panel.reset}</span>
              {ui.lab.panel.restore}
            </p>
            <button type="button" onClick={reset} data-magnetic className="lab-btn">
              {ui.lab.panel.reset}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
