/**
 * Site-wide configuration.
 *
 * Everything personal lives here so it can be replaced without touching
 * components. Values wrapped in [brackets] are placeholders on purpose:
 * this project does not invent a biography, clients or awards.
 */
export type NavLink = { label: string; href: string }
export type ExternalLink = { label: string; handle: string; href: string }

export const site = {
  name: 'NEXUS',
  tagline: 'BEYOND REALITY.',
  subtitle: 'AN EXPLORATION OF DIGITAL ART, TECHNOLOGY AND IMAGINATION.',
  cornerLeft: 'CREATIVE PORTFOLIO / 2026',
  scrollHint: 'SCROLL TO EXPLORE',

  nav: [
    { label: 'HOME', href: '#home' },
    { label: 'WORKS', href: '#works' },
    { label: 'EXPERIMENTS', href: '#experiments' },
    { label: 'ABOUT', href: '#about' },
    { label: 'CONTACT', href: '#contact' },
  ] as NavLink[],

  universe: {
    title: 'ENTER THE DIGITAL UNIVERSE',
    /** Three display lines; the fallback and the pinned frame both use them. */
    titleLines: ['ENTER THE', 'DIGITAL', 'UNIVERSE'],
    intro: 'Leave the installation behind. What follows is a space with no floor and no horizon.',
    chapters: [
      {
        index: '01',
        label: 'GRAVITY',
        text: 'Structures suspended in nothing. Glass, chrome and light hold each other in place.',
      },
      {
        index: '02',
        label: 'MATTER',
        text: 'Every surface here is computed in real time. Nothing is painted, everything is simulated.',
      },
      {
        index: '03',
        label: 'DEPTH',
        text: 'The further you travel, the more the universe forgets its own edges.',
      },
    ],
  },

  works: {
    title: 'SELECTED WORKS',
    subtitle: 'A COLLECTION OF DIGITAL EXPERIMENTS.',
  },

  lab: {
    title: 'PLAY WITH DIGITAL MATTER.',
    intro: 'A live laboratory. Every control on the right is wired directly into the scene.',
    // Same sentence for narrow screens, where the controls sit under the scene.
    introStacked: 'A live laboratory. Every control below is wired directly into the scene.',
  },

  about: {
    title: 'BEHIND THE CREATION.',
    // ---- placeholder profile: replace freely --------------------------------
    creator: {
      name: '[YOUR NAME]',
      role: '[DIGITAL ARTIST / CREATIVE DEVELOPER]',
      location: '[CITY, COUNTRY]',
      statement: '[Replace this line with a one-sentence statement about your practice.]',
      bio: '[Replace this paragraph with a short introduction: what you create, the tools you work with, and what drives the work. Two or three sentences are enough.]',
    },
    capabilities: [
      { label: 'CREATIVE THINKING', note: 'Concept before pixels.' },
      { label: 'DIGITAL ART', note: 'Images that only exist while they run.' },
      { label: 'INTERACTIVE DESIGN', note: 'The visitor is part of the piece.' },
      { label: 'FRONTEND DEVELOPMENT', note: 'Engineered to stay at sixty frames.' },
      { label: '3D VISUALIZATION', note: 'Space, light and material from first principles.' },
      { label: 'EXPERIMENTAL TECHNOLOGY', note: 'Shaders, simulation and whatever comes next.' },
    ],
    skills: [
      'THREE.JS',
      'WEBGL',
      'GLSL',
      'REACT',
      'TYPESCRIPT',
      'GSAP',
      'SHADERS',
      'MOTION',
      'PROCEDURAL',
      'REAL-TIME',
    ],
  },

  contact: {
    title: "LET'S CREATE SOMETHING IMPOSSIBLE.",
    intro: 'Open for collaborations, commissions and experiments that have never been tried before.',
    // Leave `href` empty until configured: the UI then shows the link as an
    // unconfigured placeholder instead of pointing somewhere that does not exist.
    email: { label: 'EMAIL', handle: '[YOUR@EMAIL.COM]', href: '' },
    social: [
      { label: 'WECHAT', handle: '[WECHAT ID]', href: '' },
      { label: 'WEIBO', handle: '[@YOUR_WEIBO]', href: '' },
      { label: 'XIAOHONGSHU', handle: '[@YOUR_XIAOHONGSHU]', href: '' },
      { label: 'BILIBILI', handle: '[YOUR_BILIBILI_UID]', href: '' },
      { label: 'DOUYIN', handle: '[@YOUR_DOUYIN]', href: '' },
    ] as ExternalLink[],
    portfolio: { label: 'PORTFOLIO', handle: '[YOUR-PORTFOLIO.COM]', href: '' } as ExternalLink,
  },

  footer: {
    left: 'NEXUS — BEYOND REALITY',
    right: 'RENDERED LIVE IN YOUR BROWSER',
  },
}

export type Site = typeof site
