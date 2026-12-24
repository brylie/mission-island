import { flowerLayer } from './yard-lens'
import { stitchFor } from './sitting'
import { openingAt } from './sailbloom'
import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { MeshFactory } from './island-meshes'
import { yard } from './assets/geometry/yard'
import { patios, plotCentre, type Plot } from './garden-sites'
import { patioMark } from './assets/cottage-patio'
import type { GreenLife } from './green-life'
import { homeware as h } from './assets/geometry/yard-ware'
import { furnishing } from './assets/yard-ware'
import { patches, type contactMaterial } from './assets/contact-shade'
import { arrangements, catalogue, flatWeave, storage, type Design, type Garden } from './yard'
import { crewHomes, distance, type Point } from './world'
import { walkingHeight } from './terrain'
import { nightLighting } from './weather'

const half = 0.5
const reach = 95
const transition = 1.4
const { contact, light } = h
const lampMaterial = Color3.FromHexString(light.warmth)
type Shades = ReturnType<typeof contactMaterial>
function make(m: MeshFactory, shade: Shades, d: Design, flowers: Garden['flowers'], mark: ReturnType<typeof stitchFor>) {
  const prop = furnishing(m, d.id, d.paint, flowers, mark)
  const [width, , depth] = catalogue(d.id)!.size
  const soft = patches()
  const top = flatWeave(d.id) ? contact.lift * half : contact.lift
  soft.add(0, top, 0, width * half - contact.inset, depth * half - contact.inset, contact)
  soft.draw(m, shade, 'Shade under ' + d.id).parent = prop.root
  if (d.id !== 'petals' && !flatWeave(d.id)) for (const mesh of prop.root.getChildMeshes()) mesh.layerMask &= ~flowerLayer
  return { ...prop, colour: d.colour, page: flowers?.page, mark }
}

// Only build pieces actually in the yard. A dragged piece keeps its mesh
// between mouse events. The other player still sees the last agreed layout.
function plotView(m: MeshFactory, shade: Shades, plot: Plot) {
  const centre = plotCentre(plot)
  const mark = plot.home === undefined ? undefined : patioMark(m, patios[plot.home])
  const stock = new Map<string, ReturnType<typeof make>>()
  let progress = 1
  let selection: Design | undefined
  let stored: ReturnType<typeof storage>
  let garden: Garden | undefined
  let set: Design[] = []
  function release(piece: ReturnType<typeof make>) {
    for (const mesh of piece.root.getChildMeshes()) m.shadows.removeShadowCaster(mesh, false)
    piece.root.dispose()
  }
  function display(d: Design, hour: number, time: number) {
    const old = stock.get(d.id)
    const flowers = d.id === 'petals' ? garden?.flowers : undefined
    const mark = stitchFor(garden?.patch, d.id)
    const reuse = old && old.colour === d.colour && old.page === flowers?.page
      && mark?.bloom === old.mark?.bloom && mark?.side === old.mark?.side
    if (old && !reuse) release(old)
    const piece = reuse ? old : make(m, shade, d, flowers, mark)
    if (piece !== old) stock.set(d.id, piece)
    piece.root.setEnabled(true)
    piece.root.position.set(d.x, walkingHeight(d), d.z)
    piece.root.rotation.y = d.heading
    piece.tick(time, nightLighting(hour), progress)
  }
  function refresh(life: GreenLife | undefined, now: number) {
    const current = storage(life, plot.home)
    garden = plot.home === undefined ? life?.garden : undefined
    if (plot.home !== undefined) mark?.(!!life?.rooms[plot.home].patio?.painted)
    progress = openingAt(garden?.flowers, now)
    if (current !== stored) {
      stored = current
      set = arrangements(current, plot)
    }
  }
  function update(life: GreenLife | undefined, eye: Point, hour: number, time: number, now = 0) {
    refresh(life, now)
    const gap = distance(eye, centre)
    if (gap > reach || (!selection && !set.length)) {
      for (const piece of stock.values()) piece.root.setEnabled(false)
      return
    }
    let glow: Design | undefined
    for (const [id, piece] of stock) {
      if (id !== selection?.id && !set.some((p) => p.id === id)) {
        release(piece)
        stock.delete(id)
      }
    }
    for (const p of set) {
      if (p.id === selection?.id) continue
      display(p, hour, time)
      if (p.id === 'glow') glow = p
    }
    if (selection) display(selection, hour, time)
    if (selection?.id === 'glow') glow = selection
    return glow
  }
  return {
    update,
    preview: (d?: Design) => { selection = d?.home === plot.home ? d : undefined },
  }
}

// A single point source can warm the nearest arrangement. Keep the glass on
// every other lamp lit, including when a flashlight needs the last light slot.
export function yardView(m: MeshFactory, shade: Shades) {
  paintBox(m)
  const views = [yard, ...patios].map((plot) => plotView(m, shade, plot))
  const lamp = new PointLight('Kit’s porch light', Vector3.Zero(), m.scene)
  lamp.diffuse = lampMaterial
  lamp.range = light.span
  lamp.shadowEnabled = false
  lamp.renderPriority = -1
  lamp.setEnabled(false)
  function update(life: GreenLife | undefined, eye: Point, hour: number, time: number, now = 0, reserved = false) {
    let nearest: Design | undefined
    let gap: number = light.fade
    let next = Math.min(...crewHomes.map(({ chest }) => distance(eye, chest)))
    for (const view of views) {
      const glow = view.update(life, eye, hour, time, now)
      if (!glow || reserved) continue
      const range = distance(eye, glow)
      if (range < gap) {
        next = Math.min(gap, next)
        gap = range
        nearest = glow
      }
      else next = Math.min(next, range)
    }
    const power = nightLighting(hour) * Math.max(0, Math.min(1, (light.fade - gap) / light.tail, (next - gap) / transition))
    if (nearest) lamp.position.set(nearest.x, walkingHeight(nearest) + h.lathe.bulb, nearest.z)
    lamp.intensity = power * light.value
    const active = Boolean(nearest && power)
    if (lamp.isEnabled() !== active) lamp.setEnabled(active)
    return active
  }
  return {
    update,
    preview: (d?: Design) => views.forEach((v) => void v.preview(d)),
  }
}

function paintBox(m: MeshFactory) {
  const { x, z } = yard.invitation
  const a = h.tin
  m.box(x, a.y, z, ...a.base, h.ink, undefined, false)
  const lid = m.box(x, a.lid, z + a.back, ...a.cover, h.trim, undefined, false)
  lid.rotation.x = a.pitch
  for (const [i, colour] of yard.colours.entries()) {
    const centre = x + a.gap * (i - Math.floor(yard.colours.length * half))
    m.cylinder(centre, a.rim, z, ...a.can, a.sides, h.cream, undefined, false)
    m.cylinder(centre, a.surface, z, ...a.paint, a.sides, colour.paint, undefined, false)
  }
}
