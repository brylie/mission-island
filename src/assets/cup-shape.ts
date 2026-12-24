import { teaService } from './geometry/tea-room.ts'

type Ring = readonly [radius: number, y: number]

const { cup: c, sips } = teaService
const half = 0.5
const circle = Math.PI + Math.PI
const wall = c.rim * half
const lip = c.rim + c.height
const floor = c.rim + wall

const outside = (y: number) => c.foot + (c.top - c.foot) * (y - c.rim) / c.height
const inside = (y: number) => outside(y) - wall

// Half the cup in section: under the foot, up the outside, over the rim and down to the floor of the bowl.
export const cupWall: readonly Ring[] = [[0, c.rim], [c.foot, c.rim], [c.top, lip], [inside(lip), lip], [inside(floor), floor], [0, floor]]

// A painted ring round the outside, with nothing across the opening.
const low = c.height - wall, high = c.height + wall
export const cupBand: readonly Ring[] = [[outside(low), low], [c.top + wall * half, low], [c.top + wall * half, high], [outside(high), high]]

// The top of the tea and how wide it is there. A full cup stops just below the rim.
export function teaLevel(left: number) {
  const y = lip - c.bore * half - (sips - left) * c.drop
  return { y, radius: inside(y) }
}

// Turns a section around the upright axis. Each band has its own rings, so edges stay crisp.
export function turned(profile: readonly Ring[], sides: number) {
  const positions: number[] = [], indices: number[] = []
  for (let i = 1; i < profile.length; i++) {
    const start = positions.length / 'xyz'.length
    for (const [radius, y] of [profile[i - 1], profile[i]]) {
      for (let side = 0; side < sides; side++) {
        const angle = circle * side / sides
        positions.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
      }
    }
    for (let side = 0; side < sides; side++) {
      const next = (side + 1) % sides
      const a = start + side, b = start + next
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  return { positions, indices }
}
