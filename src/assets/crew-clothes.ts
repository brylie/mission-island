import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { fingerPose, waxedBoot, bootLacing } from './crew-craft'
import { craft } from './geometry/crew-craft'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { MeshFactory } from '../island-meshes'
import { closedRings, garment, sweptDetail } from './crew-shapes'
import { swimShoulder } from './geometry/crew-swim-arm'
import { wristNormals } from './crew-wrist'
import { fitCuff, fitMount, mountArm } from './crew-shoulder'
import { createSwimArm } from './crew-swim-arm'
import { createSwimsuit } from './crew-swimsuit'
import { crewHips, thighJoin } from './geometry/crew-hips'
import { bareLeg } from './crew-foot'
import { createTrousers, thighRim } from './crew-hips'
import { crewArmClothing, crewExposedSkin, crewLegClothing, crewShirt } from './geometry/crew-clothing'
import { crewSwimsuit } from './geometry/crew-swimwear'

type Contour = Parameters<typeof garment>[4]
const clothSoftness = 0.88

function mirrorContour(rows: Contour, side: number): Contour {
  return rows.map(([y, x, z, halfWidth, halfDepth]) => [y, side * x, z, halfWidth, halfDepth])
}

// Tint the back of the same rings as the shirt. A separate narrow tube here
// was casting a broken dark line in the middle of the canvas as players bent.
function tintBack(mesh: Mesh, rings: Contour) {
  const { seam, high, crease, shoulder, breadth } = crewShirt.yoke
  const colours: number[] = []
  const sides = mesh.getTotalVertices() / rings.length
  for (const [y, , , , d] of rings) {
    const pigment = y === seam ? crease : y >= high ? shoulder : 1
    for (let k = 0; k < sides; k++) {
      const along = -Math.sin(k * (Math.PI + Math.PI) / sides) * d
      const amount = Math.min(1, Math.max(0, along / breadth))
      const mix = 1 - amount * (1 - pigment)
      colours.push(mix, mix, mix, 1)
    }
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colours)
}

// The inner edge follows the linen, while the outer edge wraps around
// the shoulder. A closed section also shows the hem from below.
function turnedCollar(meshes: MeshFactory, root: TransformNode, side: number, color: string) {
  const { rows, sides } = crewShirt.collar
  const diameter = 2
  const vertices: number[] = []
  for (const [y, x, z, outerX, outerZ, depth] of rows) {
    for (let i = 0; i < sides; i++) {
      const angle = side * diameter * Math.PI * i / sides
      const t = (1 + Math.cos(angle)) / diameter
      vertices.push(side * (x + (outerX - x) * t), y, z + (outerZ - z) * t + depth * Math.sin(angle))
    }
  }
  return closedRings(meshes, root, 'Folded canvas collar', color, vertices, sides, true)
}

export function createCrewClothes(meshes: MeshFactory, root: TransformNode, pelvis: TransformNode) {
  const blank = '#f1d6a2'
  const skin: Mesh[] = [], cloth: Mesh[] = [], trim: Mesh[] = [], trousers: Mesh[] = [], shoes: Mesh[] = []
  const shorts: Mesh[] = [], shortCuffs: Mesh[] = []
  const bareFeet: Mesh[] = [], bareLimbs: Mesh[] = [], shirtedSkin: Mesh[] = [], longSkin: Mesh[] = []
  const ankles: Mesh[] = [], swimCalves: Mesh[] = [], swimBareFeet: Mesh[] = []
  const hands: TransformNode[] = [], arms: TransformNode[] = [], legs: TransformNode[] = []
  const swimArms: ReturnType<typeof createSwimArm>[] = []
  const form = (parent: TransformNode, name: string, rows: Contour, softness: number = clothSoftness) =>
    garment(meshes, parent, name, blank, rows, softness)
  const { pivot: hipPivot, trouserLeg, trouserHem, deckShorts, shortCuff, boot, bootOutsole, shodAnkle, swimCalf } = crewLegClothing
  const fingers: ReturnType<typeof fingerPose>[] = [], rolls: Mesh[] = []
  const { sleeve, cuff } = crewArmClothing

  for (const side of [-1, 1]) {
    const leg = new TransformNode('Hip', meshes.scene)
    leg.parent = pelvis
    leg.position.set(side * hipPivot.x, hipPivot.y, hipPivot.z)
    legs.push(leg)
    const legwear = (name: string, rows: Contour) =>
      thighRim(garment(meshes, leg, name, blank, mirrorContour([...rows, thighJoin], side), crewHips.softness, crewHips.sides))
    trousers.push(legwear('Twill trouser leg', trouserLeg))
    trousers.push(form(leg, 'Folded trouser hem', mirrorContour(trouserHem, side)))
    shorts.push(legwear('Deck shorts', deckShorts))
    shortCuffs.push(form(leg, 'Rolled shorts cuff', mirrorContour(shortCuff, side)))
    const shoe = form(leg, 'Oiled leather boot', mirrorContour(boot, side))
    waxedBoot(shoe)
    shoes.push(shoe, bootLacing(meshes, leg, side))
    shoes.push(form(leg, 'Boot outsole', mirrorContour(bootOutsole.contour, side), bootOutsole.softness))
    bareFeet.push(bareLeg(meshes, leg, side, false, blank))
    ankles.push(form(leg, 'Ankle above low shoe', mirrorContour(shodAnkle, side)))
    swimCalves.push(form(leg, 'Calf above shoe', mirrorContour(swimCalf, side)))
    swimBareFeet.push(bareLeg(meshes, leg, side, true, blank))

    const { mount, arm, hand } = mountArm(root, side)
    arms.push(arm)
    hands.push(hand)
    const jacket = createSwimArm(meshes, mount, arm, side, blank, mirrorContour(sleeve.slice(0, 1), side), sleeve.slice(1))
    swimArms.push(jacket)
    cloth.push(jacket.mesh)
    const roll = form(arm, 'Rolled cuff', mirrorContour(cuff, side))
    trim.push(roll)
    rolls.push(roll)
    const forearm = mirrorContour(crewArmClothing.forearm, side)
    const exposed = createSwimArm(meshes, mount, arm, side, blank, forearm, 'rolled', hand)
    swimArms.push(exposed)
    shirtedSkin.push(exposed.mesh)
    // Stop just inside the cuff. A second elbow under a knit sleeve
    // would otherwise break through the cloth on a tight bend.
    const wrist = forearm.filter(([y]) => y <= crewArmClothing.underCuff)
    const palm = garment(meshes, hand, 'Wrist', blank, wrist, swimShoulder.softness, craft.palm.sides, true)
    const normals = Array.from(palm.getVerticesData(VertexBuffer.NormalKind)!)
    wristNormals(side)(palm.getVerticesData(VertexBuffer.PositionKind)!, normals)
    palm.setVerticesData(VertexBuffer.NormalKind, normals)
    longSkin.push(palm)
    const swimArm = createSwimArm(meshes, mount, arm, side, blank, forearm, undefined, hand)
    swimArms.push(swimArm)
    bareLimbs.push(swimArm.mesh)
    const digits = fingerPose(meshes, hand, side, blank)
    skin.push(digits.mesh)
    fingers.push(digits)
  }

  const { torso: torsoContour, neckband, linenInset, pocket: pocketGeometry, buttons } = crewShirt
  const hips = createTrousers(meshes, root, legs, blank)
  const torso = form(root, 'Canvas shirt body', torsoContour)
  tintBack(torso, torsoContour)
  const swimsuit = createSwimsuit(meshes, root, legs, blank)
  // The swimsuit exposes the full collarbone. Each variant is continuous
  // from the garment opening through the throat, with no overlapping patch.
  const { neck, collar, swimCollarbone, softness, sides } = crewExposedSkin
  const throat = garment(meshes, root, 'Neck', blank, [...collar, ...neck], softness, sides)
  const shoulders = garment(meshes, root, 'Neck and collarbone', blank, [...swimCollarbone, ...neck], softness, sides)
  skin.push(throat)
  bareLimbs.push(shoulders)
  for (const part of [...bareLimbs, ...shirtedSkin, ...longSkin, ...skin]) part.receiveShadows = false
  cloth.push(form(root, 'Neckband', neckband))
  for (const side of [-1, 1]) cloth.push(turnedCollar(meshes, root, side, blank))
  const { placket } = crewShirt
  cloth.push(sweptDetail(meshes, root, 'Button seam', blank, placket.path, placket.normal, placket.sides))
  const inset = garment(meshes, root, 'Linen undershirt', linenInset.color, linenInset.rows)
  const pocket = form(root, 'Stitched pocket', pocketGeometry.contour)
  pocket.position.z = pocketGeometry.z
  pocket.rotation.y = pocketGeometry.heading
  cloth.push(pocket)
  for (const [y, z] of buttons.placements) {
    trim.push(meshes.sphere(buttons.x, y, z, buttons.diameter, buttons.diameter, buttons.depth, blank, root, false, buttons.segments))
  }
  const { chestSeam } = crewSwimsuit
  const swimSeam = sweptDetail(meshes, root, 'Swimsuit chest seam', blank, chestSeam.path, chestSeam.normal)
  meshes.shadows.removeShadowCaster(swimSeam, false)
  // The arms keep their own proportions, so refit them whenever the torso changes size.
  function fitBuild() {
    for (const [i, arm] of arms.entries()) {
      fitMount(arm)
      fitCuff(rolls[i], arm, i ? 1 : -1)
    }
  }
  return { fitBuild, throat, shoulders, hands, fingers, hips, shorts, shortCuffs, arms, legs, skin, cloth, trim, torso, inset, trousers, shoes, ankles, bareFeet, bareLimbs, swimsuit, swimSeam, shirtedSkin, longSkin, swimArms, swimCalves, swimBareFeet }
}
