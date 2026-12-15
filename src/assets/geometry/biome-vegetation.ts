// All three biome callers use the same starting dimensions for props and their support footprints.
export const biomePatchGeometry = {
  tree: { baseHeightM: 2.7, heightPerRadianM: 0.24, supportWidthM: 0.53 },
  rock: { baseSizeM: 0.8, sizePerRadianM: 0.13, supportDepthRatio: 1.1, supportHeightRatio: 0.51 },
} as const

export const juniperSupport = {
  approach: 5.2,
  shadow: {
    rise: 0.014,
    hare: { depth: 0.076, edge: 0.171, dark: 0.26 },
    fox: { depth: 0.18, edge: 0.276, dark: 0.21 },
  },
  visibility: 148,
  logs: { offsets: [-0.8, 0, 0.8], width: 0.8, depth: 0.45, height: 0.42 },
  trees: { width: 0.5, depth: 0.5 },
  stones: { widthRatio: 0.84, depthRatio: 0.92 },
} as const
