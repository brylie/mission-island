import type { createCrewClothes } from './crew-clothes'
import { createSwimArm } from './crew-swim-arm'
import { crewArmClothing } from './geometry/crew-clothing'
import { clothMap } from './weave'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { MeshFactory } from '../island-meshes'
import { isEveryday, type CrewAppearance } from '../crew-appearance'
import { createIslandMaterial } from '../materials'
import { garment, sweptDetail, type SweepPoint } from './crew-shapes'
import { tailor as t } from './geometry/tailor'

type Cut = 'oilskin' | 'fieldcoat' | 'apron' | 'signal'
type Rig = ReturnType<typeof createCrewClothes>
const front = [0, 0, 1] as const
const half = 0.5
const halfTurn = 2
const shineScale = 0.72
const maxStep = 0.15
function cutFor(look: CrewAppearance): Cut | undefined {
  if (look.uniform === 'rescue') return 'signal'
  if (!isEveryday(look.uniform)) return
  switch (look.shirt) {
    case 'oilskin':case 'apron':case 'fieldcoat':case 'signal':return look.shirt
  }
}
function join(m: MeshFactory, parent: TransformNode) {
  const node = new TransformNode('Tailoring', m.scene)
  node.parent = parent
  return node
}
function tailorCuts(m: MeshFactory, root: TransformNode, cut: Cut, base: string, trim: string) {
  const baking = cut === 'apron', lab = cut === 'fieldcoat', rain = cut === 'oilskin'
  const edge = rain ? t.wax : lab ? t.green : baking ? t.brick : t.denim
  const piping = baking ? trim : edge
  const sweep = (name: string, points: readonly SweepPoint[], side: number, color: string) => sweptDetail(m, root, name, color, points.map(([x, y, z, w, d]) => [x * side, y, z, w, d]), front)
  if (baking)garment(m, root, 'Sash', trim, t.belt)
  if (rain) {
    garment(m, root, 'Gathered storm hood', base, t.hood)
    sweep('Hood ridge', t.hoodCord, 1, t.wax)
    garment(m, root, 'Folded standing collar', base, t.collar)
  }
  if (cut === 'signal') {
    garment(m, root, 'Sea watch yoke', trim, t.yoke)
    garment(m, root, 'Reflective belt', t.mark, t.bands)
    m.sphere(...t.badge, t.mark, root)
  }
  if (lab) {
    for (const [x, y, z] of t.pen)m.sphere(x, y, z, ...t.penSize, t.green, root)
  }
  if (!baking) {
    sweep('Bound placket', t.placket, 1, edge)
    for (const [y, z] of t.studs)m.sphere(0, y, z, ...t.stud, rain ? t.brass : t.mark, root)
  }
  for (const side of [-1, 1]) {
    const pocket = garment(m, root, 'Gusset pocket', piping, t.pocket)
    pocket.position.x = side * t.pocketX
    pocket.rotation.y = side * t.pocketTilt
    if (lab)sweep('Notched lapel', t.lapel, side, '#fff6dc')
    if (baking) {
      sweep('Apron braces', t.apron, side, trim)
      sweep('Tied linen', t.knot, side, trim)
    }
  }
}

// Pleats, woven tone and damp highlights stay on the cloth as the hem moves.
function drape(mesh: Mesh, cut: Cut, narrow: boolean) {
  const source = Float32Array.from(mesh.getVerticesData(VertexBuffer.PositionKind)!)
  const out = source.slice()
  const tones: number[] = []
  const apron = cut === 'apron'
  const bib = Color3.FromHexString('#f2cb89')
  const shirt = Color3.FromHexString('#834438')
  for (let i = 0; i < source.length; i += t.step) {
    const x = source[i], y = source[i + 1], z = source[i + halfTurn]
    const theta = Math.atan2(x, z)
    const check = apron && y < t.waist && Math.sin(theta * t.weave) * Math.cos(y * t.weave * t.checks) > 0
    const warp = Math.cos(theta * t.pleats + y * t.weave)
    const shade = (check ? t.gingham : 1) + t.bias * warp + t.weft * Math.sin(theta * t.weave + y * t.pleats)
    const coloured = apron && (y < t.waist || (Math.abs(x) < t.bib && z > 0))
    const tone = coloured ? bib : shirt
    if (apron) tones.push(shade * tone.r, shade * tone.g, shade * tone.b, 1)
    else tones.push(shade, shade, shade, 1)
    const fall = Math.min(1, Math.max(0, (t.hem - y) / t.rise))
    const ease = Math.min(1, Math.max(0, (t.waist - y) / t.rise))
    source[i] += Math.sin(theta) * (warp * t.ripple * (1 + fall) + ease * (narrow ? t.width : t.lift))
    if (z < 0)source[i + halfTurn] -= t.allowance * ease * (narrow ? 1 : half)
    source[i + halfTurn] += Math.cos(theta) * warp * t.ripple * (1 + fall)
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, tones)
  mesh.setVerticesData(VertexBuffer.PositionKind, out, true)
  const end = t.sides * t.step * t.checks
  for (let i = end; i < source.length; i++)out[i] = source[i]
  return (time: number, stride: number, seat: number, wet: number) => {
    const energy = (1 - seat) * (t.flow + stride) * (1 - wet * t.canvas)
    for (let i = 0; i < end; i += t.step) {
      const x = source[i], y = source[i + 1], z = source[i + halfTurn]
      const fall = (t.hem - y) / t.rise
      const wave = Math.sin(x * t.weave + time * t.flutter + z * t.pleats)
      out[i] = x + fall * t.amp * energy * Math.sin(time * t.pulse + z * t.weave)
      out[i + 1] = y + fall * (seat * t.fold + wave * energy * t.lift)
      out[i + halfTurn] = z + fall * (wave * t.amp * energy - stride * t.lift)
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, out)
  }
}
export function createTailor(m: MeshFactory, body: TransformNode, kit: Rig) {
  let roots: TransformNode[] = []
  const sleeves: (() => void)[] = []
  let ripple: ReturnType<typeof drape> | undefined
  let damp = 0, previous: number | undefined
  let waxed = false
  const color = new Color3()
  let shellDye: ReturnType<typeof createIslandMaterial> | undefined
  let matching = false
  let fabric: ReturnType<typeof createIslandMaterial> | undefined
  function dress(a: CrewAppearance, base: string, trim: string) {
    for (const root of roots) {
      for (const mesh of root.getChildMeshes())m.shadows.removeShadowCaster(mesh, false)
      root.dispose()
    }
    roots = []
    sleeves.length = 0
    ripple = undefined
    const cut = cutFor(a)
    const plain = !cut && kit.torso.isEnabled(false)
    if (!plain && !cut) return
    fabric ??= createIslandMaterial(m.scene, 'Weathered canvas', base)
    fabric.specularPower = t.spec
    color.copyFrom(Color3.FromHexString(base))
    fabric.diffuseColor.copyFrom(color)
    waxed = cut === 'oilskin'
    const cloth = kit.torso.material
    for (const part of kit.cloth) if (part.material === cloth)part.material = fabric
    // Give the everyday shirt the same thread scale from shoulder to hem.
    for (const part of kit.cloth) {
      if (part.material === fabric && !part.isVerticesDataPresent(VertexBuffer.UVKind))clothMap(part, 'canvas')
    }
    fabric.diffuseTexture = null
    if (plain) {
      fabric.diffuseTexture = clothMap(kit.torso, 'canvas')
      kit.torso.material = fabric
      return
    }
    if (!cut) return
    const root = join(m, body)
    roots.push(root)
    kit.torso.setEnabled(false)
    kit.inset.setEnabled(false)
    for (const part of kit.cloth) if (part.name === 'Stitched pocket' || part.name === 'Button seam' || part.name.includes('collar'))part.setEnabled(false)
    for (const part of kit.trim) if (part.name !== 'Rolled cuff')part.setEnabled(false)
    const shell = garment(m, root, 'Bias cut outer shell', base, t.shell, t.soft, t.sides)
    shellDye ??= createIslandMaterial(m.scene, 'Cut cloth', base)
    shellDye.diffuseTexture = clothMap(shell, cut)
    shellDye.specularColor = fabric.specularColor
    shellDye.specularPower = t.spec
    matching = cut !== 'apron'
    shell.material = shellDye
    ripple = drape(shell, cut, a.build === 'lean')
    tailorCuts(m, root, cut, base, trim)
    if (cut === 'apron') return
    fullSleeves(base, cut, shellDye)
  }
  function fullSleeves(base: string, cut: Cut, cloth: ReturnType<typeof createIslandMaterial>) {
    // Full coats replace the short sleeve and roll. A rigid extension
    // under the roll would shear when a hand comes up to the face.
    for (const mesh of kit.cloth) if (mesh.name === 'Set-in shirt sleeve')mesh.setEnabled(false)
    for (const mesh of kit.trim) mesh.setEnabled(false)
    for (const mesh of kit.shirtedSkin) mesh.setEnabled(false)
    for (const mesh of kit.longSkin) mesh.setEnabled(true)
    for (const [i, arm] of kit.arms.entries()) {
      const side = i ? 1 : -1
      const rows = t.sleeve.map(([y, x, z, w, d]) => [y, side * x, z, w, d] as const)
      // Hang each sleeve from its shoulder mount, clear of the torso fitting.
      const root = join(m, arm.parent as TransformNode)
      roots.push(root)
      const sleeve = createSwimArm(m, root, arm, side, base, rows, crewArmClothing.sleeve, kit.hands[i])
      sleeve.mesh.material = cloth
      clothMap(sleeve.mesh, cut)
      sleeves.push(sleeve.fitPose)
    }
  }
  function fitSleeves() {
    for (const fit of sleeves) fit()
  }
  function update(time: number, exposure: number, water: boolean) {
    if (!fabric) return
    const elapsed = previous === undefined ? 0 : Math.min(maxStep, Math.max(0, time - previous))
    if (previous === undefined || time < previous)damp = exposure
    previous = time
    damp = water ? 1 : damp + (exposure - damp) * (1 - Math.exp(-elapsed * (exposure > damp ? t.soak : t.evaporate)))
    color.scaleToRef(1 - damp * (waxed ? t.waxed : t.canvas), fabric.diffuseColor)
    if (shellDye && ripple) {
      if (matching)shellDye.diffuseColor.copyFrom(fabric.diffuseColor)
      else shellDye.diffuseColor.setAll(1 - damp * t.canvas)
    }
    const shine = (waxed ? t.sheen : t.ambient) + damp * t.shine * (waxed ? 1 : shineScale)
    fabric.specularColor.set(shine, shine, shine * shineScale)
    const [l, r] = kit.legs
    const stride = Math.min(1, Math.abs(l.rotation.x - r.rotation.x))
    const seat = Math.min(1, Math.max(0, -(l.rotation.x + r.rotation.x) * half / t.seat))
    ripple?.(time, stride, seat, damp)
    return damp
  }
  return { dress, update, fitSleeves }
}
