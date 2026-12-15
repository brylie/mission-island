import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { fingerPose, waxedBoot, bootLacing } from './crew-craft'
import { craft } from './geometry/crew-craft'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { MeshFactory } from '../island-meshes'
import { garment, sweptDetail } from './crew-shapes'
import { createSwimArm } from './crew-swim-arm'
import { createSwimsuit } from './crew-swimsuit'
import { cut, rise, crewArmClothing, crewExposedSkin, crewLegClothing, crewShirt } from './geometry/crew-clothing'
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

export function createCrewClothes(meshes: MeshFactory, root: TransformNode, pelvis: TransformNode) {
  const blank = '#f1d6a2'
  const skin: Mesh[] = [], cloth: Mesh[] = [], trim: Mesh[] = [], trousers: Mesh[] = [], shoes: Mesh[] = []
  const shorts: Mesh[] = [], shortCuffs: Mesh[] = []
  const bareFeet: Mesh[] = [], bareLimbs: Mesh[] = [], shirtedSkin: Mesh[] = [], longSkin: Mesh[] = []
  const swimCalves: Mesh[] = [], swimBareFeet: Mesh[] = []
  const hands: TransformNode[] = [], arms: TransformNode[] = [], legs: TransformNode[] = []
  const swimArms: ReturnType<typeof createSwimArm>[] = []
  const form = (parent: TransformNode, name: string, rows: Contour, softness: number = clothSoftness) =>
    garment(meshes, parent, name, blank, rows, softness)
  const { pivot: hipPivot, trouserLeg, trouserHem, deckShorts, shortCuff, boot, bootOutsole, bareFoot, swimCalf, swimBareFoot } = crewLegClothing
  const fingers: ReturnType<typeof fingerPose>[] = []
  const { pivot: armPivot, sleeve, cuff } = crewArmClothing

  for (const side of [-1, 1]) {
    const leg = new TransformNode('Hip', meshes.scene)
    leg.parent = pelvis
    leg.position.set(side * hipPivot.x, hipPivot.y, hipPivot.z)
    legs.push(leg)
    const [waistHeight, ...waistSection] = trouserLeg.waist
    const trouserRows: Contour = [...trouserLeg.contour, [waistHeight + side * trouserLeg.waistRiseOffset, ...waistSection]]
    trousers.push(form(leg, 'Twill trouser leg', mirrorContour(trouserRows, side)))
    trousers.push(form(leg, 'Folded trouser hem', mirrorContour(trouserHem, side)))
    shorts.push(form(leg, 'Deck shorts', mirrorContour(deckShorts, side)))
    shortCuffs.push(form(leg, 'Rolled shorts cuff', mirrorContour(shortCuff, side)))
    const shoe = form(leg, 'Oiled leather boot', mirrorContour(boot, side))
    waxedBoot(shoe)
    shoes.push(shoe, bootLacing(meshes, leg, side))
    shoes.push(form(leg, 'Boot outsole', mirrorContour(bootOutsole.contour, side), bootOutsole.softness))
    bareFeet.push(form(leg, 'Bare foot', mirrorContour(bareFoot, side)))
    swimCalves.push(form(leg, 'Calf above swimming shoes', mirrorContour(swimCalf, side)))
    swimBareFeet.push(form(leg, 'Bare calf and foot', mirrorContour(swimBareFoot, side)))

    const arm = new TransformNode('Shoulder', meshes.scene)
    arm.parent = root
    arm.position.set(side * armPivot.x, armPivot.y, armPivot.z)
    arms.push(arm)
    const elbow = crewArmClothing.elbow
    const hand = new TransformNode('Elbow', meshes.scene)
    hand.parent = arm
    hand.setPivotPoint(new Vector3(side * elbow.x, elbow.y, elbow.z))
    hands.push(hand)
    const jacket = createSwimArm(meshes, root, arm, side, blank, mirrorContour(sleeve.slice(0, 1), side), sleeve.slice(1))
    swimArms.push(jacket)
    cloth.push(jacket.mesh)
    trim.push(form(arm, 'Rolled cuff', mirrorContour(cuff, side)))
    const forearm = mirrorContour(crewArmClothing.forearm, side)
    const forearmMesh = garment(meshes, hand, 'Shirted forearm and palm', blank, forearm, clothSoftness, craft.palm.sides)
    shirtedSkin.push(forearmMesh)
    // Stop just inside the cuff. A second elbow under a knit sleeve
    // would otherwise break through the cloth on a tight bend.
    const wrist = forearm.filter(([y]) => y <= crewArmClothing.underCuff)
    const palm = garment(meshes, hand, 'Wrist and palm', blank, wrist, clothSoftness, craft.palm.sides)
    longSkin.push(palm)
    const swimArm = createSwimArm(meshes, root, arm, side, blank, forearm, undefined, hand)
    swimArms.push(swimArm)
    bareLimbs.push(swimArm.mesh)
    const digits = fingerPose(meshes, hand, side, blank)
    skin.push(digits.mesh)
    fingers.push(digits)
  }

  const { torso: torsoContour, neckband, collar: collarGeometry, linenInset, pocket: pocketGeometry, buttons } = crewShirt
  const fold = form(pelvis, 'Soft fold over both hips', crewLegClothing.fold)
  fold.setEnabled(false)
  const seat = form(pelvis, 'Trouser seat', crewLegClothing.seat)
  const torso = form(root, 'Canvas shirt body', torsoContour)
  tintBack(torso, torsoContour)
  for (const join of [fold, seat]) {
    join.scaling.set(cut.leg, 1, cut.calf)
    join.position.y = rise
  }
  const swimsuit = createSwimsuit(meshes, root, legs, blank)
  // The exposed skin across the collarbone fills the neckline and joins the deltoids.
  const { neck, swimCollarbone } = crewExposedSkin
  bareLimbs.push(form(root, 'Swim shoulder and collarbone line', swimCollarbone.contour, swimCollarbone.softness))
  for (const part of bareLimbs) part.receiveShadows = false
  skin.push(form(root, 'Neck', neck))
  cloth.push(form(root, 'Neckband', neckband))
  // The two broad collar points follow the shoulder slope. Visible faces have their own folded edge.
  for (const side of [-1, 1]) {
    const coords = collarGeometry.corners.flatMap(([x, y, z]) => [side * x, y, z])
    const indices = [...collarGeometry.triangles]
    const collar = meshes.surface('Turned collar', coords, side > 0 ? indices : indices.reverse(), blank, root)
    collar.name = 'Folded canvas collar'
    cloth.push(collar)
    // Show the underside when the camera looks up under a collar point.
    const underside = collarGeometry.corners.flatMap(([x, y, z]) => [side * x, y, z - collarGeometry.undersideInset])
    cloth.push(meshes.surface('Collar underside', underside, indices.slice().reverse(), blank, root))
  }
  const { placket } = crewShirt
  cloth.push(sweptDetail(meshes, root, 'Button seam', blank, placket.path, placket.normal, placket.sides))
  const inset = meshes.surface('Linen undershirt', [...linenInset.positions], [...linenInset.triangles], linenInset.color, root)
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
  return { hands, fingers, fold, seat, shorts, shortCuffs, arms, legs, skin, cloth, trim, torso, inset, trousers, shoes, bareFeet, bareLimbs, swimsuit, swimSeam, shirtedSkin, longSkin, swimArms, swimCalves, swimBareFeet }
}
