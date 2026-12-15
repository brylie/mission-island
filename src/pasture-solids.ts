import { croft, meadow, paddock } from './assets/geometry/pasture.ts'

const half = 0.5

// The save migration and the two physics worlds use exactly the same margins.
export const pastureSolids = [
  paddock.tree,
  paddock.trough,
  ...meadow.calls.flatMap(({ x, z }, i) => [
    { x, z, w: croft.depth, d: croft.depth, h: croft.height },
    { x: x + (i ? 1 : -1) * croft.run * half, z, w: croft.run, d: croft.depth, h: croft.axis },
  ]),
]
