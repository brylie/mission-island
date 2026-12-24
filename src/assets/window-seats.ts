import type { StarterBuilding } from '../worlds/starter/layout/places.ts'
import { coastalDetails } from './geometry/coastal-architecture.ts'
import { householdPaper, sashSection } from './geometry/rooms.ts'
import { roofCut } from '../roof-cut.ts'
import { roomPlan } from '../walk-in-rooms.ts'
import { starterHouseModel, joinery } from './geometry/starter-house.ts'

const { windows, chimney } = starterHouseModel
const sides = [-1, 1]
const half = 0.5

export function sashWidth(w: number) {
  const scale = w < sashSection.small ? sashSection.taper : 1
  const centre = w < sashSection.small ? w * sashSection.tight : w * windows.sideFraction
  return { centre, scale }
}

// Over a walk-in shop the painted sashes belong to the flat upstairs.
export function sashHeight(house: StarterBuilding, ratio: number = windows.heightRatio) {
  const plan = roomPlan(house)
  return plan?.upstairs ? (plan.storey + house.h) * half : house.h * ratio
}

// Where a street window lets its evening light out. A schoolroom's own windows
// are wider and lower than the painted sashes of a house.
export function streetLight(house: StarterBuilding) {
  const plan = roomPlan(house)
  const window = plan && !plan.upstairs ? plan.openings.find(({ sill }) => sill) : undefined
  if (!window) return { ...sashWidth(house.w), y: windows.heightRatio * house.h }
  return { centre: Math.abs(window.x), scale: window.w / windows.glazing.size[0], y: (window.sill + window.head) * half }
}

interface Opening {
  x: number
  y: number
  z: number
  scale: number
  nx: number
  nz: number
  motif: number
  large: boolean
  attic?: boolean
}

export function openings(house: StarterBuilding, household: boolean) {
  const { w, d, frontage } = house
  const plan = roomPlan(house)
  if (plan && !plan.upstairs) return []
  const motifs = householdPaper.building[frontage ?? 'boatwright']
  const result: Opening[] = []
  const available = householdPaper.valance.widths.map((_, i) => (motifs[1] + i) % householdPaper.valance.widths.length)
    .filter((i) => !(motifs as readonly number[]).includes(i))
  let next = 0
  const y = sashHeight(house)
  const side = coastalDetails.sideLights
  const span = d * half - side.bay
  for (const sign of sides) {
    const main = sign < 0 ? motifs[0] : motifs[1]
    const { centre, scale } = sashWidth(w)
    const x = sign * centre
    result.push({ scale, x, y, z: -d * half, nx: 0, nz: -1, motif: main, large: false })
    result.push({ scale, x, y, z: d * half, nx: 0, nz: 1, motif: available[next++], large: false })
    if (span < side.width * half) continue
    for (const end of sides) {
      result.push({ scale: 1, x: sign * w * half, y: sashHeight(house, side.rise), z: end * span, nx: sign, nz: 0, motif: available[next++], large: true })
    }
    if (household && d >= chimney.houseMinimumWidth) {
      result.push({ scale: 1, x: sign * w * half, y, z: 0, nx: sign, nz: 0, motif: main, large: false })
    }
  }
  return result
}

// The long glazed band in each net loft has two lights with one
// central mullion apiece. The attic borrows the same pair of atlas layers.
export function atticWindows(house: StarterBuilding) {
  const { frontage, w, h, d } = house
  if (frontage !== 'blue' && frontage !== 'boatwright') return []
  const l = coastalDetails.loft
  const x = frontage === 'blue' ? w * joinery.repair.x : 0
  const spacing = l.span / sides.length
  const motifs = householdPaper.attic[frontage]
  return sides.map((sign, index) => ({
    x: x + sign * half * spacing,
    z: -d * half,
    y: h + roofCut(house).authored * half,
    nx: 0,
    nz: -1,
    scale: 1,
    large: false,
    motif: motifs[index],
    attic: true,
  }))
}
