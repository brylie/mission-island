import { ferryTallyModel, ferryWorkshop } from './assets/geometry/ferry-terminal-model.ts'
import { tallyBoard } from './worlds/starter/ferry-terminal.ts'
import { waitingRoom } from './assets/geometry/packet-office.ts'
import { walkFootings } from './assets/geometry/sailmakers-walk.ts'
import { loftFootprints } from './boat-loft.ts'
import { gardens, greenTrees } from './assets/geometry/seabrook-gardens.ts'
import { gathering, greenModel } from './assets/geometry/green-life.ts'
import { patio, yard } from './assets/geometry/yard.ts'
import { crewHomes, distance, type Point } from './world.ts'

const half = 0.5

function gardenRoom({ building: { x, z, d } }: typeof crewHomes[number]) {
  const back = z + d * half
  const place = (part: typeof gathering.piano | typeof gathering.settle | typeof gathering.floor) =>
    ({ ...part, x: x + part.x, z: back + part.z })
  return { x, z: back, piano: place(gathering.piano), settle: place(gathering.settle), floor: place(gathering.floor) }
}

export const rooms = crewHomes.map(gardenRoom)

export interface Plot {
  home?: number
  west: number
  south: number
  unit: number
  columns: number
  rows: number
}

export const patios = rooms.map(({ floor }, home) => {
  const { columns, rows, unit, setback, marker } = patio
  const south = floor.z + floor.d * half + setback
  const front = { x: floor.x, z: south + marker.offset }
  const motif = crewHomes[home].building.frontage === 'amber' ? 'sunrise' : 'stars'
  return { home, columns, rows, unit, south, west: floor.x - columns * unit * half, front, motif }
})

export function plotFor(home?: number): Plot {
  return home === undefined ? yard : patios[home]
}

export const plotCentre = (plot: Plot) => ({ x: plot.west + plot.columns * plot.unit * half, z: plot.south + plot.rows * plot.unit * half })
export const atPatio = (point: Point, home: number) => !!patios[home] && distance(point, patios[home].front) <= patio.marker.reach
export const onPatioMark = (point: Point, home: number) => !!patios[home] && distance(point, patios[home].front) <= patio.paving.side * half
export const onPatioPath = (point: Point) => patios.some(({ front, south }) =>
  Math.abs(point.x - front.x) <= patio.pathColumns * patio.unit * half && point.z >= south && point.z <= south + patio.rows * patio.unit)
export const pathStart = (patio.columns - patio.pathColumns) * half
const posts = rooms.flatMap(({ floor }) => [-1, 1].map((side) => ({ x: floor.x + side * floor.w * half, z: floor.z + floor.d * half, w: gardens.trunkWidth * half, d: gardens.trunkWidth * half, h: gathering.bell.h })))
const avenue = greenTrees.map(([x, z, h]) => ({ x, z, w: gardens.trunkWidth, d: gardens.trunkWidth, h }))
// The authored h is the worktop. Bound the joinery all the way to its lintel.
export const printStand = { ...gathering.stall, h: greenModel.stall.height + greenModel.stall.post * half }
const { uprights, till } = ferryTallyModel
export const tallyStand = {
  x: tallyBoard.x,
  z: tallyBoard.z,
  w: Math.max(...uprights.x) - Math.min(...uprights.x) + uprights.size[0],
  d: till.insert / half,
  h: ferryWorkshop.tally.peak,
}
export const greenFootprints = [waitingRoom.site, tallyStand, ...walkFootings, ...loftFootprints, ...posts, ...avenue, printStand, gathering.bell, gathering.bench, gathering.blowdown, gathering.archive, ...rooms.flatMap(({ piano, settle, floor }) => [piano, settle, floor])]
