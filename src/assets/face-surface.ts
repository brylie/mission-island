import type { CrewAppearance } from '../crew-appearance.ts'
import { headSection, skull } from './crew-scalp.ts'
import { crewFace } from './geometry/crew-face.ts'

const { faces, noses, jaw, chin, planes, cheek, tip, wing, bridge, complexion, nostril, noseLight } = crewFace
const twice = 2
const ellipsePower = twice / crewFace.skull.softness
const half = 0.5
const heights = [...skull.map(([y]) => y), ...crewFace.parallels].sort((a, b) => a - b)

function falloff(distance: number, spread: number) {
  const u = distance / spread
  return Math.exp(-u * u)
}

// Add both sides so a plane crossing the midline has no sharp crease there.
function pair(x: number, y: number, anchor: number, level: number, width: number, height: number) {
  return (falloff(x - anchor, width) + falloff(x + anchor, width)) * falloff(y - level, height)
}

function faceSection(y: number, appearance: CrewAppearance) {
  const { center, width, depth } = headSection(y)
  const shape = faces[appearance.face ?? 'oval']
  const taper = shape.jaw * falloff(y - jaw.height, jaw.spread) + shape.chin * falloff(y - chin.height, chin.spread)
  return { center, width: width + taper, depth, cheekDepth: shape.cheek, nose: noses[appearance.nose ?? 'round'] }
}

type Section = ReturnType<typeof faceSection>

function front(x: number, y: number, section: Section) {
  const { center, width, depth, cheekDepth, nose } = section
  const fraction = Math.max(0, 1 - Math.abs(x / width) ** ellipsePower) ** (1 / ellipsePower)
  let relief = cheekDepth * pair(x, y, ...cheek)
  for (const [anchor, level, w, h, lift] of planes) relief += lift * pair(x, y, anchor, level, w, h)
  relief += nose.bridge * falloff(x, bridge.width) * falloff(y - bridge.y, bridge.rise)
  relief += nose.tip * falloff(x, nose.width) * falloff(y - nose.y, y < nose.y ? tip.below : tip.above)
  relief += wing.depth * pair(x, y, nose.wing, nose.y - wing.drop, wing.width, wing.radius)
  return center + (depth + relief) * fraction
}

export function faceDepth(x: number, y: number, appearance: CrewAppearance) {
  return front(x, y, faceSection(y, appearance))
}

function paintSkin(colors: number[], x: number, y: number, nose: Section['nose'], forward: number) {
  const { base, rise, green, blue, noseWidth, noseHeight } = complexion
  const warmth = forward * (pair(x, y, ...complexion.cheek) + falloff(x, noseWidth) * falloff(y - nose.y, noseHeight))
  const cavity = forward * pair(x, y, nose.wing - nostril.inset, nose.y - nostril.drop, nostril.width, nostril.radius)
  const shade = (base + (1 - base) * Math.min(1, y / rise)) * (1 - nostril.shade * cavity)
  const flush = noseLight.warmth * cavity
  colors.push(shade, shade * (1 - green * warmth - flush), shade * (1 - blue * warmth - flush), 1)
}

// Soften the downward normal under the tip to suggest light returned from
// the upper lip. Without it, the overhead key paints a single dark stripe.
export function softenNose(normals: ArrayLike<number>, positions: number[], appearance: CrewAppearance) {
  const values = Float32Array.from(normals)
  const { y } = noses[appearance.nose ?? 'round']
  const components = 3
  for (let i = 0; i < positions.length; i += components) {
    const j = i + 1, k = j + 1
    if (positions[k] <= 0) continue
    const weight = falloff(positions[i], noseLight.width) * falloff(positions[j] - y + noseLight.drop, noseLight.height)
    values[i] *= 1 - noseLight.lateral * weight
    if (values[j] < 0) values[j] *= 1 - noseLight.soften * weight
    const length = Math.hypot(values[i], values[j], values[k])
    values[i] /= length
    values[j] /= length
    values[k] /= length
  }
  return values
}

// Walk from the right temple across the nose, then round the nape.
// Bias the front parallels toward the bridge while keeping broad facets at the back.
const { softness, sides, frontQuarter, rearQuarter } = crewFace.skull
const meridians = Array.from({ length: sides }, (_, i) => {
  const u = (i - frontQuarter) / frontQuarter
  const angle = u <= 1 ? u * Math.abs(u) : 1 + (i - frontQuarter * twice) / rearQuarter
  const sine = Math.sin(angle * Math.PI * half)
  return { across: -Math.sign(sine) * Math.abs(sine) ** softness, forward: u <= 1 ? Math.cos(angle * Math.PI * half) : 0 }
})

export function sculptFace(appearance: CrewAppearance) {
  const positions: number[] = [], colors: number[] = []
  let anchor: [number, number, number] = [0, 0, 0]
  for (const y of heights) {
    const section = faceSection(y, appearance)
    const { center, width, depth, nose } = section
    for (const { across, forward } of meridians) {
      const x = width * across
      const z = forward ? front(x, y, section) : center - depth * (1 - Math.abs(across) ** ellipsePower) ** (1 / ellipsePower)
      if (across === 0 && z > anchor[2]) anchor = [0, y, z]
      positions.push(x, y, z)
      paintSkin(colors, x, y, nose, forward)
    }
  }
  return { positions, colors, anchor }
}
