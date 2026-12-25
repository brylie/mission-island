import { soles } from './crew-stride'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { patternHip, rise } from './geometry/crew-clothing'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { shopBottoms, shopTops, type StockId } from '../wardrobe-stock'
import { createShopAttachments } from './shop-garments'
import { rigCrewNeck } from './crew-neck'
import { rigCrewKnee } from './crew-knee'
import { borrowMask, type SwimMode } from './crew-dive'
import { dressBareLegs, shoeCut } from './crew-foot'
import { createCrewClothes } from './crew-clothes'
import { createCrewHead } from './crew-head'
import { ballSocketName } from './crew-play'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { appearancePartKeys, defaultAppearance, everydayColors, everydayPortrait, fittedHat, fittedLegwear, hairColors, isEveryday, shirtColor, skinTones, uniformPalette, uniforms, wearsSwimsuit, wornStock } from '../crew-appearance'
import type { CrewAppearance } from '../crew-appearance'
import { portraitPaint } from './portrait-paint'
import { createTailor } from './tailor'
import { personalWrap } from './wind-wrap'
import { fittingsFor } from './salon'
import { sunGlare, sunProtection } from './crew-daylight'
import { expression } from './crew-expression'

export { createFarmTools, createSkiffGear, paddleBladeOffset, skiffCrewSeats, wateringRoseOffset } from './crew-equipment'
export { poseCrew, poseSkiffCrew, poseSwimming, swimmingHeight } from './crew-poses'

export const playerColors = [uniforms.amber.color, uniforms.blue.color]

const forward = Vector3.Forward()
const outsoleShade = 0.67
const hemLight = 1.16
const collarShade = 0.795

// A dye is a fabric color, or a dye swatch's color and trim.
type CrewDye = string | { color: string, trim: string }

// A plain color dyes the cloth; a swatch also brings its trim for the rolled cuffs, buttons and cap brim.
function readDye(fabric?: CrewDye) {
  const color = typeof fabric === 'string' ? fabric : fabric?.color
  const trim = typeof fabric === 'string' ? undefined : fabric?.trim
  return { color, trim, key: color && `${color}/${trim ?? ''}` }
}

// The crew member's root node name, which a playtest mark uses to skip the player's own body.
export const crewNodeName = (id: number) => `Crew ${id + 1}`

export function createCrew(meshes: MeshFactory, id: number) {
  const { root, socket, pelvis, body } = crewCore(meshes, id)
  const kit = createCrewClothes(meshes, body, pelvis)
  const tailor = createTailor(meshes, body, kit)
  const knees = kit.legs.map(rigCrewKnee)
  const head = createCrewHead(meshes, body, kit.skin)
  rigCrewNeck(head.pivot, [kit.throat, kit.shoulders])
  const wrap = personalWrap(meshes, body)
  const salonFit = fittingsFor(meshes, head, body)
  const shop = createShopAttachments(meshes, { root: body, head: head.pivot, arms: kit.arms, hands: kit.hands, sleeves: [], legs: kit.legs, knees: knees.map((knee) => knee.skeleton) })
  const { paint } = meshes
  let footing = soles.boot, masked = false, inWater = false, worn: CrewAppearance | undefined
  let showCap = true, transmission = 1
  let lastBase = id, lastDye: string | undefined, portrait = defaultAppearance

  const facing = new Vector3()
  function fitHat() {
    const visible = showCap && portrait.hat !== 'none' && !masked
    const clipped = visible && portrait.hat !== 'reed-crown'
    salonFit.headwear(masked, portrait.hair, clipped)
    transmission = sunProtection(portrait, visible)
    const stockHat = shop.setHatVisible(visible)
    head.cap.setEnabled(visible && !stockHat)
    head.brim.setEnabled(visible && !stockHat)
    head.hair.fit(hairColors[portrait.hairColor ?? 'chestnut'], portrait.hair ?? 'short', clipped)
  }
  function setCap(visible: boolean) {
    if (showCap === visible) return
    showCap = visible
    fitHat()
  }
  function dressFeet(shoeColor: string, skin: ReturnType<typeof paint>, calvesVisible: boolean, bare: boolean, customShoe?: StockId<'shoes'>) {
    const sole = paint(Color3.FromHexString(shoeColor).scale(outsoleShade).toHexString())
    for (const mesh of kit.shoes) {
      if (mesh.name !== 'Waxed laces') mesh.material = mesh.name === 'Boot outsole' ? sole : paint(shoeColor)
      mesh.setEnabled(!bare && !customShoe && !inWater)
    }
    dressBareLegs(kit, skin, calvesVisible, customShoe ? shoeCut(customShoe) : bare ? 'bare' : 'boot', inWater)
  }
  function dressBottoms(appearance: CrewAppearance, skin: ReturnType<typeof paint>, swim: boolean) {
    const { trouserColor, shoeColor, cuff, bottom, footwear, bare } = fittedLegwear(appearance)
    const short = Boolean(cuff)
    for (const mesh of kit.trousers) {
      mesh.material = mesh.name === 'Folded trouser hem' ? paint(Color3.FromHexString(trouserColor).scale(hemLight).toHexString()) : paint(trouserColor)
      mesh.setEnabled(!swim && !short && !bottom)
    }
    kit.hips.dye(trouserColor, Boolean(bottom))
    kit.hips.mesh.setEnabled(!swim)
    for (const mesh of kit.shorts) {
      mesh.material = paint(trouserColor)
      mesh.setEnabled(short)
    }
    for (const mesh of kit.shortCuffs) {
      if (cuff) mesh.material = paint(cuff)
      mesh.setEnabled(short)
    }
    footing = footwear ? footwear === 'crab-clogs' ? soles.clog : soles.shop : bare ? soles.bare : soles.boot
    dressFeet(shoeColor, skin, swim || short || Boolean(bottom && shopBottoms[bottom].short), bare, footwear)
  }
  function dress(appearance: CrewAppearance, base: number, dye?: string, dyeTrim?: string) {
    const swim = wearsSwimsuit(appearance)
    const shirt = shirtColor(appearance, base)
    const cloth = paint(dye ?? shirt.color), trim = paint(dyeTrim ?? shirt.trim)
    const tone = skinTones[appearance.skin === 'default' ? (base === 0 ? 'light' : 'medium') : appearance.skin].color
    const skin = portraitPaint(meshes, tone)
    for (const mesh of kit.skin) mesh.material = skin
    head.fit(portrait, tone)
    const top = wornStock('shirt', appearance)
    const shirted = !swim && !top, sleeveless = swim || Boolean(top && shopTops[top].sleeveless)
    kit.throat.setEnabled(!sleeveless)
    const canvas = Color3.FromHexString(dye ?? shirt.color)
    kit.torso.setEnabled(shirted)
    kit.torso.material = cloth
    kit.inset.setEnabled(shirted)
    kit.swimSeam.material = trim
    kit.swimSeam.setEnabled(swim)
    for (const mesh of kit.cloth) {
      mesh.material = mesh.name === 'Folded canvas collar' || mesh.name === 'Button seam' ? paint(canvas.scale(collarShade).toHexString()) : cloth
      mesh.setEnabled(shirted)
    }
    for (const mesh of kit.shirtedSkin) {
      mesh.material = skin
      mesh.setEnabled(shirted)
    }
    for (const mesh of kit.longSkin) {
      mesh.material = skin
      mesh.setEnabled(!sleeveless && !shirted)
    }
    for (const mesh of kit.trim) {
      mesh.material = trim
      mesh.setEnabled(shirted)
    }
    tailor.dress(appearance, dye ?? shirt.color, dyeTrim ?? shirt.trim)
    dressBottoms(appearance, skin, swim)
    kit.swimsuit.mesh.material = cloth
    kit.swimsuit.mesh.setEnabled(swim)
    for (const mesh of kit.bareLimbs) {
      mesh.material = skin
      mesh.setEnabled(sleeveless)
    }
  }
  // A neighbour's own breadth stays through a change of clothes.
  let breadth = 1
  function widen(amount: number) {
    body.scaling.x *= amount
    body.scaling.z *= amount
    kit.fitBuild()
  }
  function setBreadth(amount: number) {
    widen(amount / breadth)
    breadth = amount
  }
  function setAppearance(appearance = defaultAppearance, { dye: fabric, base = id, swimming = false }: { dye?: CrewDye, base?: number, swimming?: boolean } = {}) {
    const { color: dye, trim: dyeTrim, key: dyeKey } = readDye(fabric)
    wrap.wear(swimming ? undefined : appearance.wrap, isEveryday(appearance.uniform) && appearance.shirt === 'oilskin')
    if (inWater === swimming && worn?.uniform === appearance.uniform && worn.skin === appearance.skin && lastBase === base
      && lastDye === dyeKey && appearancePartKeys.every((key) => worn?.[key] === appearance[key])) return
    inWater = swimming
    worn = appearance
    portrait = everydayPortrait(appearance, base)
    lastBase = base
    lastDye = dyeKey
    shop.sync(appearance, dye, swimming)
    dress(appearance, base, dye, dyeTrim)
    const hat = fittedHat(portrait)
    portrait = { ...portrait, hat }
    const palette = (hat === 'blue' || hat === 'amber') ? everydayColors[hat] : uniformPalette(appearance.uniform, base)
    head.cap.material = paint(dye ?? palette.color)
    head.brim.material = paint(dyeTrim ?? palette.trim)
    salonFit.fit(portrait)
    widen(breadth)
    fitHat()
    fitPose()
  }
  const { beat, look, blink: express } = expression(head, body, id)
  function blink(time: number, rain = 0, exposure = 0, settled = false) {
    if (meshes.daylight && beat.expression === 'auto') {
      head.pivot.getDirectionToRef(forward, facing)
      facing.normalize()
      beat.sunGlare = sunGlare(meshes.daylight, facing, masked ? 0 : exposure * transmission, beat.sunGlare, settled ? Infinity : time - beat.time)
    }
    express(time)
    const wet = tailor.update(time, rain, inWater) ?? rain
    const pace = Math.min(1, Math.abs(kit.legs[0].rotation.x - kit.legs[1].rotation.x))
    head.hair.breeze(time, pace, inWater ? 1 : wet)
    salonFit.air(time, pace, inWater ? 1 : wet)
    wrap.move(time, pace, wet)
  }
  const wearMask = borrowMask(meshes, head.pivot, kit.legs, knees)
  function fitPose(mode?: SwimMode) {
    if (masked !== Boolean(mode)) {
      masked = Boolean(mode)
      fitHat()
    }
    wearMask(mode)
    if (!worn) return
    kit.hips.fitPose()
    kit.swimsuit.fitPose()
    shop.fitSleeves()
    tailor.fitSleeves()
    for (const arm of kit.swimArms) arm.fitPose()
  }
  setAppearance()
  return { root, socket, pelvis, body, beat, head, sole: () => footing, hands: kit.hands, fingers: kit.fingers, arms: kit.arms, legs: kit.legs, setAppearance, blink, setCap, fitPose, setBreadth, knees: knees.map((knee) => knee.bend), look }
}

function crewCore(meshes: MeshFactory, id: number) {
  const root = new TransformNode(crewNodeName(id), meshes.scene)
  const pelvis = new TransformNode('Balance', meshes.scene)
  pelvis.parent = root
  const body = new TransformNode('Spine', meshes.scene)
  body.parent = pelvis
  body.position.y = rise
  body.setPivotPoint(new Vector3(0, patternHip, 0))
  const socket = new TransformNode(ballSocketName(id), meshes.scene)
  socket.parent = root
  return { root, socket, pelvis, body }
}
