import { useGSAP } from '@gsap/react'
import { type ReactNode, useMemo, useRef } from 'react'
import { useAppStore } from '../store/app'
import { gsap } from '../lib/gsap'

type RevealProps = {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  stagger?: number
  start?: string
}

/**
 * Fades its `[data-reveal]` descendants up into place when scrolled into view.
 * With reduced motion, or without JavaScript, the content is simply there.
 */
export function Reveal({ children, className, delay = 0, y = 36, stagger = 0.09, start = 'top 86%' }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useAppStore((s) => s.reduced)

  useGSAP(
    () => {
      if (reduced || !ref.current) return
      const targets = ref.current.querySelectorAll<HTMLElement>('[data-reveal]')
      gsap.from(targets.length ? Array.from(targets) : ref.current, {
        y,
        autoAlpha: 0,
        filter: 'blur(10px)',
        // Leave no inline transform or filter behind: either would force a
        // compositing layer for good, which is wasteful around a WebGL canvas.
        clearProps: 'filter,transform',
        duration: 1.4,
        ease: 'expo.out',
        stagger,
        delay,
        // Deliberately not once: true. A once-trigger that starts out already scrolled past
        // removes itself while it is being set up, and when that happens nested inside other
        // triggers' setup it corrupts their iteration (an intermittent crash on reload or on
        // an anchored visit). A trigger left registered costs nothing.
        scrollTrigger: { trigger: ref.current, start },
      })
    },
    { scope: ref, dependencies: [reduced, delay, y, stagger, start] },
  )

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

/**
 * A heading whose words rise out of masks when it enters the viewport.
 * The words are decorative copies; the accessible name is the plain text.
 *
 * Chinese has no spaces between words, so the copy is split into characters
 * instead: the same masked rise then reads the same way in both languages.
 */
const CJK = /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/

function splitTokens(text: string): { tokens: string[]; spaced: boolean } {
  const trimmed = text.trim()
  if (!trimmed) return { tokens: [], spaced: true }
  const spaced = /\s/.test(trimmed)
  if (!spaced && CJK.test(trimmed)) return { tokens: [...trimmed], spaced: false }
  return { tokens: trimmed.split(/\s+/), spaced }
}

export function MaskedWords({
  text,
  className,
  as: Tag = 'h2',
  delay = 0,
  start = 'top 88%',
}: {
  text: string
  className?: string
  as?: 'h1' | 'h2' | 'h3' | 'p'
  delay?: number
  start?: string
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  const reduced = useAppStore((s) => s.reduced)
  const { tokens, spaced } = useMemo(() => splitTokens(text), [text])

  useGSAP(
    () => {
      if (reduced || !ref.current) return
      gsap.from(ref.current.querySelectorAll('[data-word]'), {
        yPercent: 115,
        rotate: 4,
        duration: 1.3,
        ease: 'expo.out',
        stagger: 0.07,
        delay,
        scrollTrigger: { trigger: ref.current, start },
      })
    },
    // `text` is deliberately not a dependency: switching language must swap the
    // words in place, not replay the entrance animation on a heading the visitor
    // has already read.
    { scope: ref, dependencies: [reduced, delay, start] },
  )

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {tokens.map((word, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
          <span data-word className="inline-block will-change-transform">
            {word}
          </span>
          {spaced && i < tokens.length - 1 ? '\u00a0' : ''}
        </span>
      ))}
    </Tag>
  )
}

/** Animates a hairline from 0 to full width on scroll. */
export function Rule({ className, start = 'top 90%' }: { className?: string; start?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useAppStore((s) => s.reduced)
  useGSAP(
    () => {
      if (reduced || !ref.current) return
      gsap.from(ref.current, {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 1.6,
        ease: 'expo.inOut',
        scrollTrigger: { trigger: ref.current, start },
      })
    },
    { scope: ref, dependencies: [reduced, start] },
  )
  return <div ref={ref} className={`hairline ${className ?? ''}`} />
}

export { gsap }
