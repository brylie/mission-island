import type { CrewAppearance } from '../crew-appearance.ts'

type Direction = { x: number, y: number, z: number }
export type Daylight = { sun: Direction, intensity: number, rain: number }

const response = 7
const sideLimit = 0.21
const fullSun = 0.78
const brimPass = 0.52
const lensPass = 0.28
const monoclePass = 0.64

export function sunProtection(look: CrewAppearance, hatVisible: boolean) {
  const { glasses, lens, hat } = look
  const tinted = glasses && glasses !== 'none' && lens && lens !== 'clear'
  const transmission = tinted ? (glasses === 'mono' ? monoclePass : lensPass) : 1
  const brim = hatVisible && hat !== 'none' && hat !== 'buoy-hat' && hat !== 'reed-crown' && hat !== 'bramble-beret'
  return transmission * (brim ? brimPass : 1)
}

// The sun points from the ground to the sky. A high sun falls above a
// level gaze, but still catches someone looking up. Ease the lids over time.
export function sunGlare(day: Daylight, facing: Direction, exposure: number, previous: number, elapsed: number) {
  const { sun, intensity, rain } = day
  if (exposure <= 0 || sun.y <= 0 || intensity <= 0 || rain > 0) return 0
  const dot = facing.x * sun.x + facing.y * sun.y + facing.z * sun.z
  const direct = Math.max(0, (dot - sideLimit) / (1 - sideLimit))
  const target = direct * Math.min(1, intensity / fullSun) * exposure
  return previous + (target - previous) * (1 - Math.exp(-response * Math.max(0, elapsed)))
}
