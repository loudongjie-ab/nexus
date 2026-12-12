import type { Work, WorkId } from './works'

/** The parts of a work that change with the interface language. */
export type WorkTranslation = Pick<Work, 'category' | 'summary' | 'description' | 'medium' | 'cursor'>

/**
 * Chinese copy for the six works. Titles, indices and years are the artwork's
 * own name and do not translate.
 */
export const worksZh: Record<WorkId, WorkTranslation> = {
  'liquid-reality': {
    category: '液态金属 / 流体形变 / 银色反射',
    summary: '一具永不静止的熔融铬体。',
    description:
      '一张活着的曲面不断朝内折叠，每一帧都重新计算自己的反射，于是金属仿佛在思考它所在的房间。它并非被雕塑出来的：你看到的形状是此刻正在求值的湍流。在表面移动，去搅动它。',
    medium: '实时 GLSL / 60 FPS',
    cursor: '搅动',
  },
  nebula: {
    category: '紫蓝色星云 / 宇宙尘埃 / 空间光',
    summary: '以滚动速度呼吸的星际气体。',
    description:
      '三层电离云以不同深度漂移，内里被一颗始终不肯露面的恒星照亮。尘埃带切过辉光，稀疏的星场在它们背后闪烁。这是一团体积，而不是一张图：移动时每一层向侧边滑开，露出它们之间的空间。',
    medium: '实时 GLSL / 60 FPS',
    cursor: '漂移',
  },
  'organic-matter': {
    category: '有机形态 / 柔软材质 / 持续生长',
    summary: '彼此融合、分裂、不断生长的柔软躯体。',
    description:
      '六颗细胞漂浮在珍珠色的介质中。它们相互伸探、融为一个生命体、再分开，一次次重复却从不重复同一个姿态。光沉进表面而不是弹开，正是这一点让它们看起来像柔软的肉体。群体朝靠近的事物倾斜，仿佛那是温度。',
    medium: '光线步进 SDF / 实时',
    cursor: '生长',
  },
  'chrome-architecture': {
    category: '未来建筑 / 镜面材质 / 几何空间',
    summary: '一座没有倒影可映的镜子之城。',
    description:
      '完美的铬质巨碑立在无地的黑暗里。它们唯一的光源是细窄的发光缝隙，唯一的质地是彼此。镜头缓缓环绕广场，而你倾斜地平线，于是天际线每秒都被重新搭建。',
    medium: 'PBR / 实时反射',
    cursor: '环游',
  },
  'particle-soul': {
    category: '粒子聚合 / 消散 / 动能',
    summary: '成千上万颗粒子，正在决定要不要成为一个形状。',
    description:
      '一团带电尘埃聚成一个躯体，维持片刻，又临阵动摇、散落一地。在两种状态之间，每颗粒子都沿着流场走出自己的路径，因此每次转变都不相同。靠近时，躯体会瑟缩。',
    medium: 'GPU 粒子 / 实时',
    cursor: '脉动',
  },
  'digital-dream': {
    category: '超现实抽象 / 梦境空间 / 柔光',
    summary: '一条只在你注视时才存在的地平线。',
    description:
      '一轮苍白的太阳悬在水面之上，而那水从没有人倾倒过。玻璃透镜从旁漂过，把光线折成缓慢的光晕；尘埃不是落下，而是升起。一切微微失焦，像一个地方在你试图回忆它时的样子。光源会跟随你。',
    medium: '实时 GLSL / 60 FPS',
    cursor: '入梦',
  },
}
