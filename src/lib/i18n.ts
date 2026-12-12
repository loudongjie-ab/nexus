import { useMemo } from 'react'
import { site, type Site } from '../data/site'
import { siteZh } from '../data/site.zh'
import { ui, type Lang, type Ui } from '../data/i18n'
import { works, type Work } from '../data/works'
import { worksZh } from '../data/works.zh'
import { useAppStore } from '../store/app'

/**
 * Language-aware copy.
 *
 * Every visible string is read through these hooks so that toggling the
 * language re-renders the copy in place. Nothing here touches animation state,
 * so switching language never restarts the opening, the scroll timeline or a
 * live scene: only the words change.
 */

export function useLang(): Lang {
  return useAppStore((s) => s.lang)
}

export function useSite(): Site {
  const lang = useLang()
  return lang === 'zh' ? siteZh : site
}

export function useUI(): Ui {
  const lang = useLang()
  return ui[lang]
}

export function useWorks(): Work[] {
  const lang = useLang()
  return useMemo(
    () => (lang === 'zh' ? works.map((work) => ({ ...work, ...worksZh[work.id] })) : works),
    [lang],
  )
}
