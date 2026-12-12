/**
 * Interface language.
 *
 * The site ships in two languages: English is the original art direction, and
 * Simplified Chinese is a full translation of every visible string. Components
 * read copy through `useSite()` / `useWorks()` / `useUI()` (src/lib/i18n.ts) so
 * switching the language re-renders the copy without touching any animation.
 */
export type Lang = 'en' | 'zh'

const en = {
  meta: {
    title: 'NEXUS — Beyond Reality',
    description: 'NEXUS — Beyond Reality. An exploration of digital art, technology and imagination.',
  },
  loader: {
    stages: ['CALIBRATING SPACE', 'GATHERING PARTICLES', 'CONDENSING MATTER', 'READY'],
    aria: 'Loading NEXUS',
    studio: 'DIGITAL ART INSTALLATION',
    bottom: 'BEYOND REALITY',
  },
  nav: {
    menu: 'Menu',
    primary: 'Primary',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    close: 'CLOSE',
    switchLanguage: 'Switch to Chinese',
    languageName: '中文',
  },
  hero: {
    aria: 'NEXUS — Beyond Reality',
    intro: ['AN EXPLORATION OF DIGITAL ART,', 'TECHNOLOGY AND IMAGINATION.'],
    drag: 'DRAG',
  },
  universe: {
    departure: 'DEPARTURE',
    arrival: 'ARRIVAL',
  },
  works: {
    eyebrow: ['SELECTED', 'WORKS — 06'],
    lead: 'Six experiments, six different materials. Every cover below is rendered live: move across one and it answers.',
    open: 'OPEN WORK',
    openAria: 'Open',
  },
  detail: {
    eyebrow: 'NEXUS / SELECTED WORK',
    close: 'CLOSE ✕',
    closeAria: 'Close work',
    year: 'YEAR',
    medium: 'MEDIUM',
    hint: 'DRAG TO ORBIT · MOVE TO DISTURB · ARROW KEYS TO BROWSE',
    prev: 'PREV',
    prevAria: 'Previous work',
    next: 'NEXT',
    nextAria: 'Next work',
    cursorClose: 'CLOSE',
    cursorPrev: 'PREV',
    cursorNext: 'NEXT',
    viewAria: 'full view',
  },
  lab: {
    eyebrow: ['INTERACTIVE', 'PLAYGROUND — 03'],
    livePrefix: 'LIVE RENDER · ',
    liveSuffix: ' FPS',
    nothingPreRendered: 'NOTHING HERE IS PRE-RENDERED',
    dragRotate: 'DRAG TO ROTATE',
    staticPreview: 'STATIC PREVIEW',
    needsWebgl: 'THE 3D PREVIEW NEEDS WEBGL — THE CONTROLS STILL DESCRIBE THE DEFAULT SCENE',
    zoomOut: 'Zoom out',
    zoomIn: 'Zoom in',
    resetView: 'RESET VIEW',
    readout: { shape: 'SHAPE', color: 'COLOR', lighting: 'LIGHTING', particles: 'PARTICLES', speed: 'SPEED' },
    panel: {
      title: 'CONTROL PANEL',
      range: 'A — G',
      shape: 'SHAPE CONTROL',
      color: 'COLOR CONTROL',
      particles: 'PARTICLE CONTROL',
      speed: 'SPEED CONTROL',
      lighting: 'LIGHTING CONTROL',
      generate: 'GENERATE',
      restore: 'RESTORE',
      randomize: 'RANDOMIZE',
      reset: 'RESET',
      shapeGroup: 'Shape',
      colorGroup: 'Color',
      lightingGroup: 'Lighting',
      particlesSlider: 'Particles',
      speedSlider: 'Speed',
    },
  },
  about: {
    eyebrow: 'ABOUT THE CREATOR — 04',
    name: 'NAME',
    role: 'ROLE',
    basedIn: 'BASED IN',
    whatIDo: 'WHAT I DO',
    tools: 'TOOLS & MATERIALS',
  },
  contact: {
    eyebrow: 'CONTACT — 05',
    socialMedia: 'SOCIAL MEDIA',
    notLinked: 'NOT LINKED YET — SET THE URL IN src/data/site.ts',
    open: 'OPEN',
    top: 'TOP',
    backToTop: 'BACK TO TOP ↑',
  },
  workFallback: {
    staticPreview: (title: string) => `${title} (static preview)`,
  },
  error: {
    title: 'Something broke the illusion.',
    body: 'The page hit an unexpected error. Reloading rebuilds every scene from scratch.',
    reload: 'RELOAD',
  },
}

export type Ui = typeof en

const zh: Ui = {
  meta: {
    title: 'NEXUS — 超越现实',
    description: 'NEXUS — 超越现实。一场关于数字艺术、技术与想象的探索。',
  },
  loader: {
    stages: ['校准空间', '汇聚粒子', '凝聚物质', '就绪'],
    aria: '正在加载 NEXUS',
    studio: '数字艺术装置',
    bottom: '超越现实',
  },
  nav: {
    menu: '菜单',
    primary: '主导航',
    openMenu: '打开菜单',
    closeMenu: '关闭菜单',
    close: '关闭',
    switchLanguage: '切换到英文',
    languageName: 'EN',
  },
  hero: {
    aria: 'NEXUS — 超越现实',
    intro: ['一场关于数字艺术、', '技术与想象的探索。'],
    drag: '拖动',
  },
  universe: {
    departure: '出发',
    arrival: '抵达',
  },
  works: {
    eyebrow: ['精选', '作品 — 06'],
    lead: '六个实验，六种材质。每一张封面都在实时渲染：靠近它，它会回应。',
    open: '打开作品',
    openAria: '打开',
  },
  detail: {
    eyebrow: 'NEXUS / 精选作品',
    close: '关闭 ✕',
    closeAria: '关闭作品',
    year: '年份',
    medium: '媒介',
    hint: '拖动旋转 · 移动扰动 · 方向键切换',
    prev: '上一个',
    prevAria: '上一件作品',
    next: '下一个',
    nextAria: '下一件作品',
    cursorClose: '关闭',
    cursorPrev: '上一个',
    cursorNext: '下一个',
    viewAria: '全屏查看',
  },
  lab: {
    eyebrow: ['交互', '实验室 — 03'],
    livePrefix: '实时渲染 · ',
    liveSuffix: ' FPS',
    nothingPreRendered: '一切皆实时渲染',
    dragRotate: '拖动旋转',
    staticPreview: '静态预览',
    needsWebgl: '3D 预览需要 WEBGL — 控件仍描述默认场景',
    zoomOut: '缩小',
    zoomIn: '放大',
    resetView: '重置视角',
    readout: { shape: '形状', color: '颜色', lighting: '光照', particles: '粒子', speed: '速度' },
    panel: {
      title: '控制面板',
      range: 'A — G',
      shape: '形状控制',
      color: '颜色控制',
      particles: '粒子控制',
      speed: '速度控制',
      lighting: '光照控制',
      generate: '生成',
      restore: '还原',
      randomize: '随机生成',
      reset: '重置',
      shapeGroup: '形状',
      colorGroup: '颜色',
      lightingGroup: '光照',
      particlesSlider: '粒子',
      speedSlider: '速度',
    },
  },
  about: {
    eyebrow: '关于创作者 — 04',
    name: '姓名',
    role: '身份',
    basedIn: '所在地',
    whatIDo: '我能做什么',
    tools: '工具与材料',
  },
  contact: {
    eyebrow: '联系 — 05',
    socialMedia: '社交媒体',
    notLinked: '尚未填写链接 — 请到 src/data/site.ts 中配置',
    open: '打开',
    top: '顶部',
    backToTop: '回到顶部 ↑',
  },
  workFallback: {
    staticPreview: (title: string) => `${title}（静态预览）`,
  },
  error: {
    title: '幻觉被打断了。',
    body: '页面遇到了意外错误。刷新会从头重建所有场景。',
    reload: '刷新',
  },
}

export const ui: Record<Lang, Ui> = { en, zh }
