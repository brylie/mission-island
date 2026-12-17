import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { hairColors, type CrewAppearance } from '../crew-appearance'
import type { MeshFactory } from '../island-meshes'
import { createIslandMaterial } from '../materials'
import { headPixels, opticalWeight } from './face-scale'
import { cheekPigment, cheekStrength } from './crew-blush'
import { eyebrow, eyelid, foldSection, foldWeight, lipSection, surface, type Pose } from './face-contours'
import { brows, eyes, fitting, fold, mouths } from './geometry/face-features'
import { crewFace } from './geometry/crew-face'
import { salon } from './geometry/salon'
import { rgba8 } from './rgba8'

const { segments, palette, eye, iris, brow, lip, clearance } = fitting
const half = 0.5
const xyz = 3, uv = 2, zIndex = 2
const white = Color3.White()
const sclera = Color3.FromHexString(palette.light)
const lash = Color3.FromHexString(palette.lash)
const shadow = Color3.FromHexString(palette.shadow)
const ivory = Color3.FromHexString(palette.ivory)
const crease = Color3.FromHexString(palette.crease)
const eyeRows = 9, browRows = 3, lipRows = 8, foldRows = 3
const strips = [
  ...[eyeRows, browRows, eyeRows, browRows, lipRows].map((rows) => ({ rows, steps: segments })),
  ...fold.strokes.map(() => ({ rows: foldRows, steps: fold.segments })),
]
const vertices = strips.reduce((count, { rows, steps }) => count + (steps + 1) * rows, 0)
const normalSlope = 4
const plain = 0.05

// A single small swatch per iris colour. White margins let us use the same
// material for the other ribbons. UVs follow the gaze, never the lid opening.
function eyePaint({ scene }: MeshFactory, color: string) {
  const name = 'Portrait details ' + color
  const cached = scene.getMaterialByName(name)
  if (cached) return cached
  const { size, extent, glintX, glintY, glint, pupil, rim, light, shade } = iris
  const data = new Uint8Array(size * size * rgba8.stride)
  const ink = Color3.FromHexString(iris.ink), tint = Color3.FromHexString(color)
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = ((i + half) / size - half) * extent
      const y = ((j + half) / size - half) * extent
      const radius = Math.hypot(x, y)
      const glimmer = Math.hypot(x - glintX, y - glintY) < glint
      const margin = x < -1 && y < -1
      const paint = glimmer || margin ? white : radius > 1 ? sclera : radius < pupil || radius > rim ? ink : tint
      const value = paint === tint ? light - shade * y : 1
      const offset = (j * size + i) * rgba8.stride
      data[offset] = Math.min(1, paint.r * value) * rgba8.max
      data[offset + rgba8.green] = Math.min(1, paint.g * value) * rgba8.max
      data[offset + rgba8.blue] = Math.min(1, paint.b * value) * rgba8.max
      data[offset + rgba8.alpha] = rgba8.max
    }
  }
  const material = createIslandMaterial(scene, name, '#ffffff')
  material.diffuseTexture = RawTexture.CreateRGBATexture(data, size, size, scene, true, false)
  return material
}

function ribbons(mesh: Mesh) {
  const indices: number[] = []
  let start = 0
  for (const { rows: count, steps } of strips) {
    for (let column = 0; column < steps; column++) {
      for (let row = 0; row < count - 1; row++) {
        const a = start + column * count + row, b = a + count
        indices.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
    start += (steps + 1) * count
  }
  const positions = new Float32Array(vertices * xyz), normals = new Float32Array(vertices * xyz)
  const colors = new Float32Array(vertices * rgba8.stride), coords = new Float32Array(vertices * uv)
  let depth: ReturnType<typeof surface>
  let cursor = 0
  function point(x: number, y: number, relief: number, paint: Color3, u = plain, v = plain, tilt = 0) {
    const at = cursor * xyz
    positions[at] = x
    positions[at + 1] = y
    positions[at + zIndex] = depth(x, y) + clearance + relief
    normals[at] = normalSlope * x
    normals[at + 1] = tilt
    normals[at + zIndex] = 1
    paint.toArray(colors, cursor * rgba8.stride)
    colors[cursor * rgba8.stride + rgba8.alpha] = 1
    coords[cursor * uv] = u
    coords[cursor * uv + 1] = v
    cursor++
  }
  const buffers = [
    [VertexBuffer.PositionKind, positions],
    [VertexBuffer.NormalKind, normals],
    [VertexBuffer.ColorKind, colors],
    [VertexBuffer.UVKind, coords],
  ] as const
  function flush() {
    if (mesh.getTotalVertices()) {
      for (const [kind, data] of buffers) mesh.updateVerticesData(kind, data)
    }
    else {
      for (const [kind, data] of buffers) mesh.setVerticesData(kind, data, true)
      mesh.setIndices(indices)
      // Culling precedes the visible-only upload. The single global submesh
      // shares these bounds across expressions, camera distances and refits.
      const { min, max } = fitting.bounds
      mesh.buildBoundingInfo(new Vector3(...min), new Vector3(...max), mesh.getWorldMatrix())
    }
    cursor = 0
  }
  function fit(appearance: CrewAppearance) {
    depth = surface(appearance)
  }
  return { point, flush, fit }
}

export function createFaceFeatures(meshes: MeshFactory, head: TransformNode) {
  const mesh = new Mesh('Lids, gaze, brows and lips', meshes.scene)
  mesh.parent = head
  const { point, flush, fit: drape } = ribbons(mesh)
  let nose: typeof crewFace.noses[keyof typeof crewFace.noses] = crewFace.noses.round
  let opening = eyes.round, arch = brows.natural, mouth = mouths.soft
  let edge = lash, skin = lash, hair = lash, upper = lash, lower = lash, seam = lash, lid = lash
  const cavity = Color3.Black(), shade = Color3.Black(), shadowTone = Color3.Black()
  const wash = Color3.Black(), foldSkin = Color3.Black()
  let current: Pose = {
    warmth: 0,
    turn: 0,
    cant: 0,
    left: 1,
    right: 1,
    leftLift: 0,
    rightLift: 0,
    glare: 0,
    scrunch: 0,
    inner: 0,
    draw: 0,
    gazeX: 0,
    gazeY: 0,
    pitch: 0,
    jaw: 0,
    smile: 0,
    pucker: 0,
  }

  let weight = 0
  function drawEye(side: number, pose: Pose) {
    const span = iris.extent * opening.radius * (1 + fitting.optical.iris * weight)
    for (let i = 0; i <= segments; i++) {
      const u = side * (i / segments / half - 1)
      const { x, top, bottom, lower, lash: width, relief, irisX, irisY } = eyelid(opening, u, side, pose, weight)
      const middle = (top + bottom) * half
      const dome = eye.dome * (1 - u * u) * (side < 0 ? pose.left : pose.right)
      const s = Math.min(1, Math.max(0, half + (x - irisX) / (span * iris.aspect)))
      point(x, bottom - lower, 0, lid)
      point(x, bottom, 0, lid)
      point(x, bottom, 0, ivory, s, half + (bottom - irisY) / span)
      point(x, middle, dome, white, s, half + (middle - irisY) / span)
      point(x, top, 0, shadow, s, half + (top - irisY) / span)
      point(x, top, 0, lash)
      point(x, top + width * half, relief, lash)
      point(x, top + width, relief, lid)
      point(x, top + width + width * half, 0, lid)
    }
    for (let i = 0; i <= segments; i++) {
      const u = side * (i / segments / half - 1)
      const { x, y, thickness } = eyebrow(arch, u, side, pose, weight)
      point(x, y - thickness, 0, hair, plain, plain, -half)
      point(x, y, brow.relief * (1 - u * u), hair)
      point(x, y + thickness, 0, edge, plain, plain, half)
    }
  }

  function drawFolds(pose: Pose) {
    const fade = 1 - fitting.optical.fold * weight
    for (const stroke of fold.strokes) {
      const strength = foldWeight(stroke, pose) * fade
      const pigment = stroke.area === 'nose' ? strength * fold.nose.contrast : strength
      for (let i = 0; i <= fold.segments; i++) {
        const u = i / fold.segments / half - 1
        const { x, y, dx, dy } = foldSection(stroke, u, strength, opening, nose)
        Color3.LerpToRef(skin, shade, pigment * (1 - u * u), shadowTone)
        foldSkin.copyFrom(skin)
        if (pose.warmth && strength) {
          const amount = pose.warmth * cheekStrength(x, y)
          wash.scaleToRef(amount, foldSkin)
          foldSkin.addInPlace(white)
          shadowTone.multiplyInPlace(foldSkin)
          foldSkin.multiplyInPlace(skin)
        }
        point(x - dx, y - dy, fold.depth * strength, foldSkin)
        point(x, y, 0, shadowTone)
        point(x + dx, y + dy, 0, foldSkin)
      }
    }
  }

  function draw(pose: Pose) {
    Color3.LerpToRef(seam, crease, pose.jaw, cavity)
    drawEye(-1, pose)
    drawEye(1, pose)
    for (let i = 0; i <= segments; i++) {
      const u = i / segments / half - 1
      const { x, top, bottom, upper: peak, lower: base } = lipSection(mouth, u, pose, weight)
      const relief = lip.relief * (1 - u * u)
      point(x, base, 0, skin, plain, plain, -half)
      point(x, (base + bottom) * half, relief, lower, plain, plain, half)
      point(x, bottom, relief * half, upper)
      point(x, bottom, relief * half, cavity)
      point(x, top, relief * half, seam)
      point(x, top, relief * half, upper, plain, plain, -half)
      point(x, (peak + top) * half, relief, upper)
      point(x, peak, 0, skin)
    }
    drawFolds(pose)
    flush()
  }

  function fit(appearance: CrewAppearance, skinHex: string) {
    drape(appearance)
    nose = crewFace.noses[appearance.nose ?? 'round']
    opening = eyes[appearance.eyes ?? 'round']
    arch = brows[appearance.brows ?? 'natural']
    mouth = mouths[appearance.mouth ?? 'soft']
    hair = Color3.FromHexString(hairColors[appearance.hairColor ?? 'chestnut']).scale(brow.shade)
    Color3.FromArrayToRef(cheekPigment(skinHex), 0, wash)
    skin = Color3.FromHexString(skinHex)
    skin.multiplyToRef(new Color3(...fold.shade), shade)
    edge = Color3.Lerp(hair, skin, brow.feather)
    upper = skin.multiply(new Color3(...lip.upper))
    lower = skin.multiply(new Color3(...lip.lower))
    seam = skin.multiply(new Color3(...lip.line))
    lid = skin.scale(brow.shade)
    mesh.material = eyePaint(meshes, salon.iris[appearance.iris ?? 'brown'])
    draw(current)
  }
  // Hidden residents still track time, but only a visible draw needs to deform the ribbons.
  let pending = false
  function animate(pose: Pose) {
    current = pose
    pending = true
  }
  mesh.onBeforeRenderObservable.add(() => {
    const next = opticalWeight(headPixels(head))
    if (!pending && next === weight) return
    weight = next
    draw(current)
    pending = false
  })
  return { fit, animate }
}
