import { useMemo, useRef } from 'react'
import { MaskedWords, Reveal } from '../components/Reveal'
import { gsap, scrollToTarget } from '../lib/gsap'
import { useSite, useUI } from '../lib/i18n'
import { useAppStore } from '../store/app'

type LinkSpec = { label: string; handle: string; href: string }

/** A handle still written as `[PLACEHOLDER]` has not been configured yet. */
const isPlaceholder = (handle: string) => /^\s*\[[^\]]+\]\s*$/.test(handle)

/**
 * One contact link. Hovering sends a wave through its letters: each character
 * lifts and tilts a moment after the previous one. A configured `href` makes it
 * a real link; a plain handle (a WeChat ID, for instance) stays readable and
 * unlinked, and only `[placeholder]` handles ask to be filled in.
 */
function FlowLink({ link }: { link: LinkSpec }) {
  const ref = useRef<HTMLAnchorElement & HTMLSpanElement>(null)
  const reduced = useAppStore((s) => s.reduced)
  const ui = useUI()
  // A normal space inside an inline-block collapses; nbsp keeps the word gap.
  const chars = useMemo(() => [...link.handle].map((char) => (char === ' ' ? '\u00a0' : char)), [link.handle])
  const pending = isPlaceholder(link.handle)

  const wave = () => {
    if (reduced || !ref.current) return
    gsap.to(ref.current.querySelectorAll('[data-char]'), {
      yPercent: -26,
      skewX: -10,
      duration: 0.26,
      ease: 'sine.inOut',
      overwrite: true,
      stagger: { each: 0.016, from: 'start', yoyo: true, repeat: 1 },
    })
  }

  const text = (
    <span ref={ref} className="inline-flex overflow-hidden pb-[0.14em] -mb-[0.14em] whitespace-nowrap" aria-label={link.handle}>
      {chars.map((char, i) => (
        <span key={i} data-char aria-hidden className="inline-block will-change-transform">
          {char}
        </span>
      ))}
    </span>
  )

  return (
    <div className="group/link border-t border-ink/12 py-6 md:py-7">
      <div className="grid grid-cols-12 items-baseline gap-x-4 gap-y-3">
        <p className="eyebrow col-span-12 text-chrome md:col-span-3">{link.label}</p>
        <p className="col-span-11 md:col-span-8">
          {link.href ? (
            <a
              href={link.href}
              target={link.href.startsWith('mailto:') ? undefined : '_blank'}
              rel={link.href.startsWith('mailto:') ? undefined : 'noreferrer noopener'}
              onPointerEnter={wave}
              onFocus={wave}
              data-cursor={ui.contact.open}
              className="font-display text-[clamp(1.5rem,3.4vw,3.25rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink transition-colors duration-500 hover:text-chrome"
            >
              {text}
            </a>
          ) : (
            <>
              <span
                aria-disabled="true"
                onPointerEnter={wave}
                className="cursor-default font-display text-[clamp(1.5rem,3.4vw,3.25rem)] font-medium leading-[1.1] tracking-[-0.03em] text-mist transition-colors duration-500 hover:text-chrome"
              >
                {text}
              </span>
              {pending && (
                <span className="mt-2 block font-display text-[10px] tracking-[0.22em] text-mist/70 transition-opacity duration-500 md:opacity-0 md:group-hover/link:opacity-100">
                  {ui.contact.notLinked}
                </span>
              )}
            </>
          )}
        </p>
        {link.href && (
          <p aria-hidden className="col-span-1 text-right font-display text-[clamp(1.5rem,3.4vw,3.25rem)] leading-[1.1] text-mist transition-all duration-700 ease-expo group-hover/link:translate-x-1 group-hover/link:text-chrome">
            ↗
          </p>
        )}
      </div>
    </div>
  )
}

export function Contact() {
  const site = useSite()
  const ui = useUI()
  const contact = site.contact
  const reduced = useAppStore((s) => s.reduced)

  return (
    <section id="contact" className="relative z-[2] overflow-hidden bg-void pt-[18vh]" aria-label={contact.title}>
      {/* two slow lights crossing the room */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="contact-light contact-light--ion" />
        <div className="contact-light contact-light--aurora" />
      </div>

      <div className="gutter relative">
        <Reveal>
          <p data-reveal className="eyebrow text-chrome">
            {ui.contact.eyebrow}
          </p>
        </Reveal>
        <Reveal className="mt-8">
          <MaskedWords
            as="h2"
            text={contact.title}
            className="max-w-[14ch] font-display text-[clamp(2.7rem,8.6vw,9.25rem)] font-medium leading-[0.9] tracking-[-0.05em] text-ink"
          />
        </Reveal>
        <Reveal className="mt-10 max-w-[46ch]">
          <p data-reveal className="text-[15px] leading-[1.8] text-mist md:text-base">
            {contact.intro}
          </p>
        </Reveal>

        <Reveal className="mt-[12vh]">
          <FlowLink link={contact.email} />
          <div className="border-t border-ink/12 py-6 md:py-7">
            <div className="grid grid-cols-12 gap-x-4 gap-y-4">
              <p className="eyebrow col-span-12 text-chrome md:col-span-3">{ui.contact.socialMedia}</p>
              <div className="col-span-12 flex flex-wrap items-baseline gap-x-8 gap-y-5 md:col-span-9">
                {contact.social.map((social) => (
                  <div key={social.label} className="group/link">
                    <p className="eyebrow mb-1">{social.label}</p>
                    <FlowLinkInline link={social} />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <FlowLink link={contact.portfolio} />
        </Reveal>

        {/* footer */}
        <footer className="mt-[14vh] flex flex-col gap-6 border-t border-ink/12 py-8 md:flex-row md:items-center md:justify-between">
          <p className="eyebrow">{site.footer.left}</p>
          <button
            type="button"
            data-cursor={ui.contact.top}
            data-magnetic
            onClick={() => scrollToTarget(0, reduced)}
            className="eyebrow text-ink"
          >
            {ui.contact.backToTop}
          </button>
          <p className="eyebrow">{site.footer.right}</p>
        </footer>
      </div>
    </section>
  )
}

/** The compact variant used for the social row: label above, waving handle below. */
function FlowLinkInline({ link }: { link: LinkSpec }) {
  const ref = useRef<HTMLAnchorElement & HTMLSpanElement>(null)
  const reduced = useAppStore((s) => s.reduced)
  const ui = useUI()
  // A normal space inside an inline-block collapses; nbsp keeps the word gap.
  const chars = useMemo(() => [...link.handle].map((char) => (char === ' ' ? '\u00a0' : char)), [link.handle])

  const wave = () => {
    if (reduced || !ref.current) return
    gsap.to(ref.current.querySelectorAll('[data-char]'), {
      yPercent: -26,
      skewX: -10,
      duration: 0.26,
      ease: 'sine.inOut',
      overwrite: true,
      stagger: { each: 0.016, from: 'start', yoyo: true, repeat: 1 },
    })
  }

  const text = (
    <span ref={ref} className="inline-flex overflow-hidden pb-[0.14em] -mb-[0.14em] whitespace-nowrap" aria-label={link.handle}>
      {chars.map((char, i) => (
        <span key={i} data-char aria-hidden className="inline-block will-change-transform">
          {char}
        </span>
      ))}
    </span>
  )
  const cls =
    'font-display text-[clamp(1.25rem,2.3vw,2.1rem)] font-medium leading-[1.1] tracking-[-0.03em] transition-colors duration-500'

  if (link.href) {
    return (
      <a
        href={link.href}
        target="_blank"
        rel="noreferrer noopener"
        onPointerEnter={wave}
        onFocus={wave}
        data-cursor={ui.contact.open}
        className={`${cls} text-ink hover:text-chrome`}
      >
        {text}
      </a>
    )
  }
  return (
    <span
      aria-disabled="true"
      onPointerEnter={wave}
      title={isPlaceholder(link.handle) ? ui.contact.notLinked : undefined}
      className={`${cls} cursor-default text-mist hover:text-chrome`}
    >
      {text}
    </span>
  )
}
