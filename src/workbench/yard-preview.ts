import { newBook, sails } from '../sailbloom'
import { table } from '../assets/recipes/yard-preview'
import { yard } from '../assets/geometry/yard'
import { arrangements, catalogue, fits, layout, snap, type Garden } from '../yard'
import type { Values } from './subject'

export function previewYard(values: Values) {
  const item = catalogue(values.yardPiece)
  if (!item) return { garden: undefined, label: undefined }
  const centre = { x: yard.west + Number(values.column) * yard.unit, z: yard.south + Number(values.row) * yard.unit }
  const at = snap(item, centre, { turn: Number(values.face), colour: Number(values.fabric) })
  const focus = layout(item, at)
  const pieces = values.laid ? table.pieces.filter((piece) => piece.id !== item.id) : []
  const open = fits(focus, arrangements({ pieces }))
  const label = open ? item.name + ' · ' + focus.paint.label : 'This spot is full · showing the piece alone'
  const garden: Garden = { pieces: [...(open ? pieces : []), { id: item.id, by: 0, version: 1, at }] }
  const chosen = sails[Number(values.sail)]
  if (chosen) garden.flowers = { ...newBook(), show: chosen.id, page: chosen.id }
  return { garden, label }
}
