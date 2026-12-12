import type { Site } from './site'

/**
 * Simplified Chinese copy for every part of the site. Typed against `site`, so
 * a missing or renamed field fails `npm run typecheck` instead of shipping an
 * untranslated section. Personal data stays a clear `[占位符]`.
 */
export const siteZh: Site = {
  name: 'NEXUS',
  tagline: '超越现实。',
  subtitle: '一场关于数字艺术、技术与想象的探索。',
  cornerLeft: '创意作品集 / 2026',
  scrollHint: '向下探索',

  nav: [
    { label: '首页', href: '#home' },
    { label: '作品', href: '#works' },
    { label: '实验室', href: '#experiments' },
    { label: '关于', href: '#about' },
    { label: '联系', href: '#contact' },
  ],

  universe: {
    title: '进入数字宇宙',
    titleLines: ['进入', '数字', '宇宙'],
    intro: '把装置留在身后。接下来是一片没有地面、没有地平线的空间。',
    chapters: [
      {
        index: '01',
        label: '引力',
        text: '悬浮于虚空的结构。玻璃、铬与光彼此维持着位置。',
      },
      {
        index: '02',
        label: '物质',
        text: '这里的每一个表面都是实时计算的。没有一处是画上去的，一切都是模拟出来的。',
      },
      {
        index: '03',
        label: '纵深',
        text: '你走得越深，宇宙越忘记自己的边界。',
      },
    ],
  },

  works: {
    title: '精选作品',
    subtitle: '数字实验合集。',
  },

  lab: {
    title: '玩转数字物质。',
    intro: '一座实时实验室。右侧的每个控件都直接接入场景。',
    introStacked: '一座实时实验室。下方的每个控件都直接接入场景。',
  },

  about: {
    title: '创作背后。',
    // ---- placeholder profile: replace freely --------------------------------
    creator: {
      name: '[你的名字]',
      role: '[数字艺术家 / 创意开发者]',
      location: '[城市，国家]',
      statement: '[用一句话写下你的创作理念。]',
      bio: '[用两三句话介绍你的创作：你做什么、用什么工具、为什么而做。]',
    },
    capabilities: [
      { label: '创意构思', note: '概念先于像素。' },
      { label: '数字艺术', note: '只在运行时存在的图像。' },
      { label: '交互设计', note: '观众也是作品的一部分。' },
      { label: '前端开发', note: '为稳定六十帧而工程化。' },
      { label: '3D 可视化', note: '从第一性原理构建空间、光与材质。' },
      { label: '实验技术', note: '着色器、模拟，以及下一种可能。' },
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
    title: '一起创造不可能。',
    intro: '欢迎合作、委托，以及从未有人尝试过的实验。',
    email: { label: '邮箱', handle: '[YOUR@EMAIL.COM]', href: '' },
    social: [
      { label: '微信', handle: '[你的微信号]', href: '' },
      { label: '微博', handle: '[@你的微博]', href: '' },
      { label: '小红书', handle: '[@你的小红书]', href: '' },
      { label: '哔哩哔哩', handle: '[你的B站UID]', href: '' },
      { label: '抖音', handle: '[@你的抖音]', href: '' },
    ],
    portfolio: { label: '作品集', handle: '[YOUR-PORTFOLIO.COM]', href: '' },
  },

  footer: {
    left: 'NEXUS — 超越现实',
    right: '在你的浏览器中实时渲染',
  },
}
