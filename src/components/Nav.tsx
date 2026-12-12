import { useGSAP } from '@gsap/react'
import { useEffect, useRef, useState } from 'react'
import { gsap, scrollToTarget } from '../lib/gsap'
import { useSite, useUI } from '../lib/i18n'
import { useAppStore } from '../store/app'

/** Full-screen menu for small screens: a sheet that unrolls and staggered links. */
function MenuOverlay({ open, onNavigate }: { open: boolean; onNavigate: (href: string) => void }) {
  const [mounted, setMounted] = useState(open)
  const reduced = useAppStore((s) => s.reduced)
  const site = useSite()
  const ui = useUI()
  const sheet = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  useGSAP(
    () => {
      if (!mounted || !sheet.current) return
      // Reduced motion: the sheet is simply open, or gone.
      if (reduced) {
        if (!open) setMounted(false)
        return
      }
      if (open) {
        gsap
          .timeline()
          .fromTo(
            sheet.current,
            { clipPath: 'inset(0 0 100% 0)' },
            { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'expo.inOut' },
            0,
          )
          .fromTo(
            '[data-menu-item]',
            { yPercent: 120 },
            { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.06 },
            0.35,
          )
          .fromTo('[data-menu-meta]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 0.7)
      } else {
        gsap
          .timeline({ onComplete: () => setMounted(false) })
          .to('[data-menu-item]', { yPercent: 120, duration: 0.5, ease: 'expo.in', stagger: 0.03 }, 0)
          .to(sheet.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.7, ease: 'expo.inOut' }, 0.15)
      }
    },
    { dependencies: [open, mounted, reduced] },
  )

  if (!mounted) return null

  return (
    <div
      id="site-menu"
      ref={sheet}
      className="gutter fixed inset-0 z-50 flex flex-col bg-void pb-8 pt-24"
      style={reduced ? undefined : { clipPath: 'inset(0 0 100% 0)' }}
    >
      <nav className="flex flex-1 flex-col justify-center gap-1" aria-label={ui.nav.menu}>
        {site.nav.map((link, i) => (
          <div key={link.href} className="overflow-hidden">
            <a
              data-menu-item
              href={link.href}
              onClick={(e) => {
                e.preventDefault()
                onNavigate(link.href)
              }}
              className="flex items-baseline gap-4 py-1 font-display text-[clamp(2.4rem,9vw,4.5rem)] leading-none tracking-[-0.02em] text-ink"
            >
              <span className="eyebrow w-8">0{i + 1}</span>
              {link.label}
            </a>
          </div>
        ))}
      </nav>
      <div data-menu-meta className="flex items-end justify-between gap-6">
        <span className="eyebrow whitespace-nowrap">{site.cornerLeft}</span>
        <span className="eyebrow hidden whitespace-nowrap sm:block">{site.tagline}</span>
      </div>
    </div>
  )
}

export function Nav() {
  const started = useAppStore((s) => s.phase !== 'loading')
  const reduced = useAppStore((s) => s.reduced)
  const menuOpen = useAppStore((s) => s.menuOpen)
  const setMenuOpen = useAppStore((s) => s.setMenuOpen)
  const toggleLang = useAppStore((s) => s.toggleLang)
  const site = useSite()
  const ui = useUI()
  const ref = useRef<HTMLElement>(null)

  // The navigation is the last thing to arrive in the opening sequence. It keys
  // on "the opening has started" rather than on the phase itself: the phase
  // changes once more when the opening finishes, and that must not replay this.
  useGSAP(
    () => {
      if (!started) return
      if (reduced) {
        gsap.set(ref.current, { autoAlpha: 1 })
        return
      }
      gsap.fromTo(
        ref.current,
        { autoAlpha: 0, y: -14 },
        { autoAlpha: 1, y: 0, duration: 1.3, ease: 'expo.out', delay: 1.75 },
      )
    },
    { dependencies: [started, reduced], scope: ref },
  )

  const go = (href: string) => {
    setMenuOpen(false)
    scrollToTarget(href, useAppStore.getState().reduced)
  }

  return (
    <>
      <header
        ref={ref}
        data-nav
        className="gutter fixed inset-x-0 top-0 z-[60] flex items-start justify-between pt-6 md:pt-8"
      >
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault()
            go('#home')
          }}
          className="font-display text-xs tracking-[0.42em] text-ink"
          data-cursor="link"
        >
          {site.name}
        </a>

        <div className="flex items-center gap-6 md:gap-9">
          <nav className="hidden items-center gap-9 md:flex" aria-label={ui.nav.primary}>
            {site.nav.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault()
                  go(link.href)
                }}
                className="nav-link eyebrow transition-colors duration-500 hover:text-ink"
                data-cursor="link"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={toggleLang}
            aria-label={ui.nav.switchLanguage}
            data-cursor="link"
            className="nav-link eyebrow text-ink transition-colors duration-500 hover:text-ink"
          >
            {ui.nav.languageName}
          </button>

          <button
            type="button"
            className="eyebrow text-ink md:hidden"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? ui.nav.closeMenu : ui.nav.openMenu}
            onClick={() => setMenuOpen(!menuOpen)}
            data-cursor="link"
          >
            {menuOpen ? ui.nav.close : ui.nav.menu}
          </button>
        </div>
      </header>

      <MenuOverlay open={menuOpen} onNavigate={go} />
    </>
  )
}
