import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { patternHip, rise } from './geometry/crew-clothing'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { isStockPiece, shopBottoms, shopShoes, shopTops } from '../wardrobe-stock'
import { createShopAttachments, wornStock } from './shop-garments'
import { rigCrewKnee } from './crew-knee'
import { borrowMask, type SwimMode } from './crew-dive'
import { createCrewClothes } from './crew-clothes'
import { createCrewHead } from './crew-head'
import { ballSocketName } from './crew-play'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { appearancePartKeys, defaultAppearance, everydayColors, hairColors, isEveryday, shirtColor, skinTones, uniformPalette, uniforms, wearsSwimsuit } from '../crew-appearance'
import type { CrewAppearance } from '../crew-appearance'
import { portraitPaint } from './portrait-paint'
import { createTailor } from './tailor'
import { personalWrap } from './wind-wrap'
import { fittingsFor } from './salon'
import { expression } from './crew-expression'

export { createFarmTools, createSkiffGear, paddleBladeOffset, skiffCrewSeats, wateringRoseOffset } from './crew-equipment'
export { poseCrew, poseSkiffCrew, poseSwimming, swimmingHeight } from './crew-poses'

const workwear = {
  courier: { trousers: '#414e64', shoes: '#75533d' },
  rescue: { trousers: '#47383a', shoes: '#252630' },
  angler: { trousers: '#303f50', shoes: '#4d3a30' },
}

const slateTrouserDye = '#617c90'
const sandTrouserDye = '#bd9b6e'
const everydayTrousers = { 'default': '#405464', 'slate': slateTrouserDye, 'sand': sandTrouserDye, 'slate-shorts': slateTrouserDye, 'sand-shorts': sandTrouserDye }

export const playerColors = [uniforms.amber.color, uniforms.blue.color]

const outsoleShade = 0.67
const noseGreenScale = 0.885
const noseBlueScale = 0.89
const lipRedScale = 0.62
const lipGreenScale = 0.57
const lipBlueScale = 0.56
const hemLight = 1.16
const collarShade = 0.795
const browShade = 0.78

function legPalette(appearance: CrewAppearance) {
  const job = appearance.uniform === 'courier' || appearance.uniform === 'rescue' || appearance.uniform === 'angler' ? workwear[appearance.uniform] : undefined
  const cut = appearance.trousers
  const trouserColor = job?.trousers ?? (isStockPiece('trousers', cut) ? shopBottoms[cut].color : everydayTrousers[cut ?? 'default'])
  const shoeColor = job?.shoes ?? (appearance.shoes === 'brown' ? '#76523a' : '#394847')
  const cuff = job ? undefined : appearance.trousers === 'slate-shorts' ? '#8197a7' : appearance.trousers === 'sand-shorts' ? '#d8bb8f' : undefined
  return { trouserColor, shoeColor, cuff }
}

// A dye is a fabric color, or a dye swatch's color and trim.
type CrewDye = string | { color: string, trim: string }

// A plain color dyes the cloth; a swatch also brings its trim for the rolled cuffs, buttons and cap brim.
function readDye(fabric?: CrewDye) {
  const color = typeof fabric === 'string' ? fabric : fabric?.color
  const trim = typeof fabric === 'string' ? undefined : fabric?.trim
  return { color, trim, key: color && `${color}/${trim ?? ''}` }
}

function crewBrowColor(hairColor: CrewAppearance['hairColor']) {
  return Color3.FromHexString(hairColors[hairColor ?? 'chestnut']).scale(browShade).toHexString()
}

// The crew member's root node name, which a playtest mark uses to skip the player's own body.
export const crewNodeName = (id: number) => `Crew ${id + 1}`

export function createCrew(meshes: MeshFactory, id: number) {
  const { root, socket, pelvis, body } = crewCore(meshes, id)
  const kit = createCrewClothes(meshes, body, pelvis)
  const tailor = createTailor(meshes, body, kit)
  const knees = kit.legs.map(rigCrewKnee)
  const head = createCrewHead(meshes, body, kit.skin)
  const wrap = personalWrap(meshes, body)
  const salonFit = fittingsFor(meshes, head, body)
  const shop = createShopAttachments(meshes, { root: body, head: head.pivot, arms: kit.arms, hands: kit.hands, sleeves: [], legs: kit.legs, knees: knees.map((knee) => knee.skeleton) })
  const { paint } = meshes
  let masked = false, inWater = false
  let showCap = true, hatEquipped = true, worn: CrewAppearance | undefined
  let lastBase = id, lastDye: string | undefined, portrait = defaultAppearance

  function fitHat() {
    salonFit.hide(masked)
    const visible = showCap && hatEquipped && !masked
    const stockHat = shop.setHatVisible(visible)
    head.cap.setEnabled(visible && !stockHat)
    head.brim.setEnabled(visible && !stockHat)
    head.hair.fit(hairColors[portrait.hairColor ?? 'chestnut'], portrait.hair ?? 'short', visible, visible && worn?.hat === 'reed-crown' && stockHat)
  }
  function setCap(visible: boolean) {
    if (showCap === visible) return
    showCap = visible
    fitHat()
  }
  function dressFeet(shoeColor: string, skin: ReturnType<typeof paint>, calvesVisible: boolean, bare: boolean, customShoe: boolean) {
    const sole = paint(Color3.FromHexString(shoeColor).scale(outsoleShade).toHexString())
    for (const mesh of kit.shoes) {
      if (mesh.name !== 'Waxed laces') mesh.material = mesh.name === 'Boot outsole' ? sole : paint(shoeColor)
      mesh.setEnabled(!bare && !customShoe && !inWater)
    }
    for (const mesh of kit.bareFeet) {
      mesh.material = inWater ? sole : skin
      mesh.setEnabled((bare || inWater) && !calvesVisible)
    }
    for (const mesh of kit.swimCalves) {
      mesh.material = skin
      mesh.setEnabled(calvesVisible && !bare && !inWater)
    }
    for (const mesh of kit.swimBareFeet) {
      mesh.material = inWater ? paint(shoeColor) : skin
      mesh.setEnabled(calvesVisible && (bare || inWater))
    }
  }
  function dressBottoms(appearance: CrewAppearance, skin: ReturnType<typeof paint>, swim: boolean, bare: boolean) {
    const { trouserColor, shoeColor, cuff } = legPalette(appearance)
    const bottom = wornStock('trousers', appearance)
    const footwear = wornStock('shoes', appearance)
    const short = Boolean(cuff) && !swim
    for (const mesh of kit.trousers) {
      mesh.material = mesh.name === 'Folded trouser hem' ? paint(Color3.FromHexString(trouserColor).scale(hemLight).toHexString()) : paint(trouserColor)
      mesh.setEnabled(!swim && !short && !bottom)
    }
    kit.fold.material = kit.seat.material = paint(trouserColor)
    kit.seat.setEnabled(!swim && !bottom)
    for (const mesh of kit.shorts) {
      mesh.material = paint(trouserColor)
      mesh.setEnabled(short)
    }
    for (const mesh of kit.shortCuffs) {
      if (cuff) mesh.material = paint(cuff)
      mesh.setEnabled(short)
    }
    dressFeet(inWater ? shirtColor(appearance, lastBase).trim : shoeColor, skin, swim || short || Boolean(bottom && shopBottoms[bottom].short), bare || Boolean(footwear && shopShoes[footwear].open), Boolean(footwear))
  }
  function dress(appearance: CrewAppearance, base: number, dye?: string, dyeTrim?: string) {
    const everyday = isEveryday(appearance.uniform)
    const swim = wearsSwimsuit(appearance)
    const bare = everyday && (appearance.shoes === 'bare' || (swim && !appearance.shoes))
    const shirt = shirtColor(appearance, base)
    const cloth = paint(dye ?? shirt.color), trim = paint(dyeTrim ?? shirt.trim)
    const tone = skinTones[appearance.skin === 'default' ? (base === 0 ? 'light' : 'medium') : appearance.skin].color
    const skin = portraitPaint(meshes, tone)
    const complexion = Color3.FromHexString(tone)
    const warm = portraitPaint(meshes, new Color3(complexion.r, complexion.g * noseGreenScale, complexion.b * noseBlueScale).toHexString())
    const lips = portraitPaint(meshes, new Color3(complexion.r * lipRedScale, complexion.g * lipGreenScale, complexion.b * lipBlueScale).toHexString())
    head.smile.material = lips
    head.grin.material = lips
    for (const mesh of kit.skin) mesh.material = skin
    head.nose.material = warm
    const top = wornStock('shirt', appearance)
    const shirted = !swim && !top
    const sleeveless = swim || Boolean(top && shopTops[top].sleeveless)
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
    dressBottoms(appearance, skin, swim, bare)
    kit.swimsuit.mesh.material = cloth
    kit.swimsuit.mesh.setEnabled(swim)
    for (const mesh of kit.bareLimbs) {
      mesh.material = skin
      mesh.setEnabled(sleeveless)
    }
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
    shop.sync(swimming ? { ...appearance, shoes: 'bare' } : appearance, dye)
    dress(appearance, base, dye, dyeTrim)
    const hat = isEveryday(appearance.uniform) ? appearance.hat ?? (wearsSwimsuit(appearance) ? 'none' : undefined) : undefined
    const palette = (hat === 'blue' || hat === 'amber') ? everydayColors[hat] : uniformPalette(appearance.uniform, base)
    head.cap.material = paint(dye ?? palette.color)
    head.brim.material = paint(dyeTrim ?? palette.trim)
    salonFit.fit(portrait)
    hatEquipped = portrait.hat !== 'none' && hat !== 'none'
    fitHat()
    const brow = paint(crewBrowColor(portrait.hairColor))
    for (const mesh of head.brows) mesh.material = brow
    head.smile.setEnabled(appearance.mouth !== 'wide')
    head.grin.setEnabled(appearance.mouth === 'wide')
    fitSwimwear()
  }
  const { beat, look, blink: express } = expression(head, body, id, () => worn)
  function blink(time: number, rain = 0) {
    express(time)
    const wet = tailor.update(time, rain, inWater) ?? rain
    const pace = Math.min(1, Math.abs(kit.legs[0].rotation.x - kit.legs[1].rotation.x))
    head.hair.breeze(time, pace, inWater ? 1 : wet)
    salonFit.air(time, pace, inWater ? 1 : wet)
    wrap.move(time, pace, wet)
  }
  const wearMask = borrowMask(meshes, head.pivot, kit.legs, knees)
  function fitSwimwear(listening = false, mode?: SwimMode) {
    if (masked !== Boolean(mode)) {
      masked = Boolean(mode)
      fitHat()
    }
    wearMask(mode)
    kit.fold.setEnabled(listening && !!worn && !wearsSwimsuit(worn))
    if (!worn) return
    kit.swimsuit.fitPose()
    shop.fitSleeves()
    for (const arm of kit.swimArms) arm.fitPose()
  }
  setAppearance()
  return { root, socket, pelvis, body, beat, head, hands: kit.hands, fingers: kit.fingers, arms: kit.arms, legs: kit.legs, setAppearance, blink, setCap, fitSwimwear, knees: knees.map((knee) => knee.bend), look }
}

// The default look follows a returning profile's original palette, even after
// a seat swap. Explicit choices and the residents' authored looks win.
function everydayPortrait(look: CrewAppearance, base: number): CrewAppearance {
  if (base > 1 || look.uniform !== 'default') return look
  return base === 1
    ? { hair: 'tail', hairColor: 'copper', iris: 'moss', hat: 'none', ...look }
    : { hair: 'short', iris: 'sea', hat: 'none', ...look }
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
