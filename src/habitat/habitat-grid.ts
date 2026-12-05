import { habitatResources, habitatSim, habitatSpecies, habitatStructure } from '../assets/recipes/habitat-ecology.ts'
import type { Point } from '../world.ts'

// A patch of ground cut into square cells, each knowing what habitat it is and what that offers:
// cover, canopy, how much food it can hold and how well it suits each species
// (docs/design/living-habitats.md). The ground comes from a sampler, so any part of any island
// that can say what grows at a point can be simulated. Nothing here changes once built.

export type HabitatId = keyof typeof habitatStructure
export type ResourceId = keyof typeof habitatResources
export type SpeciesId = keyof typeof habitatSpecies

export const habitatIds = Object.keys(habitatStructure) as HabitatId[]
export const resourceIds = Object.keys(habitatResources) as ResourceId[]
export const speciesIds = Object.keys(habitatSpecies) as SpeciesId[]

interface GroundSample {
  // False on water and on ground the sampler cannot classify.
  land: boolean
  // Habitat shares that sum to 1.
  weights: Readonly<Record<HabitatId, number>>
  // Soil water, 0 to 1.
  wetness: number
}

export interface HabitatCell {
  land: boolean
  habitat: HabitatId
  weights: Readonly<Record<HabitatId, number>>
  wetness: number
  cover: number
  canopy: number
  capacity: Record<ResourceId, number>
  suits: Record<SpeciesId, number>
}

export interface HabitatGrid {
  west: number
  south: number
  cellM: number
  columns: number
  rows: number
  cells: HabitatCell[]
}

const { half, squareMetresPerHectare } = habitatSim

const blend = (weights: GroundSample['weights'], value: (id: HabitatId) => number) => habitatIds.reduce((sum, id) => sum + weights[id] * value(id), 0)

// What one sample of ground offers: its cover, canopy, food and how well it suits each species.
export function habitatCellFrom({ land, weights, wetness }: GroundSample): HabitatCell {
  const habitat = habitatIds.reduce((best, id) => weights[id] > weights[best] ? id : best, habitatIds[0])
  const suits = (id: SpeciesId) => blend(weights, (at) => (habitatSpecies[id].suits as Partial<Record<HabitatId, number>>)[at] ?? 0)
  return {
    land,
    habitat,
    weights,
    wetness,
    cover: blend(weights, (id) => habitatStructure[id].cover),
    canopy: blend(weights, (id) => habitatStructure[id].canopy),
    capacity: Object.fromEntries(resourceIds.map((id) => [id, land ? blend(weights, (at) => habitatStructure[at][id]) : 0])) as Record<ResourceId, number>,
    suits: Object.fromEntries(speciesIds.map((id) => [id, land ? suits(id) : 0])) as Record<SpeciesId, number>,
  }
}

// A square patch `sizeM` across, centred on `centre`, sampled at each cell's middle.
export function buildHabitatGrid(centre: Point, sizeM: number, cellM: number, sample: (point: Point) => GroundSample): HabitatGrid {
  const columns = Math.max(1, Math.round(sizeM / cellM))
  const west = centre.x - columns * cellM * half, south = centre.z - columns * cellM * half
  const cells = Array.from({ length: columns * columns }, (_, index) => habitatCellFrom(sample({
    x: west + (index % columns + half) * cellM,
    z: south + (Math.floor(index / columns) + half) * cellM,
  })))
  return { west, south, cellM, columns, rows: columns, cells }
}

// The index of the cell under a point, or -1 off the patch.
export function cellIndex({ west, south, cellM, columns, rows }: HabitatGrid, point: Point) {
  const column = Math.floor((point.x - west) / cellM), row = Math.floor((point.z - south) / cellM)
  return column < 0 || row < 0 || column >= columns || row >= rows ? -1 : row * columns + column
}

export const cellAt = (grid: HabitatGrid, point: Point): HabitatCell | undefined => grid.cells[cellIndex(grid, point)]

export function cellCentre({ west, south, cellM, columns }: HabitatGrid, index: number): Point {
  return { x: west + (index % columns + half) * cellM, z: south + (Math.floor(index / columns) + half) * cellM }
}

// True for cells on the patch's outer ring, where animals arrive from and leave to the wider island.
export function onEdge({ columns, rows }: HabitatGrid, index: number) {
  const column = index % columns, row = Math.floor(index / columns)
  return column === 0 || row === 0 || column === columns - 1 || row === rows - 1
}

// How many of a species the whole patch carries when food is plentiful.
export function carryingCapacity(grid: HabitatGrid, id: SpeciesId) {
  const { perHectare, fewest } = habitatSpecies[id]
  const suited = grid.cells.reduce((sum, cell) => sum + cell.suits[id], 0)
  if (suited <= 0) return 0
  return Math.max(fewest, Math.round(suited * grid.cellM * grid.cellM * perHectare / squareMetresPerHectare))
}
