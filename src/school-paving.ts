import { coastalDetails } from './assets/geometry/coastal-architecture.ts'
import { joinery } from './assets/geometry/starter-house.ts'
import { civic } from './assets/geometry/civic.ts'
import { roofCut } from './roof-cut.ts'
import { publicBuildings } from './worlds/starter/layout/places.ts'
import type { Point } from './world.ts'

const school = publicBuildings.find(({ frontage }) => frontage === 'school')!
const half = 0.5
const schoolEdge = school.z - school.d * half
const { forecourt, belfry: tower } = civic.school

// Where the bell hangs, over the middle of the roof.
export const belfry = { x: school.x, y: school.h + roofCut(school).rise + tower.sill + tower.rise - tower.hanger, z: school.z }

export function schoolPaving({ x, z }: Point) {
  return x >= school.x + forecourt.left && x <= school.x + forecourt.right
    && z >= schoolEdge - forecourt.depth && z <= schoolEdge
}

const { stair } = joinery
const { steps } = coastalDetails
const clinic = publicBuildings.find(({ frontage }) => frontage === 'clinic')!
const clinicEdge = clinic.z + clinic.d * half
const stairTop = stair.y + stair.size[1] * half
const ramp = civic.clinic.entrance
const westWall = clinic.x - clinic.w * half

export function clinicRamp({ x, z }: Point) {
  const away = westWall - x
  return away >= 0 && away <= ramp.run && Math.abs(z - clinic.z) <= ramp.path * half
    ? ramp.top - (ramp.top - ramp.foot) * away / ramp.run
    : 0
}

const stepTop = steps.rise + steps.edge * half

// The stone step overlaps the wooden tread, so take the higher surface in the
// overlap. The school floor is level with its flags and needs no step.
export function civicStep({ x, z }: Point) {
  const across = Math.abs(x - clinic.x)
  if (across > steps.width * half) return 0
  const out = z - clinicEdge
  if (across <= stair.size[0] * half && Math.abs(out - stair.z) <= stair.size[2] * half) return stairTop
  return Math.abs(out - steps.offset) <= steps.depth * half ? stepTop : 0
}
