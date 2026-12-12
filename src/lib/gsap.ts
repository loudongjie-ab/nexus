import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { useGSAP } from '@gsap/react'

// Every visit starts at the top, with the opening sequence: the browser's own
// scroll restoration would drop the visitor mid-page while it plays. This must
// happen before ScrollTrigger registers. ScrollTrigger adopts whatever the
// setting is at that moment and keeps re-applying it on every refresh.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, useGSAP)

gsap.defaults({ ease: 'expo.out', duration: 1.2 })

export { gsap, ScrollTrigger, useGSAP }

/** Eases shared by DOM and WebGL motion so the whole site moves with one voice. */
export const EASE = {
  out: 'expo.out',
  inOut: 'expo.inOut',
  smooth: 'power3.inOut',
  soft: 'power2.out',
} as const

export function scrollToTarget(target: string | number | Element, immediate = false) {
  gsap.to(window, {
    scrollTo: { y: target, autoKill: true },
    duration: immediate ? 0 : 1.6,
    ease: 'expo.inOut',
    overwrite: 'auto',
  })
}
