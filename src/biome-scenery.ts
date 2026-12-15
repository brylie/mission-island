import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { createPoseBlender, createSpeedMeter } from './animals/animal-behavior'
import { biomeAnimalStates } from './biome-animal-states'
import { createAnimal } from './animals/animal-rig'
import { contactMaterial, patches } from './assets/contact-shade'
import { bankAngles } from './animals/bank-angles'
import { biomeGroundCover, juniperSupport } from './assets/geometry/biome-vegetation'
import { createTree, createRock } from './assets/props'
import { placeSiteFeatures } from './assets/site-props'
import { biomeFrame, type BiomeFrame, type populate } from './biome-model'
import { biomeRockSize, biomeTreeHeight, habitatNavigation } from './biome-navigation'
import type { MeshFactory } from './island-meshes'
import type { Point } from './world'

const pairedVariants = 2
// Animals in a herd move out of step, by this much of a second each.
const herdPhaseStepS = 0.37

const coordinatesPerVertex = 3
const leafTipVertex = 2
const leafTrailingVertex = 3
const fullTurn = Math.PI + Math.PI

export function createGroundCover(meshes: MeshFactory, grass: boolean, seed = 0) {
  const root = new TransformNode(grass ? 'Tussock' : 'Clover', meshes.scene)
  const { distribution, leaf, flowers, grass: tussock, clover } = biomeGroundCover
  const cover = grass ? tussock : clover
  // One mesh per patch keeps individual plants cheap even at full density.
  const vertices: number[] = [], faces: number[] = []
  for (let i = 0; i < cover.shoots; i++) {
    const angle = i * distribution.angleStepRad + Math.sin(seed + i) * (seed ? distribution.seedWobbleRad : 0)
    const spread = distribution.minimumRadiusM + distribution.radiusSpanM * ((i * distribution.radiusBandStride) % distribution.radiusBands) / distribution.radiusBands
    const x = Math.cos(angle) * spread, z = Math.sin(angle) * spread
    const tip = cover.tipHeightM + (i % cover.heightBands) * cover.heightStepM
    for (let j = 0; j < cover.leavesPerShoot; j++) {
      const a = angle + j * fullTurn / clover.leavesPerShoot, dx = Math.cos(a), dz = Math.sin(a)
      const base = vertices.length / coordinatesPerVertex, width = cover.halfWidthM
      const shoulderX = x + dx * leaf.shoulderReachM
      const shoulderZ = z + dz * leaf.shoulderReachM
      const shoulderY = tip * leaf.shoulderHeightRatio
      vertices.push(
        x,
        cover.baseY,
        z,
        shoulderX - dz * width,
        shoulderY,
        shoulderZ + dx * width,
        x + dx * leaf.tipReachM,
        tip,
        z + dz * leaf.tipReachM,
        shoulderX + dz * width,
        shoulderY,
        shoulderZ - dx * width,
      )
      faces.push(base, base + 1, base + leafTipVertex, base, base + leafTipVertex, base + leafTrailingVertex)
    }
  }
  const leaves = meshes.surface(root.name, vertices, faces, cover.color, root)
  if (leaves.material) leaves.material.backFaceCulling = false
  if (!grass) {
    for (const offset of flowers.x) meshes.sphere(offset, flowers.y, offset * flowers.zRatio, ...flowers.size, flowers.color, root, false, flowers.segments)
  }
  return root
}

const cloverStubbleScale = 0.28
const cloverGrowthScale = 0.72

export function createBiomeScenery(meshes: MeshFactory, initial: ReturnType<typeof populate>, center: Point, heightAt: (p: Point) => number) {
  const navigation = habitatNavigation(initial.patches)
  const plants: TransformNode[] = []
  initial.patches.forEach((patch, i) => {
    const p = { ...patch, x: patch.x + center.x, z: patch.z + center.z }
    const ground = heightAt(p)
    if (p.kind === 'trees') createTree(meshes, p.x, p.z, biomeTreeHeight(p.angle), i % pairedVariants + 1, ground)
    if (p.kind === 'stones') createRock(meshes, p.x, p.z, biomeRockSize(p.angle), p.angle, i % pairedVariants === 0, ground)
    if (p.kind === 'logs') placeSiteFeatures(meshes, [{ ...p, site: 'biome', model: 'log', name: 'Fallen trunk', heading: p.angle, followSlope: true, color: '#87725a' }], heightAt)
    if (p.kind === 'grass' || p.kind === 'clover') {
      const root = createGroundCover(meshes, p.kind === 'grass')
      root.position.set(p.x, ground, p.z)
      root.rotation.y = p.angle
      if (p.kind === 'clover') plants.push(root)
    }
  })
  // The simulation decides where each animal is and what it is doing; the animal kit poses the body.
  const shade = contactMaterial(meshes)
  function createBody(id: 'mountain-hare' | 'red-fox') {
    const animal = createAnimal(meshes, id)
    const { shadow } = juniperSupport
    const brush = id === 'mountain-hare' ? shadow.hare : shadow.fox
    const batch = patches()
    batch.add(0, shadow.rise, 0, 0, brush.depth, brush)
    const contact = batch.draw(meshes, shade, 'Hollow contact')
    contact.parent = animal.root
    return { animal, contact, poseFor: createPoseBlender(id), speed: createSpeedMeter(), time: undefined as number | undefined }
  }
  const hares = initial.hares.map(() => createBody('mountain-hare'))
  const foxes = initial.foxes.map(() => createBody('red-fox'))
  function place(body: ReturnType<typeof createBody>, animal: BiomeFrame['hares'][number], time: number, blend: number) {
    const { animal: rig, poseFor } = body
    const { position, rotation } = rig.root
    if (body.time === undefined) {
      position.set(center.x + animal.x, 0, center.z + animal.z)
      rotation.y = animal.heading
    }
    const from = { x: position.x, z: position.z }
    position.x += (center.x + animal.x - position.x) * blend
    position.z += (center.z + animal.z - position.z) * blend
    // The first placement is a jump from the origin to the animal's spot, not travel, so it is not measured.
    const speed = body.time === undefined ? undefined : body.speed(Math.hypot(position.x - from.x, position.z - from.z), time - body.time)
    body.time = time
    rig.pose(poseFor(biomeAnimalStates[animal.behavior], time, speed))
    const lift = navigation.lift({ x: position.x - center.x, z: position.z - center.z })
    position.y = heightAt(position) + lift
    body.contact.position.y = -lift
    const turn = animal.heading - rotation.y
    rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend
    const { pitch, roll } = bankAngles(position, rotation.y, heightAt)
    rotation.x = pitch
    rotation.z = roll
  }
  const mammals = [...hares, ...foxes]
  let visible = true
  function update(frame: BiomeFrame, time: number, blend = 1, camera?: Point) {
    const near = !camera || Math.hypot(center.x - camera.x, center.z - camera.z) < juniperSupport.visibility
    if (visible !== near) {
      visible = near
      for (const body of mammals) {
        body.animal.root.setEnabled(near)
        body.time = undefined
      }
    }
    if (!near) return
    plants.forEach((plant, i) => void plant.scaling.setAll(cloverStubbleScale + cloverGrowthScale * frame.clover[i]))
    frame.hares.forEach((hare, i) => void place(hares[i], hare, time + i * herdPhaseStepS, blend))
    frame.foxes.forEach((fox, i) => void place(foxes[i], fox, time + i * herdPhaseStepS, blend))
  }
  update(biomeFrame(initial), 0)
  return update
}
