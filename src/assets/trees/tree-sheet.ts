import { atlas } from '../geometry/boughs.ts'
import { barkStudy } from '../geometry/stem-plate.ts'
import { paintBark } from './stem-plate.ts'
import { paintLeafPlate } from './leaf-plate.ts'

// Client only. Geometry and branch attachment data remain usable under Node.
export function drawTreeSheet(leaves: boolean) {
  const size = leaves ? atlas.columns * atlas.resolution : barkStudy.size
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  if (leaves) paintLeafPlate(context)
  else paintBark(context)
  return { canvas, context, size }
}
