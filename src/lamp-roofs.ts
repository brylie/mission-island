import { loft } from './assets/geometry/boat-loft.ts'
import { loftDeck } from './boat-loft.ts'
import { millShelter } from './mill-hall.ts'
import { groundHeight } from './terrain.ts'
import type { Point } from './world.ts'

const half = 0.5
const roofs = [{ ...loftDeck, y: groundHeight(loftDeck) + loft.wall.h }, { ...millShelter, w: millShelter.width, d: millShelter.depth }]

// The supper lamp of the mill also serves the boat loft. Outside these two floors
// or up in the air above them, a crewmate keeps their torch, their porch light and the street lamps.
export const underSupperLamp = ({ x, y, z }: Point & { y: number }) => roofs.some((roof) => y < roof.y && Math.abs(x - roof.x) <= roof.w * half && Math.abs(z - roof.z) <= roof.d * half)
