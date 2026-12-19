import { unpackWrap } from './wrap.ts'
import { fittings } from './frames.ts'
import { isStockPiece, shopBottoms, shopHats, shopShoes, shopTops, stockChoices, type PieceSlot } from './wardrobe-stock.ts'

const maxCrewNameCharacters = 24

export const uniforms = {
  amber: { name: 'Harbor amber', color: '#ffb54d', trim: '#fff3d0', unlock: '' },
  blue: { name: 'Coastal blue', color: '#77dffc', trim: '#e4faff', unlock: '' },
  courier: { name: 'Delivery crew', color: '#488a73', trim: '#e8d397', unlock: 'Deliver all three crates' },
  rescue: { name: 'Fire crew', color: '#be4540', trim: '#ffe18a', unlock: 'Put out the lookout fire' },
  farmer: { name: 'Island Farm workwear', color: '#507c99', trim: '#e7bb78', unlock: 'Fill Ines’s first produce order' },
  angler: { name: 'Harbor angler', color: '#537d8c', trim: '#ccead7', unlock: '' },
} as const
export const anglerCost = 3

export const skinTones = {
  ivory: { name: 'Porcelain', color: '#f4cba9' },
  light: { name: 'Light', color: '#e4b08f' },
  warm: { name: 'Warm', color: '#c68b61' },
  medium: { name: 'Medium', color: '#a16b4b' },
  sienna: { name: 'Sienna', color: '#875038' },
  olive: { name: 'Olive', color: '#bc956d' },
  cocoa: { name: 'Umber', color: '#50312b' },
  deep: { name: 'Deep', color: '#67412f' },
} as const

export const everydayColors = {
  amber: uniforms.amber,
  blue: uniforms.blue,
  oilskin: { color: '#eaa32e', trim: '#ffe995' },
  apron: { color: '#7a4846', trim: '#ffdeb3' },
  fieldcoat: { color: '#c6e2de', trim: '#367677' },
  signal: { color: '#244d62', trim: '#ff9943' },
  coral: { color: '#d86565', trim: '#ffddbc' },
  lagoon: { color: '#327d78', trim: '#b5eacf' },
} as const

export const hairColors = {
  copper: '#a04425',
  frost: '#c6bdb0',
  sea: '#167780',
  plum: '#7b3b64',
  silver: '#777886',
  chestnut: '#4c352e',
  black: '#252729',
  blond: '#b17c41',
} as const

export const appearanceParts = {
  ...fittings,
  stature: { label: 'Height', choices: { low: 'Short', medium: 'Regular', tall: 'Tall' } },
  build: { label: 'Build', choices: { lean: 'Slender', medium: 'Regular', broad: 'Broad' } },
  face: { label: 'Face', choices: { oval: 'Oval', round: 'Round', long: 'Long', angular: 'Angular' } },
  details: { label: 'Face details', choices: { none: 'None', freckles: 'Light freckles', dusting: 'Bridge freckles', beauty: 'Beauty mark' } },
  ears: { label: 'Ears', choices: { small: 'Small', regular: 'Regular', large: 'Prominent', swept: 'Swept' } },
  iris: { label: 'Eye color', choices: { brown: 'Chestnut', sea: 'Sea blue', moss: 'Moss', dark: 'Espresso', amber: 'Amber' } },
  whiskers: { label: 'Facial hair', choices: { none: 'None', tache: 'Curled moustache', shadow: 'Stubble', beard: 'Skipper beard' } },
  hair: { label: 'Hair', choices: { short: 'Swept curls', coils: 'Close coils', bun: 'Low bun', plaits: 'Twin braids', tail: 'Swing ponytail', waves: 'Windblown bob', puff: 'Cloud puffs', bare: 'Shaved' } },
  hairColor: { label: 'Hair color', choices: { chestnut: 'Chestnut', black: 'Black', blond: 'Honey blond', copper: 'Copper', frost: 'Snow', silver: 'Salt and pepper', plum: 'Plum', sea: 'Sea glass' } },
  eyes: { label: 'Eyes', choices: { round: 'Round', narrow: 'Narrow', almond: 'Almond', lifted: 'Upturned', soft: 'Soft' } },
  brows: { label: 'Brows', choices: { natural: 'Natural', straight: 'Straight', arch: 'Arched', full: 'Full' } },
  nose: { label: 'Nose', choices: { round: 'Round', small: 'Small', broad: 'Wide', high: 'High bridge', straight: 'Straight' } },
  mouth: { label: 'Mouth', choices: { soft: 'Soft curve', wide: 'Wide', quiet: 'Petite', full: 'Full', bow: 'Cupid’s bow' } },
  shirt: { label: 'Shirt or swimsuit', choices: { oilskin: 'Sunflower slicker', apron: 'Bakery apron', fieldcoat: 'Tide lab coat', signal: 'Rescue smock', amber: 'Harbor amber', blue: 'Coastal blue', coral: 'Coral shirt', lagoon: 'Lagoon swimsuit', ...stockChoices(shopTops) } },
  hat: { label: 'Hat', choices: { none: 'Bareheaded', amber: 'Amber cap', blue: 'Blue cap', ...stockChoices(shopHats) } },
  trousers: { label: 'Bottoms', choices: { 'slate': 'Slate blue trousers', 'sand': 'Sand trousers', 'slate-shorts': 'Slate shorts', 'sand-shorts': 'Sand shorts', ...stockChoices(shopBottoms) } },
  shoes: { label: 'Shoes', choices: { dark: 'Dark deck shoes', brown: 'Brown deck shoes', bare: 'Bare feet', ...stockChoices(shopShoes) } },
} as const

type AppearancePart = keyof typeof appearanceParts
export const appearancePartKeys = Object.keys(appearanceParts) as AppearancePart[]

export type Uniform = keyof typeof uniforms | 'default'
export type CrewAppearance = {
  wrap?: string
  uniform: Uniform
  skin: keyof typeof skinTones | 'default'
} & { [Part in AppearancePart]?: keyof typeof appearanceParts[Part]['choices'] }

export const defaultAppearance: CrewAppearance = { uniform: 'default', skin: 'default' }

const playerPortraits = [
  { hair: 'short', hairColor: 'chestnut', iris: 'sea', face: 'oval', eyes: 'round', brows: 'natural', nose: 'round', mouth: 'soft' },
  { hair: 'tail', hairColor: 'copper', iris: 'moss', face: 'round', eyes: 'almond', brows: 'arch', nose: 'small', mouth: 'bow' },
] as const

// The returning profile's palette follows its owner through seat and uniform
// changes. Keep this a rendering fallback, so saves only carry chosen parts.
export function everydayPortrait(look: CrewAppearance, base: number): CrewAppearance {
  const identity = playerPortraits[base]
  if (!identity) return look
  const portrait = { ...identity, ...look }
  if (look.uniform === 'default') portrait.hat ??= 'none'
  return portrait
}

export function isEveryday(uniform: Uniform) {
  return uniform === 'default' || uniform === 'amber' || uniform === 'blue'
}

export function wearsSwimsuit(appearance: CrewAppearance) {
  return isEveryday(appearance.uniform) && appearance.shirt === 'lagoon'
}

const farmWorkwear = { shirt: 'dock-jacket', trousers: 'crab-cargo', shoes: 'puddle-wellies', hat: 'rain-brim' } as const

export function wornStock<Slot extends PieceSlot>(slot: Slot, appearance: CrewAppearance) {
  if (appearance.uniform !== 'farmer' && (!isEveryday(appearance.uniform) || (slot === 'trousers' && wearsSwimsuit(appearance)))) return
  const id = appearance.uniform === 'farmer' ? farmWorkwear[slot] : appearance[slot]
  return isStockPiece(slot, id) ? id : undefined
}

const workwear = {
  courier: { trousers: '#414e64', shoes: '#75533d' },
  rescue: { trousers: '#47383a', shoes: '#252630' },
  angler: { trousers: '#303f50', shoes: '#4d3a30' },
}

const slateTrouserDye = '#617c90'
const sandTrouserDye = '#bd9b6e'
const everydayTrousers = { 'default': '#405464', 'slate': slateTrouserDye, 'sand': sandTrouserDye, 'slate-shorts': slateTrouserDye, 'sand-shorts': sandTrouserDye }

// Resolve both the mesh and its dye from the worn garment. The saved shorts
// and shoes stay on the profile even when a uniform replaces them.
export function fittedLegwear(appearance: CrewAppearance) {
  const { uniform } = appearance
  const job = uniform === 'courier' || uniform === 'rescue' || uniform === 'angler' ? workwear[uniform] : undefined
  const bottom = wornStock('trousers', appearance)
  const footwear = wornStock('shoes', appearance)
  const everyday = isEveryday(uniform)
  const swim = wearsSwimsuit(appearance)
  const cut = bottom ?? (everyday && !swim ? appearance.trousers : undefined)
  const shoes = everyday ? appearance.shoes : undefined
  const trouserColor = job?.trousers ?? (isStockPiece('trousers', cut) ? shopBottoms[cut].color : everydayTrousers[cut ?? 'default'])
  const shoeColor = footwear ? shopShoes[footwear].color : job?.shoes ?? (shoes === 'brown' ? '#76523a' : '#394847')
  const cuff = cut === 'slate-shorts' ? '#8197a7' : cut === 'sand-shorts' ? '#d8bb8f' : undefined
  const bare = shoes === 'bare' || (swim && !shoes)
  return { bottom, footwear, trouserColor, shoeColor, cuff, bare }
}

// Resolve only the rendered headwear. Leave the saved everyday choices in place.
export function fittedHat(look: CrewAppearance) {
  if (look.hat === 'none') return 'none'
  if (!isEveryday(look.uniform)) return wornStock('hat', look)
  return look.hat ?? (wearsSwimsuit(look) ? 'none' : undefined)
}

export function uniformPalette(uniform: Uniform, id: number) {
  return uniforms[uniform === 'default' ? (id === 0 ? 'amber' : 'blue') : uniform]
}

export function shirtColor(appearance: CrewAppearance, id: number) {
  if (!isEveryday(appearance.uniform) || !appearance.shirt) return uniformPalette(appearance.uniform, id)
  return isStockPiece('shirt', appearance.shirt) ? shopTops[appearance.shirt] : everydayColors[appearance.shirt]
}

export function outfitRequirement(uniform: Uniform, mission: 'delivery' | 'fire' | 'complete', ownsAngler: boolean, qualifiedFarmer = false) {
  if (uniform === 'farmer' && !qualifiedFarmer) return uniforms.farmer.unlock
  if (uniform === 'courier' && mission === 'delivery') return uniforms.courier.unlock
  if (uniform === 'rescue' && mission !== 'complete') return uniforms.rescue.unlock
  if (uniform === 'angler' && !ownsAngler) return 'Buy at the Seabrook clothing counter'
}

export function cleanCrewName(input: unknown) {
  if (typeof input !== 'string') return ''
  const cleaned = input.replace(/\p{White_Space}+/gu, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/ +/g, ' ').trim()
  return Array.from(cleaned).slice(0, maxCrewNameCharacters).join('').trim()
}

export function readAppearance(raw: unknown): CrewAppearance {
  if (!raw || typeof raw !== 'object') return defaultAppearance
  const { uniform, skin } = raw as Partial<CrewAppearance>
  const parts = raw as Record<string, unknown>
  const choices = appearancePartKeys.flatMap<[AppearancePart, string]>((key) => {
    const value = parts[key]
    return typeof value === 'string' && Object.hasOwn(appearanceParts[key].choices, value) ? [[key, value]] : []
  })
  return {
    uniform: typeof uniform === 'string' && Object.hasOwn(uniforms, uniform) ? uniform : 'default',
    skin: typeof skin === 'string' && Object.hasOwn(skinTones, skin) ? skin : 'default',
    ...Object.fromEntries(choices),
    ...(unpackWrap(parts.wrap) ? { wrap: parts.wrap as string } : {}),
  }
}
