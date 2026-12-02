import { streamEncoding } from '../../assets/geometry/island-preview.ts'
import { highwoodStreams } from '../../assets/geometry/highwood-streams.ts'
import type { Point } from '../../world.ts'

// Reads the baked Highwood stream network (scripts/bake-streams.mjs): each reach's line of cell
// centres, the reach it flows into, and how much ground drains to it, plus the watershed each
// point drains to.

export interface StreamReach {
  index: number
  // Cell centres, upstream first.
  points: Point[]
  // The reach this one flows into, or -1 where it reaches the sea.
  down: number
  headAreaM2: number
  outletAreaM2: number
}

const { bytesPerCoordinate, coordinatesPerCell } = streamEncoding
const bytesPerCell = bytesPerCoordinate * coordinatesPerCell

function bytes(base64: string) {
  const text = atob(base64)
  const out = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i)
  return out
}

function decodeReaches(): StreamReach[] {
  const { west, south, cell } = highwoodStreams
  const data = new DataView(bytes(highwoodStreams.cells).buffer)
  let read = 0
  return highwoodStreams.reaches.map(([count, down, headAreaM2, outletAreaM2], index) => {
    const points = Array.from({ length: count }, (_, k) => {
      const at = (read + k) * bytesPerCell
      return { x: west + data.getUint16(at, true) * cell, z: south + data.getUint16(at + bytesPerCoordinate, true) * cell }
    })
    read += count
    return { index, points, down, headAreaM2, outletAreaM2 }
  })
}

export const streamReaches: readonly StreamReach[] = decodeReaches()

const basinRaster = bytes(highwoodStreams.basinRaster)

// The watershed a point drains to: 1 for the largest, 2 for the next and so on, 0 for the small
// coastal slopes between them, and undefined off the baked grid.
export function watershedAt({ x, z }: Point) {
  const { west, south, basinCellM, basinColumns, basinRows } = highwoodStreams
  const column = Math.round((x - west) / basinCellM), row = Math.round((z - south) / basinCellM)
  if (column < 0 || row < 0 || column >= basinColumns || row >= basinRows) return undefined
  return basinRaster[row * basinColumns + column]
}

export const watersheds = highwoodStreams.basins
