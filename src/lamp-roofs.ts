import { loftDeck } from './boat-loft.ts'
import { millShelter } from './mill-hall.ts'
import type { Point } from './world.ts'

const half = 0.5
const roofs = [loftDeck, { ...millShelter, w: millShelter.width, d: millShelter.depth }]

// The supper lamp of the mill also serves the boat loft. Outside these two floors
// a crewmate keeps their torch, their porch light and the street lamps.
export const underSupperLamp = ({ x, z }: Point) => roofs.some((roof) => Math.abs(x - roof.x) <= roof.w * half && Math.abs(z - roof.z) <= roof.d * half)
