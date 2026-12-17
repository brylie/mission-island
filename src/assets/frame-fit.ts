import type { CrewAppearance } from '../crew-appearance.ts'
import { opticalDefaults } from '../frames.ts'
import { faceDepth } from './face-surface.ts'
import { salon as s } from './geometry/salon.ts'

const tau = Math.PI * s.turn

// Solve one plane for the entire pane. The lower inner corner of a wide
// square frame can be closer to the nose than its bridge attachment.
export function frameFit(a: CrewAppearance) {
  const { glasses, span, bridge, gauge, enamel, lens } = { ...opticalDefaults, ...a }
  const radius = s.gauge[gauge], color = s.enamel[enamel], y = s.cy + s.bridge[bridge]
  const mono = glasses === 'mono'
  const width = mono ? s.rx : s.span[span]
  const power = glasses === 'square' ? s.square : 1
  const arc = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), power)
  const inner = s.cx - width
  const seat = faceDepth(0, y + s.arch, a) + radius
  let z: number = s.z
  const rim = Array.from({ length: s.ring }, (_, i) => {
    const angle = tau * i / s.ring, u = arc(Math.cos(angle)), v = arc(Math.sin(angle))
    const dx = width * u, tip = glasses === 'wing' ? s.wings * Math.max(0, u) * Math.max(0, u) : 0
    const px = s.cx + dx, py = y + v * (mono ? s.drop : s.ry) + tip, offset = dx * s.slope
    z = Math.max(z, faceDepth(px, py, a) + radius + s.saddle + offset)
    return { px, py, offset, v }
  })
  return { rim, y, z, radius, color, lens, mono, inner, seat, edge: z + width * s.slope }
}
