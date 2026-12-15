import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { fold, foldArt as f } from './geometry/sky-fold'
import { lanternPrint as p } from './geometry/lantern-print'

const half = 0.5
const { width, height } = p.size
const outline = new Map<string, Path2D>()
function line(path: string) {
  if (!outline.has(path)) outline.set(path, new Path2D(path))
  return outline.get(path)!
}

function mountains(c: CanvasRenderingContext2D, opened: boolean, dawn: boolean) {
  c.fillStyle = f.sheet
  c.fillRect(0, 0, width, height)
  c.globalAlpha = opened ? p.shadow : p.thin
  if (opened) {
    c.fillStyle = dawn ? p.amber : f.linen
    c.beginPath()
    c.arc(...p.sun, 0, Math.PI + Math.PI)
    c.fill()
  }
  c.fillStyle = p.faint
  c.fill(line(p.range))
  c.fillStyle = p.ridge
  c.fill(line(p.woods))
  c.fillStyle = p.coast
  for (const [x, y, scale] of p.grove) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.fill(line(p.pine))
    c.restore()
  }
  if (dawn) c.fill(line(p.flock))
  c.fillStyle = opened ? f.iron : p.thread
  c.fill(line(p.water))
  c.strokeStyle = f.linen
  c.lineWidth = p.trim
  c.stroke(line(p.waves))
  c.globalAlpha = 1
}

function lamp(c: CanvasRenderingContext2D, x: number, y: number, colour: string) {
  const halo = c.createRadialGradient(x, y, 0, x, y, p.tyre)
  halo.addColorStop(0, colour)
  halo.addColorStop(1, colour + '00')
  c.fillStyle = halo
  c.fillRect(0, 0, width, height)
}

function stamps(c: CanvasRenderingContext2D, hull: number, mast: number, hands: (number | null)[]) {
  const a = hull * p.drop, b = mast * p.lean
  const [x, y] = p.wick
  c.globalCompositeOperation = 'screen'
  lamp(c, x, y + a, p.amber)
  lamp(c, x + b, y, p.teal)
  c.globalCompositeOperation = 'source-over'
  c.save()
  c.translate(0, a)
  c.fillStyle = p.tar
  c.fill(line(p.boat))
  c.fillStyle = p.dye[hands[0] ?? 0]
  c.fill(line(p.gold))
  c.restore()
  c.save()
  c.translate(b, 0)
  c.fillStyle = p.tar
  c.fill(line(p.sail))
  c.fillStyle = p.dye[hands[1] ?? 1]
  c.fill(line(p.pennant))
  c.fill(line(p.high))
  c.restore()
}

function seams(c: CanvasRenderingContext2D) {
  c.save()
  c.lineWidth = p.trace
  c.setLineDash([...p.stitch])
  c.strokeStyle = p.thread
  c.globalAlpha = p.reflect
  c.stroke(line(p.hem))
  c.globalAlpha = p.grain
  c.fillStyle = f.ink
  for (let x = 0; x < width; x += p.tile) c.fillRect(x, 0, 1, height)
  for (let y = 0; y < height; y += p.tile) c.fillRect(0, y, width, 1)
  c.restore()
}

// Redraw only on visible changes. The seam and the old print stay on
// the sail when both lamps turn. Their two pool centres move with the dies.
export function sailingShadow(m: MeshFactory, root: TransformNode) {
  const cloth = new DynamicTexture('The long crossing', { ...p.size }, m.scene, true)
  const c = cloth.getContext() as CanvasRenderingContext2D
  const film = new StandardMaterial('Waxed sail', m.scene)
  film.diffuseTexture = cloth
  film.specularColor.setAll(0)
  const { x, y, w, h } = fold.screen
  const u = w * half, v = h * half
  m.surface('Night crossing', [x, y - v, -u, x, y - v, u, x, y + v, u, x, y + v, -u], [...p.surface], film, root, [...p.corners])
  let last = ''
  return (hull: number, mast: number, hands: (number | null)[], joined: boolean, dawn: boolean, dark: number) => {
    film.emissiveColor.setAll(p.dawn + p.dusk * dark)
    const key = [Math.round(hull * p.steps), Math.round(mast * p.steps), ...hands, joined, dawn].join('/')
    if (last === key) return
    last = key
    mountains(c, joined, dawn)
    stamps(c, hull, mast, hands)
    seams(c)
    cloth.update()
  }
}
