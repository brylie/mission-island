import type { CrewAppearance } from '../crew-appearance.ts'
import { faceDepth } from './face-surface.ts'
import { faceDetails } from './geometry/crew-face.ts'

const components = 3
const halfTurns = 2
const { sides, clearance, edge, red, patterns } = faceDetails

// One triangle fan per mark in a shared mesh. Tint the skin material itself
// so the freckles follow changes in complexion and the island's lighting.
export function faceMarks(look: CrewAppearance) {
  if (!look.details || look.details === 'none') return
  const dots = patterns[look.details]
  const positions: number[] = [], indices: number[] = [], colors: number[] = []
  function point(x: number, y: number, pigment: number) {
    positions.push(x, y, faceDepth(x, y, look) + clearance)
    colors.push(1 - red * pigment, 1 - pigment, 1 - pigment, 1)
  }
  for (const [x, y, width, height, shear, pigment] of dots) {
    const center = positions.length / components
    point(x, y, pigment)
    for (let i = 0; i < sides; i++) {
      const angle = -i * Math.PI * halfTurns / sides
      const dy = height * Math.sin(angle)
      point(x + width * Math.cos(angle) + shear * dy, y + dy, pigment * edge)
      indices.push(center, center + 1 + i, center + 1 + (i + 1) % sides)
    }
  }
  return { positions, indices, colors }
}
