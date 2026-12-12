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
    // ---- profile -----------------------------------------------------------
    creator: {
      name: 'LOUDONGJIE',
      role: 'AI ENTHUSIAST',
      location: 'HANGZHOU, CHINA',
      statement:
        'I believe imagination should be a place you can walk into, so I use AI, shaders and real-time graphics to turn what I see in my head into spaces you can enter.',
      bio: "I'm Loudongjie, an AI enthusiast based in Hangzhou. Most of my days go into one question: how can AI take part in making things — from generating images and hand-writing shaders to letting three-dimensional scenes breathe in real time inside a browser. NEXUS gathers those experiments in one place: not a résumé, but a map that is still being drawn.",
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
    // Leave `href` empty until configured: the UI then shows the handle as an
    // unlinked value instead of pointing somewhere that does not exist.
    email: { label: 'EMAIL', handle: 'loudongjie74@gmail.com', href: 'mailto:loudongjie74@gmail.com' },
    social: [
      { label: 'WECHAT', handle: 'lou-_-dj', href: '' },
      { label: 'DOUYIN', handle: '31990476660', href: '' },
    ] as ExternalLink[],
    portfolio: { label: 'PORTFOLIO', handle: 'IN PROGRESS', href: '' } as ExternalLink,
  },

  footer: {
    left: 'NEXUS — BEYOND REALITY',
    right: 'RENDERED LIVE IN YOUR BROWSER',
  },
}

export type Site = typeof site
