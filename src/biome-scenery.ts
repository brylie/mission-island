import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { meadowPatch, grazePatch } from './assets/hollow-meadow'
import { createPoseBlender, createSpeedMeter } from './animals/animal-behavior'
import { biomeAnimalStates } from './biome-animal-states'
import { createAnimal } from './animals/animal-rig'
import { contactMaterial, patches } from './assets/contact-shade'
import { bankAngles } from './animals/bank-angles'
import { juniperSupport } from './assets/geometry/biome-vegetation'
import { createTree, createRock } from './assets/props'
import { placeSiteFeatures } from './assets/site-props'
import { biomeFrame, type BiomeFrame, type populate } from './biome-model'
import { biomeRockSize, biomeTreeHeight, habitatNavigation } from './biome-navigation'
import type { MeshFactory } from './island-meshes'
import { offset, type Point } from './world'

const pairedVariants = 2
// Animals in a herd move out of step, by this much of a second each.
const herdPhaseStepS = 0.37

const growthSteps = 128
const minChange = 1 / growthSteps

export function createGroundCover(meshes: MeshFactory, grass: boolean, seed = 0, surface: (x: number, z: number) => number = () => 0) {
  const name = grass ? 'Tussock' : 'Clover'
  const patch = meadowPatch(grass, seed, surface)
  const { positions, indices, uvs, normals, colors } = patch.data
  const mesh = meshes.surface(name, positions, indices, '#ffffff', undefined, uvs, normals)
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  let growth = 1
  const buffer = grass ? undefined : new Float32Array(positions)
  if (buffer) mesh.setVerticesData(VertexBuffer.PositionKind, buffer, true)
  const grow = (value: number) => {
    if (!buffer || (Math.abs(value - growth) < minChange && (value !== 1 || growth === 1))) return
    growth = value
    grazePatch(patch, value, buffer)
    mesh.updateVerticesData(VertexBuffer.PositionKind, buffer)
  }
  return { mesh, grow }
}

const cloverStubbleScale = 0.28
const cloverGrowthScale = 0.72

export function createBiomeScenery(meshes: MeshFactory, initial: ReturnType<typeof populate>, center: Point, heightAt: (p: Point) => number) {
  const navigation = habitatNavigation(initial.patches)
  const plants: ((size: number) => void)[] = []
  const patchesNear: Mesh[] = []
  initial.patches.forEach((patch, i) => {
    const p = { ...patch, x: patch.x + center.x, z: patch.z + center.z }
    const ground = heightAt(p)
    if (p.kind === 'trees') createTree(meshes, p.x, p.z, biomeTreeHeight(p.angle), i % pairedVariants + 1, ground)
    if (p.kind === 'stones') createRock(meshes, p.x, p.z, biomeRockSize(p.angle), p.angle, i % pairedVariants === 0, ground)
    if (p.kind === 'logs') placeSiteFeatures(meshes, [{ ...p, site: 'biome', model: 'log', name: 'Fallen trunk', heading: p.angle, followSlope: true, color: '#87725a' }], heightAt)
    if (p.kind === 'grass' || p.kind === 'clover') {
      const pose = { x: p.x, z: p.z, heading: p.angle }
      const { mesh: root, grow } = createGroundCover(meshes, p.kind === 'grass', i, (x, z) => heightAt(offset(pose, x, z)) - ground)
      patchesNear.push(root)
      root.position.set(p.x, ground, p.z)
      root.rotation.y = p.angle
      if (p.kind === 'clover') plants.push(grow)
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
      for (const patch of patchesNear) patch.setEnabled(near)
      for (const body of mammals) {
        body.animal.root.setEnabled(near)
        body.time = undefined
      }
    }
    if (!near) return
    plants.forEach((plant, i) => void plant(cloverStubbleScale + cloverGrowthScale * frame.clover[i]))
    frame.hares.forEach((hare, i) => void place(hares[i], hare, time + i * herdPhaseStepS, blend))
    frame.foxes.forEach((fox, i) => void place(foxes[i], fox, time + i * herdPhaseStepS, blend))
  }
  update(biomeFrame(initial), 0)
  return update
}
