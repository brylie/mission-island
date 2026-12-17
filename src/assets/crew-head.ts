import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { defaultAppearance, type CrewAppearance } from '../crew-appearance'
import { blendJaw } from './crew-neck'
import { cheekWash } from './crew-blush'
import { faceMarks } from './face-details'
import { createFaceFeatures } from './face-features'
import { sculptFace, softenNose } from './face-surface'
import type { MeshFactory } from '../island-meshes'
import { closedRings, garment, sweptDetail } from './crew-shapes'
import { createCrewEar } from './crew-ear'
import { createCrewHair } from './crew-hair'
import { crewCanvasCap, crewFace, crewHeadFit } from './geometry/crew-face'

const positionComponents = 3

export function createCrewHead(meshes: MeshFactory, root: TransformNode, skin: Mesh[]) {
  // Headwear, face and hair share this fitting space; the existing neck and grip pivots stay in world metres.
  const head = new TransformNode('Head fitting', meshes.scene)
  head.parent = root
  head.position.set(...crewHeadFit.position)
  head.scaling.set(...crewHeadFit.scale)
  const { base, skull: { sides } } = crewFace
  const initial = sculptFace(defaultAppearance)
  const face = closedRings(meshes, head, 'Jaw, cheeks and brow', base, initial.positions, sides, true)
  let cheeks: ReturnType<typeof cheekWash>
  let freckles: ReturnType<typeof cheekWash> | undefined
  let tone: string = base
  function blush(amount: number) {
    const pixels = cheeks.paint(amount, tone)
    if (pixels) face.updateVerticesData(VertexBuffer.ColorKind, pixels)
    const marks = freckles?.paint(amount, tone)
    if (marks) details?.updateVerticesData(VertexBuffer.ColorKind, marks)
  }
  function tint(positions: number[], colors: number[], appearance: CrewAppearance) {
    const normals = softenNose(face.getVerticesData(VertexBuffer.NormalKind)!, positions, appearance)
    blendJaw(positions, normals, colors)
    face.setVerticesData(VertexBuffer.NormalKind, normals)
    cheeks = cheekWash(positions, colors)
    face.setVerticesData(VertexBuffer.ColorKind, cheeks.pixels, true)
  }
  tint(initial.positions, initial.colors, defaultAppearance)
  const nose = new TransformNode('Nose waterline', meshes.scene)
  nose.parent = head
  nose.position.set(...initial.anchor)
  const ears = [-1, 1].map((side) => createCrewEar(meshes, head, side, base))
  skin.push(face, ...ears.map((ear) => ear.mesh))
  const features = createFaceFeatures(meshes, head)
  let details: Mesh | undefined
  let previous = defaultAppearance
  function fit(appearance: CrewAppearance, skinHex: string) {
    tone = skinHex
    const reshape = previous.face !== appearance.face || previous.nose !== appearance.nose
    if (reshape) {
      const { positions, colors, anchor } = sculptFace(appearance)
      face.setVerticesData(VertexBuffer.PositionKind, positions)
      face.createNormals(false)
      tint(positions, colors, appearance)
      nose.position.set(...anchor)
    }
    if (reshape || previous.details !== appearance.details) {
      details?.dispose()
      details = undefined
      freckles = undefined
      const marks = faceMarks(appearance)
      if (marks) {
        details = meshes.surface('Face details', marks.positions, marks.indices, base, head)
        freckles = cheekWash(marks.positions, marks.colors)
        details.setVerticesData(VertexBuffer.ColorKind, freckles.pixels, true)
        details.receiveShadows = false
      }
    }
    if (details) details.material = face.material
    if (previous.ears !== appearance.ears) for (const ear of ears) ear.fit(appearance.ears)
    features.fit(appearance, skinHex)
    previous = appearance
  }
  const hair = createCrewHair(meshes, head)

  const { crown, brim: brimShape, strap: strapShape, keeper: keeperShape } = crewCanvasCap
  const cap = garment(meshes, head, 'Seamed canvas cap', crown.color, crown.contour, crown.softness, crown.sides)
  const capTones: number[] = []
  const crownPositions = cap.getVerticesData(VertexBuffer.PositionKind)!
  const { seams, band } = crown
  for (let i = 0; i < crownPositions.length; i += positionComponents) {
    const yIndex = i + 1
    const x = crownPositions[i], y = crownPositions[yIndex], z = crownPositions[yIndex + 1]
    const meridian = Math.atan2(z + seams.meridianOffsetZ, x + seams.meridianOffsetX)
    const seam = Math.abs(Math.cos(seams.pairs * meridian)) ** seams.sharpness
    const tone = y <= band.top ? band.tone : 1 - seams.darkening * seam
    capTones.push(tone, tone, tone, 1)
  }
  cap.setVerticesData(VertexBuffer.ColorKind, capTones)
  // A shallow curve shades the eyes; the bound edge is visible in profile.
  const brim = meshes.sphere(...brimShape.center, ...brimShape.size, brimShape.color, head, true, brimShape.segments)
  brim.rotation.x = brimShape.tilt
  const strap = sweptDetail(meshes, cap, 'Rear cap strap', strapShape.color, strapShape.path, strapShape.normal)
  meshes.shadows.removeShadowCaster(strap, false)
  const keeper = garment(meshes, cap, 'Brass strap keeper', keeperShape.color, keeperShape.contour, keeperShape.softness, keeperShape.sides)
  meshes.shadows.removeShadowCaster(keeper, false)
  // At face scale the island shadow map aliases lashes and the smile onto the cheeks.
  // Keep direct shape lighting and cast the head's silhouette onto the scene.
  for (const part of head.getChildMeshes()) part.receiveShadows = false
  return { pivot: head, nose, features, fit, blush, hair, cap, brim }
}
