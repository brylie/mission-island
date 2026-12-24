import { newBook, sails } from '../sailbloom.ts'
import { firstGreen } from '../green-life.ts'
import { plotFor } from '../garden-sites.ts'
import { patioPreview, table } from '../assets/recipes/yard-preview.ts'
import { arrangements, fits, layout, shelfFor, snap, type Garden } from '../yard.ts'
import { layoutProblem } from '../yard-space.ts'
import type { Values } from './subject'

export function previewYard(values: Values) {
  if (!values.yardPiece) return {}
  const home = values.cottage === undefined ? undefined : Number(values.cottage)
  const plot = plotFor(home)
  if (!plot) return {}
  const item = shelfFor(plot).find((p) => p.id === values.yardPiece)
  if (!item) return {}
  const centre = { x: plot.west + Number(values.column) * plot.unit, z: plot.south + Number(values.row) * plot.unit }
  const at = snap(item, centre, { turn: Number(values.face), colour: Number(values.fabric) }, plot)
  const focus = layout(item, at, plot)
  const setting = home === undefined ? table : patioPreview
  const pieces = values.laid ? setting.pieces.filter((piece) => piece.id !== item.id) : []
  const placed = arrangements({ pieces }, plot)
  const problem = fits(focus, placed) ? layoutProblem([...placed, focus], plot) : 'This spot is full'
  const label = problem ? problem + ' · Showing the piece alone' : item.name + ' · ' + focus.paint.label
  const garden: Garden = { pieces: [...(problem ? [] : pieces), { id: item.id, by: home ?? 0, version: 1, at }] }
  const life = firstGreen()
  if (home !== undefined) {
    // Both homes share one example layout. Attribute the whole arrangement
    // to the chosen owner, including the other pieces set out for visitors.
    garden.pieces = garden.pieces.map((piece) => ({ ...piece, by: home }))
    const lampDay = garden.pieces.some((piece) => piece.id === 'glow') ? 0 : undefined
    life.rooms[home].patio = { pieces: garden.pieces, painted: values.painted ? true : undefined, lampDay }
    return { garden, label, life, home, painted: !!values.painted }
  }
  const chosen = sails[Number(values.sail)]
  if (chosen) garden.flowers = { ...newBook(), show: chosen.id, page: chosen.id }
  life.garden = garden
  return { garden, label, life }
}
