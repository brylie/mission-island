import { teaService } from '../assets/geometry/tea-room.ts'
import { figurePlacement } from '../assets/recipes/workbench-figure.ts'
import { landscapeControls } from '../assets/recipes/workbench-landscape-views.ts'
import { appearanceParts, defaultAppearance, type CrewAppearance } from '../crew-appearance.ts'
import { sipSeconds } from '../interactions/tea.ts'
import { crewSwing, strideCycleMetres } from '../island-render-pose.ts'
import type { Player } from '../protocol.ts'
import { routeContactHeight } from '../route-contact.ts'
import { roomAt, roomFor, walkInRooms } from '../walk-in-rooms.ts'
import { crewWalkSpeed, spawns, type Point } from '../world.ts'
import { control, type Entry, type Values } from './subject.ts'

const degreesPerTurn = 360
const radiansPerDegree = (Math.PI + Math.PI) / degreesPerTurn
const compass = ['north', 'east', 'south', 'west'] as const
const degreesPerPoint = degreesPerTurn / compass.length
const onTheMap = 'map'

const wholeTurn = (degrees: number) => ((degrees % degreesPerTurn) + degreesPerTurn) % degreesPerTurn
const degreesFrom = (heading: number) => wholeTurn(Math.round(heading / radiansPerDegree))
const facingName = (degrees: number) => compass[Math.round(wholeTurn(degrees) / degreesPerPoint) % compass.length]

// A closed menu shows only the start of a choice, so its number comes first.
function describeSeat(frontage: string, chair: number, table: string, facing: string) {
  const { name, short } = figurePlacement.rooms[frontage as keyof typeof figurePlacement.rooms] ?? { name: frontage, short: frontage }
  return { choice: `${short} ${chair} · ${table}, faces ${facing}`, label: `${name} · chair ${chair}, ${table}, facing ${facing}` }
}

// Every chair in a walk-in room, by a name that stays the same while its room keeps its order.
// Add a new chair at the end of its room's list, or shared links will seat people elsewhere.
export const namedSeats = walkInRooms.flatMap(({ building, plan, fittings, seats }) => seats.map((seat, i) => ({
  name: `${building.frontage}-${i + 1}`,
  ...describeSeat(building.frontage!, i + 1, fittings[plan.seats[i].table].id, facingName(degreesFrom(seat.heading))),
  seat,
})))

const seatNamed = (name: unknown) => namedSeats.find((entry) => entry.name === name)
const teaRoom = roomFor('tea')
const start = teaRoom.place(figurePlacement.start)

const poses = { standing: 'Standing', walking: 'Walking', seated: 'Seated' } as const
type FigurePose = keyof typeof poses
const crewNames: Record<string, string> = Object.fromEntries(spawns.map((_, id) => [String(id + 1), `Crew ${id + 1}`]))
const { sips } = teaService
const cupLeft = (left: number) => left === sips ? 'Full' : left === 0 ? 'Empty' : `After ${sips - left} of ${sips} sips`
const cups = Object.fromEntries(Array.from({ length: sips + 1 }, (_, drunk) => [`${sips - drunk} left`, cupLeft(sips - drunk)]))
const teas = Object.fromEntries(teaService.blends.map(({ id, name }) => [id, name]))

const heights = appearanceParts.stature.choices
const regular = 'medium'
const cupPlaces = { down: 'On the table', up: 'At the lips' } as const
const half = 0.5

const placed = (values: Values) => Object.hasOwn(crewNames, String(values.figure))
const onFoot = (values: Values) => placed(values) && !seatNamed(values.figurePlace)

function figureSpot(values: Values): Point & { heading: number } {
  return seatNamed(values.figurePlace)?.seat
    ?? { x: Number(values.figureX), z: Number(values.figureZ), heading: Number(values.figureTurn) * radiansPerDegree }
}

// As in the game, a cup never leaves the tea room.
const mayHaveTea = (values: Values) => roomAt(figureSpot(values)) === teaRoom
const hasTea = (values: Values) => mayHaveTea(values) && values.figureTea !== 'none'
const mayDrink = (values: Values) => hasTea(values) && Boolean(seatNamed(values.figurePlace))

export const figureControls = [
  { ...control('figure', 'Figure', 'none', { none: 'Nobody', ...crewNames }), heading: 'Place a figure' },
  { ...control('figureHeight', 'Height', regular, heights), enabled: placed },
  { ...control('figurePose', 'Pose', 'standing', poses), enabled: placed },
  { ...control('figurePlace', 'Place', onTheMap, { [onTheMap]: 'Map position', ...Object.fromEntries(namedSeats.map(({ name, choice }) => [name, choice])) }), enabled: placed },
  { type: 'number', key: 'figureX', label: 'Figure X (m)', value: start.x, ...landscapeControls.coordinateLimits, enabled: onFoot },
  { type: 'number', key: 'figureZ', label: 'Figure Z (m)', value: start.z, ...landscapeControls.coordinateLimits, enabled: onFoot },
  { type: 'range', key: 'figureTurn', label: 'Figure facing (° clockwise from north)', value: 0, ...figurePlacement.turn, enabled: onFoot },
  { ...control('figureTea', 'Tea (in Tide Tea)', 'none', { none: 'No cup', ...teas }), enabled: (values) => placed(values) && mayHaveTea(values) },
  { ...control('figureCup', 'Tea left in the cup', `${sips} left`, cups), enabled: (values) => placed(values) && hasTea(values) },
  { ...control('figureCupAt', 'Cup position (seated)', 'down', cupPlaces), enabled: (values) => placed(values) && mayDrink(values) },
] satisfies NonNullable<Entry['controls']>

export const nobodyPlaced: Values = Object.fromEntries(figureControls.map(({ key, value }) => [key, value]))

const toCentimetre = (metres: number) => Number(metres.toFixed(figurePlacement.decimals))

// The map position follows the chair, to the spot behind it where somebody stands up.
function onChair({ name, seat: { x, z, heading } }: typeof namedSeats[number]): Values {
  const { behindChair } = figurePlacement
  return {
    figurePlace: name,
    figurePose: 'seated',
    figureX: toCentimetre(x - Math.sin(heading) * behindChair),
    figureZ: toCentimetre(z - Math.cos(heading) * behindChair),
    figureTurn: degreesFrom(heading),
  }
}

function nearestSeat({ x, z }: Point) {
  const far = ({ seat }: typeof namedSeats[number]) => Math.hypot(seat.x - x, seat.z - z)
  return namedSeats.reduce((nearest, entry) => far(entry) < far(nearest) ? entry : nearest)
}

// Only a chair can hold a seated figure, and a figure on a chair can only sit. Whoever stands
// up stays beside that chair, so they do not leave the view.
export function relatedFigureOptions(changed: string, values: Values): Values | undefined {
  const seated = values.figurePose === 'seated'
  const chair = seatNamed(values.figurePlace)
  if (changed === 'figurePose') {
    if (seated && !chair) return onChair(nearestSeat(figureSpot(values)))
    if (!seated && chair) return { ...onChair(chair), figurePlace: onTheMap, figurePose: values.figurePose }
  }
  if (changed === 'figurePlace') {
    if (chair) return onChair(chair)
    if (seated) return { figurePose: 'standing' }
  }
}

export const figureActions: NonNullable<Entry['actions']> = [
  { label: 'Look at the figure', enabled: placed, run(values) {
    const { x, z } = figureSpot(values)
    Object.assign(values, { x, z, focusHeight: figurePlacement.look.height })
  }, frame(values) {
    const { sides, beta, radius } = figurePlacement.look
    const { x, z, heading } = figureSpot(values)
    const reach = radius * Math.sin(beta)
    // Go further round when a wall of the room would come between, and behind only as a last resort.
    const turn = sides.flatMap((side) => [heading + side, heading - side]).find((angle) => roomAt({ x: x + Math.sin(angle) * reach, z: z + Math.cos(angle) * reach }) === roomAt({ x, z }))
    return { alpha: degreesPerPoint * radiansPerDegree - (turn ?? heading), beta, radius }
  } },
  { label: 'Stand the figure at the focus', enabled: placed, run(values, { x, z }) {
    Object.assign(values, { figureX: toCentimetre(x), figureZ: toCentimetre(z), figurePlace: onTheMap, figurePose: values.figurePose === 'walking' ? 'walking' : 'standing' })
  } },
]

// Only the open landscape offers a figure. The studies built on it have their own subject.
export const withFigure = (entry: Entry): Entry => ({
  ...entry,
  controls: [...entry.controls ?? [], ...figureControls],
  actions: [...entry.actions ?? [], ...figureActions],
  relatedOptions: relatedFigureOptions,
})

interface PlacedFigure {
  player: Player
  // A walk holds still in one place, so the island clock alone decides the step.
  stride?: { cycle: number, swing: number }
  label: string
}

// The settings as the host would describe that crewmate, for the game's own presentation to draw.
export function placedFigure(values: Values, clock: number): PlacedFigure | undefined {
  if (!placed(values)) return
  const id = Number(values.figure) - 1
  const chair = seatNamed(values.figurePlace)
  const { x, z, heading } = figureSpot(values)
  const pose: FigurePose = chair ? 'seated' : values.figurePose === 'walking' ? 'walking' : 'standing'
  const blend = mayHaveTea(values) ? teaService.blends.findIndex((tea) => tea.id === values.figureTea) : -1
  const left = Number.parseInt(String(values.figureCup))
  const raised = mayDrink(values) && values.figureCupAt === 'up'
  // Halfway through a sip the cup rests at the lips.
  const tea = blend < 0 ? undefined : { blend, sips: left, ...(raised && { sippedAt: clock - sipSeconds * half }) }
  const swing = crewSwing(crewWalkSpeed)
  return {
    player: {
      id,
      x,
      z,
      heading,
      y: routeContactHeight({ x, z }),
      name: '',
      discoveries: [],
      grounded: true,
      onBed: false,
      reaching: false,
      rightHandRaised: false,
      connected: true,
      sleeping: false,
      sitting: chair?.seat.id,
      tea,
      swimming: false,
      seat: null,
      inventory: [],
      equipped: null,
      goods: { fish: 0, carrots: 0 },
      seeds: 0,
      charge: null,
      casting: null,
      throwing: false,
      rowing: false,
      ownsAngler: false,
      ...(values.figureHeight !== regular && { appearance: { ...defaultAppearance, stature: values.figureHeight as CrewAppearance['stature'] } }),
      appearanceBase: id,
    },
    ...(pose === 'walking' && { stride: { cycle: clock * crewWalkSpeed / strideCycleMetres(swing), swing } }),
    label: [
      `Crew ${id + 1}`,
      ...values.figureHeight === regular ? [] : [heights[values.figureHeight as keyof typeof heights].toLowerCase()],
      poses[pose].toLowerCase(),
      chair?.label ?? `X ${x.toFixed(1)}, Z ${z.toFixed(1)}, facing ${facingName(Number(values.figureTurn))}`,
      ...tea ? [`${teaService.blends[blend].name}, ${cupLeft(left).toLowerCase()}${raised ? ', at the lips' : ''}`] : values.figureTea !== 'none' ? ['no cup outside Tide Tea'] : [],
    ].join(' · '),
  }
}

// The address keeps a figure in up to five parts, such as `crew=1&seat=tea-1&tea=mint,2` or
// `crew=2&at=49.5,24.8,90&pose=walking`. They sit beside the camera of a shared view.
const addressKeys = ['crew', 'height', 'seat', 'at', 'pose', 'tea'] as const

export function figureAddress(values: Values): Record<string, string> {
  if (!placed(values)) return {}
  const chair = seatNamed(values.figurePlace)
  return {
    crew: String(values.figure),
    ...chair
      ? { seat: chair.name }
      : { at: [values.figureX, values.figureZ, values.figureTurn].join(','), pose: values.figurePose === 'walking' ? 'walking' : 'standing' },
    ...(values.figureHeight !== regular && { height: String(values.figureHeight) }),
    ...(hasTea(values) && { tea: [values.figureTea, Number.parseInt(String(values.figureCup)), ...mayDrink(values) && values.figureCupAt === 'up' ? ['up'] : []].join(',') }),
  }
}

const within = (value: number, { min, max }: { min: number, max: number }) => Number.isFinite(value) && value >= min && value <= max

function readSpot(params: URLSearchParams): Values | string {
  const name = params.get('seat')
  const pose = params.get('pose')
  if (name !== null) {
    if (params.has('at')) return 'use seat or at, not both'
    if (pose !== null && pose !== 'seated') return 'a figure on a chair can only be seated'
    const chair = seatNamed(name)
    return chair ? onChair(chair) : `no seat is called ${name}`
  }
  if (pose === 'seated') return 'a seated figure needs a seat'
  if (pose !== null && !Object.hasOwn(poses, pose)) return `no pose is called ${pose}`
  if (!params.has('at')) return 'a figure needs a seat, or at with a position'
  const parts = params.get('at')?.split(',') ?? []
  const [x, z, turn = 0] = parts.map((part) => part.trim() === '' ? NaN : Number(part))
  const { coordinateLimits } = landscapeControls, { min, max } = figurePlacement.turn
  if (parts.length > 'x,z,turn'.split(',').length || !within(x, coordinateLimits) || !within(z, coordinateLimits) || !within(turn, figurePlacement.turn)) return `at needs X, Z and a facing from ${min} to ${max} degrees`
  return { figurePlace: onTheMap, figureX: x, figureZ: z, figureTurn: turn, figurePose: pose ?? 'standing' }
}

function readTea(text: string | null): Values | string {
  if (text === null) return {}
  const [blend, left = String(sips), cupAt = 'down', ...extra] = text.split(',')
  const cup = `${left} left`
  return !extra.length && Object.hasOwn(teas, blend) && Object.hasOwn(cups, cup) && Object.hasOwn(cupPlaces, cupAt)
    ? { figureTea: blend, figureCup: cup, figureCupAt: cupAt }
    : `tea needs one of ${Object.keys(teas).join(', ')}, 0 to ${sips} sips left, and up for a cup at the lips, for example tea=mint,2,up`
}

// Undefined when the address names nobody. A mistake says what is wrong, so a script never
// takes a picture of an empty chair without a word.
export function readFigureAddress(params: URLSearchParams): { values: Values, problem?: string } | undefined {
  if (!addressKeys.some((key) => params.has(key))) return
  const crew = params.get('crew')
  const height = params.get('height') ?? regular
  const spot = readSpot(params), tea = readTea(params.get('tea'))
  const problem = crew === null || !Object.hasOwn(crewNames, crew)
    ? `crew must be one of ${Object.keys(crewNames).join(', ')}`
    : !Object.hasOwn(heights, height) ? `height must be one of ${Object.keys(heights).join(', ')}` : [spot, tea].find((part) => typeof part === 'string')
  if (problem) return { values: nobodyPlaced, problem }
  const values: Values = { ...nobodyPlaced, figure: crew!, figureHeight: height, ...spot as Values, ...tea as Values }
  if (params.has('tea') && !mayHaveTea(values)) return { values: nobodyPlaced, problem: 'a cup stays inside Tide Tea' }
  if (values.figureCupAt === 'up' && !mayDrink(values)) return { values: nobodyPlaced, problem: 'a cup is raised only from a chair' }
  return { values }
}

export function clearFigureAddress(url: URL) {
  for (const key of addressKeys) url.searchParams.delete(key)
}
