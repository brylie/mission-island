import { skin, sunrise } from './coachwork'
import { boxSurfaceUVs } from '../surface-uvs'
import { buildRoadCab, wing, countryTread } from './road-cab'
import { roadCabs } from './geometry/road-cab'
import { localBeam } from '../local-beam'
import type { Point } from '../world'
import type { Material } from '@babylonjs/core/Materials/material'
import { SpotLight } from '@babylonjs/core/Lights/spotLight'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { flatbedBody, flatbedDeck, flatbedLights, flatbedTireDepth, flatbedWheelLayout, truckBed, truckSideRails, truckTailLip } from './geometry/flatbed'
import { batchRigidParts, dressFleetWheel, fleetPaint, vehicleBodywork, type VehicleBodywork } from './vehicle-kit'

const sides = [-1, 1] as const
const half = 0.5
const quarterTurn = Math.PI * half
const frontAxleIndex = 1
const headlightEnableThreshold = 0.04
const headlightIntensityGain = 2.3

type Beam = typeof flatbedLights[keyof typeof flatbedLights]['beam']

function createBeam(truck: TransformNode, name: string, { at, direction, angle, exponent, color, range }: Beam) {
  const beam = new SpotLight(name, Vector3.FromArray(at), Vector3.FromArray(direction), angle, exponent, truck.getScene())
  beam.parent = truck
  beam.diffuse = Color3.FromHexString(color)
  beam.range = range
  return beam
}

function buildDeck({ box, paintRecipe }: MeshFactory, truck: TransformNode) {
  const { renderInset, thickness: deckThickness, seamsAt: trim, seams, sideRails } = flatbedDeck
  const { top, center, width, length } = truckBed
  const deckTop = top - renderInset
  const grain = paintRecipe('weathered-board')
  const board = width / (seams.x.length + 1)
  for (let i = 0; i <= seams.x.length; i++) {
    const x = -width * half + (i + half) * board
    const base = box(x, deckTop - deckThickness * half, center, board - trim.width, deckThickness, length, grain, truck)
    base.name = 'Deck'
    boxSurfaceUVs(base, false, x)
    for (const sign of sides) {
      box(x, deckTop + trim.rise * half, center + sign * (length * half - trim.band), trim.nail, trim.rise, trim.nail, fleetPaint.bumper, truck)
    }
  }
  for (const x of seams.x) {
    box(x, deckTop + seams.lift, center, seams.width, seams.height, length - seams.endInset, seams.finish, truck, false)
  }

  const { x: railX, height: railHeight, thickness } = truckSideRails
  const { post, lowerBoard, upperBoard } = sideRails
  const planks = grain
  const endPost = (length - post.depth) * half
  const posts = [-endPost, 0, endPost]
  const joint = post.depth * half + post.jointGap
  for (const side of sides) {
    const x = side * railX
    for (const along of posts) {
      box(x, deckTop + railHeight * half, center + along, thickness + post.extraWidth, railHeight, post.depth, fleetPaint.frame, truck)
    }
    for (let i = 1; i < posts.length; i++) {
      const start = posts[i - 1] + joint
      const end = posts[i] - joint
      const boardZ = center + (start + end) * half
      boxSurfaceUVs(box(x, deckTop + lowerBoard.rise, boardZ, thickness, lowerBoard.height, end - start, planks, truck), false, boardZ)
      boxSurfaceUVs(box(x, deckTop + railHeight - upperBoard.drop, boardZ, thickness, upperBoard.height, end - start, grain, truck), false, -boardZ)
    }
  }
  boxSurfaceUVs(box(0, deckTop + truckTailLip.height * half, truckTailLip.z, width, truckTailLip.height, truckTailLip.thickness, grain, truck), true)
  for (const sign of sides) {
    const x = sign * width * half * half
    const z = truckTailLip.z - (truckTailLip.thickness + trim.strap) * half
    box(x, deckTop + truckTailLip.height * half, z, trim.band, truckTailLip.height, trim.strap, fleetPaint.frame, truck)
    for (const dy of sides) box(x, deckTop + truckTailLip.height * half + dy * trim.band, z - trim.strap, trim.nail, trim.nail, trim.strap, fleetPaint.tank, truck)
  }
}

function buildCab({ box, panel }: VehicleBodywork, treadPlate: Material) {
  const { finish, nose, cab, door, mirror, steps, roofMarker, grille, indicator } = flatbedBody
  panel('Flatbed nose', nose.halfWidth, nose.profile, finish)
  box(flatbedBody.bridge, finish)
  for (const side of sides) panel('Flatbed door shell', cab.halfWidth, cab.profile, finish, side * cab.offset)
  for (const side of sides) {
    box(door.handle, fleetPaint.frame, side)
    box(door.coachline, fleetPaint.roofCream, side)
    const { emblem } = door
    panel('Harbor Depot sun', emblem.halfWidth, emblem.sun, fleetPaint.roofCream, side * emblem.centerX)
    box(emblem.horizon, fleetPaint.roofCream, side)
    box(mirror.mount, fleetPaint.frame, side)
    box(mirror.housing, fleetPaint.frame, side)
    box(mirror.glass, fleetPaint.brightTrim, side)
    box(steps.tread, treadPlate, side)
    box(steps.bracket, fleetPaint.frame, side)
    for (const z of steps.hanger.z) box({ center: [steps.hanger.x, steps.hanger.y, z], size: steps.hanger.size }, fleetPaint.frame, side)
    box(roofMarker, fleetPaint.roofMarker, side)
    box(indicator, fleetPaint.indicator, side)
  }
  box(grille.surround, fleetPaint.frame)
  for (const y of grille.bar.heights) box({ center: [0, y, grille.bar.z], size: grille.bar.size }, fleetPaint.brightTrim)
}

function buildRunningGear({ box }: VehicleBodywork, meshes: MeshFactory, truck: TransformNode, treadPlate: Material) {
  const { frame, rear, rearFender, fuelTank, toolLocker, cabGuard } = flatbedBody
  box(frame, fleetPaint.frame)
  box(rear.crossmember, fleetPaint.frame)
  box(rear.bumper, fleetPaint.bumper)
  for (const side of sides) {
    box(rear.bracket, fleetPaint.frame, side)
    box(rear.lightHousing, fleetPaint.frame, side)
    box(rear.amberLens, fleetPaint.tailAmber, side)
    box(rearFender.mudFlap, fleetPaint.rubber, side)
  }
  const [x, y, z] = fuelTank.center
  const { diameter, length, segments, straps } = fuelTank
  meshes.cylinder(x, y, z, diameter, diameter, length, segments, fleetPaint.tank, truck).rotation.x = quarterTurn
  for (const strapZ of straps.z) {
    meshes.cylinder(x, y, strapZ, straps.diameter, straps.diameter, straps.width, segments, fleetPaint.frame, truck).rotation.x = quarterTurn
  }
  box(toolLocker.body, fleetPaint.bumper)
  box(toolLocker.latch, treadPlate)
  for (const postX of cabGuard.posts.x) box({ center: [postX, cabGuard.posts.center[1], cabGuard.posts.center[2]], size: cabGuard.posts.size }, fleetPaint.frame)
  for (const railY of cabGuard.rails.heights) box({ center: [0, railY, cabGuard.rails.center[2]], size: cabGuard.rails.size }, fleetPaint.frame)
}

// Merging is on by default. Workbench inspection keeps parts separate so the
// z-fighting check can name each one.
export function createFlatbed(meshes: MeshFactory, { merge = true } = {}) {
  const { scene, box, paint } = meshes
  const { radius, halfTrack, axles } = flatbedWheelLayout
  const deckLimit = truckBed.top - flatbedDeck.renderInset - flatbedDeck.seams.height
  const { head, tail } = flatbedLights
  const truck = new TransformNode('Flatbed', scene)
  const beam = createBeam(truck, 'Flatbed headlights', head.beam)
  beam.setEnabled(false)
  const brakeBeam = createBeam(truck, 'Flatbed brake lights', tail.beam)
  brakeBeam.setEnabled(false)
  const lamps: { mesh: Mesh, lit: Material, unlit: Material, braking?: Material }[] = []
  const wheels: { axle: TransformNode, spin: TransformNode, steering: boolean }[] = []
  const body = vehicleBodywork(meshes, truck)
  const treadPlate = meshes.paintSurface('metal', fleetPaint.tread)
  skin(meshes, truck, 'flatbed', flatbedBody.finish)
  sunrise(meshes, truck)
  buildCab(body, treadPlate)
  buildRoadCab(meshes, truck, body, roadCabs.flatbed, flatbedBody.finish)
  buildRunningGear(body, meshes, truck, treadPlate)
  const headPaint = paint(fleetPaint.headlamp)
  const tailPaint = paint(fleetPaint.tailRed)
  for (const side of sides) {
    const front = head.lens, rear = tail.lens
    lamps.push(
      { mesh: box(side * front.x, front.y, front.z, ...front.size, headPaint, truck), unlit: headPaint, lit: paint(front.lit, true) },
      {
        mesh: box(side * rear.x, rear.y, rear.z, ...rear.size, tailPaint, truck),
        unlit: tailPaint,
        lit: paint(rear.lit, true),
        braking: paint(rear.braking, true),
      },
    )
    for (const [index, z] of axles.entries()) {
      const axle = new TransformNode('Wheel steering', scene)
      axle.parent = truck
      axle.position.set(side * halfTrack, radius, z)
      const spin = new TransformNode('Wheel spin', scene)
      spin.parent = axle
      wing(body, side, halfTrack, z, radius, flatbedTireDepth, flatbedBody.finish, deckLimit)
      countryTread(meshes, spin, radius, flatbedTireDepth)
      dressFleetWheel(meshes, spin, side, radius, flatbedTireDepth, false)
      wheels.push({ axle, spin, steering: index === frontAxleIndex })
    }
  }
  buildDeck(meshes, truck)
  // Rigid parts merge by finish. Lamps keep their own meshes because they
  // swap materials when lit.
  if (merge) {
    batchRigidParts(meshes, truck, new Set(lamps.map(({ mesh }) => mesh)))
    for (const { spin } of wheels) batchRigidParts(meshes, spin)
  }
  // Each light enable invalidates the scene's mesh/light membership.
  // Vary intensity through twilight, but only switch at the boundary.
  let wasLit: boolean | undefined, wasBraking: boolean | undefined
  return {
    root: truck,
    wheels,
    setLights(strength: number, braking = false, running = true, eye?: Point) {
      const lit = strength > headlightEnableThreshold
      const reach = eye ? localBeam(truck.position, eye, beam.range) : 1
      const behind = eye ? localBeam(truck.position, eye, brakeBeam.range) : 1
      const shining = lit && running && reach > 0
      const stopping = braking && behind > 0
      beam.intensity = strength * headlightIntensityGain * reach
      brakeBeam.intensity = tail.brakeIntensity * behind
      // Only a nearby projection reserves a slot. The lenses on the
      // vehicle still light up for an observer across the bay.
      if (shining !== beam.isEnabled(false)) beam.setEnabled(shining)
      if (stopping !== brakeBeam.isEnabled(false)) brakeBeam.setEnabled(stopping)
      if (lit === wasLit && braking === wasBraking) return shining || stopping
      wasLit = lit
      wasBraking = braking
      for (const lamp of lamps) lamp.mesh.material = braking && lamp.braking ? lamp.braking : lit ? lamp.lit : lamp.unlit
      return shining || stopping
    },
  }
}

export function poseFlatbed(truck: ReturnType<typeof createFlatbed>, rotation: number, steering: number, suspension?: number[], blend = 1) {
  for (const [index, wheel] of truck.wheels.entries()) {
    wheel.spin.rotation.x = rotation
    wheel.axle.rotation.y = wheel.steering ? steering : 0
    wheel.axle.position.y += ((suspension?.[index] ?? flatbedWheelLayout.radius) - wheel.axle.position.y) * blend
  }
}
