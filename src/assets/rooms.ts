import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Scene } from '@babylonjs/core/scene'
import { seededRandom } from '../seeded-random'
import { householdPaper as p } from './geometry/rooms'

const { tile, lamp, rail, shelf, studio: c, valance: v, stiles } = p
const half = p.align
const circle = Math.PI + Math.PI
const pair = 2
type Paper = CanvasRenderingContext2D
type Hue = string | CanvasGradient

function disc(ctx: Paper, colour: Hue, x: number, y: number, a: number, b = a, tilt = 0) {
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.ellipse(x, y, a, b, tilt, 0, circle)
  ctx.fill()
}

function path(ctx: Paper, points: readonly number[]) {
  ctx.beginPath()
  for (let k = 0; k < points.length; k += pair) ctx.lineTo(points[k], points[k + 1])
}

function paper(ctx: Paper, lit: boolean, subject: number) {
  const lampX = lamp.x[subject % pair]
  const tones = lit ? p.oil : p.sea
  const glow = ctx.createRadialGradient(lampX, lamp.y, 0, lampX, lamp.y, lamp.r)
  for (const [i, tone] of [...tones].reverse().entries()) glow.addColorStop(i / (tones.length - 1), tone)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, tile, tile)
  ctx.fillStyle = v.cast
  ctx.fillRect(0, rail.base, tile, tile - rail.base)
  if (!(p.motifs.pendants as readonly number[]).includes(subject)) return
  ctx.fillStyle = lit ? c.depth : c.noon
  ctx.fillRect(lampX - lamp.wire * half, 0, lamp.wire, lamp.top)
  disc(ctx, lit ? c.paper : c.fill, lampX, lamp.top + lamp.glass, lamp.glass)
  path(ctx, [lampX - lamp.cap, lamp.top, lampX + lamp.cap, lamp.top, lampX + lamp.lip, lamp.top + lamp.glass, lampX - lamp.lip, lamp.top + lamp.glass])
  ctx.fillStyle = lit ? c.pigment : c.noon
  ctx.fill()
  ctx.fillStyle = lit ? c.pin : c.fill
  ctx.fillRect(lampX - lamp.lip, lamp.top + lamp.glass, lamp.lip + lamp.lip, lamp.wire)
  if (!lit) return
  const y = lamp.top + lamp.cap
  const bloom = ctx.createRadialGradient(lampX, y, 0, lampX, y, lamp.lip + lamp.cap)
  bloom.addColorStop(0, '#fffde6c8')
  bloom.addColorStop(1, '#ffcb4100')
  disc(ctx, bloom, lampX, y, lamp.lip + lamp.cap)
}

function ledge(ctx: Paper, x: number, y: number, width: number) {
  ctx.fillStyle = v.cast
  ctx.fillRect(x, y, width, rail.shadow)
  ctx.fillStyle = c.ink
  ctx.fillRect(x, y, width, rail.thickness)
}

function books(ctx: Paper, first: number, base: number, colour: number) {
  let x = first
  const rng = seededRandom(colour + base)
  for (const [i, width] of shelf.books.entries()) {
    const h = shelf.h - shelf.skew * rng()
    ctx.fillStyle = shelf.tones[(i + colour) % shelf.tones.length]
    ctx.fillRect(x, base - h, width, h)
    if (i % pair) {
      ctx.fillStyle = c.glow
      path(ctx, [x + width - shelf.band, base - h, x + width, base - h, x + width, base - h + shelf.band])
      ctx.fill()
    }
    ctx.fillStyle = c.glow
    ctx.fillRect(x + shelf.gap, base - h + shelf.band, width - shelf.foil, shelf.foil)
    ctx.fillStyle = v.cast
    ctx.fillRect(x, base - h, shelf.gap, h)
    x += width
  }
  ledge(ctx, x - rail.width - rail.drop, base, rail.width + rail.drop + rail.drop)
}

function seascape(ctx: Paper, lit: boolean) {
  const b = p.harbour
  ctx.fillStyle = lit ? c.glow : c.fill
  ctx.fillRect(...b.frame)
  ctx.fillStyle = b.shore
  ctx.fillRect(...b.water)
  ctx.lineWidth = b.trim
  ctx.strokeStyle = c.ink
  ctx.strokeRect(...b.frame)
  ctx.lineWidth = b.trim * half
  path(ctx, b.mast)
  ctx.stroke()
  for (const [points, dye] of [[b.sail, c.paper], [b.jib, c.pigment], [b.boat, c.ink]] as const) {
    ctx.fillStyle = dye
    path(ctx, points)
    ctx.fill()
  }
}

function flowers(ctx: Paper, lit: boolean) {
  const { vase, mouth, rim, stems, petal, stem, leaf, bend, nod } = p.sill
  const [x0, y0] = vase
  ctx.strokeStyle = '#32473e'
  ctx.lineWidth = stem
  for (const [x, y, direction] of stems) {
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.quadraticCurveTo(x0, y + bend, x, y)
    ctx.stroke()
    disc(ctx, '#3c5943', x, y + bend, leaf, petal * half, direction * nod)
    disc(ctx, direction > 0 ? c.pigment : c.paper, x, y, petal)
    disc(ctx, c.pin, x, y, stem)
  }
  const clay = lit ? c.depth : '#336575'
  ctx.fillStyle = clay
  ctx.fillRect(...mouth)
  ledge(ctx, 0, y0 + vase[3] - stem, rail.width + bend)
  disc(ctx, clay, ...vase)
  ctx.fillStyle = c.pin
  ctx.fillRect(...rim)
}

function oilskin(ctx: Paper, lit: boolean) {
  const { coat, arms, seam, studs, rail, hook, patch, flap } = p.rain
  ctx.fillStyle = c.ink
  ctx.fillRect(...rail)
  ctx.strokeStyle = c.ink
  ctx.lineWidth = p.rain.wire
  path(ctx, hook)
  ctx.stroke()
  ctx.fillStyle = lit ? c.pigment : c.depth
  path(ctx, arms)
  ctx.fill()
  ctx.fillStyle = lit ? c.pin : p.rain.yellow
  path(ctx, coat)
  ctx.fill()
  ctx.fillStyle = v.cast
  ctx.fillRect(...seam)
  ctx.fillRect(...patch)
  ctx.fillStyle = c.glow
  path(ctx, flap)
  ctx.fill()
  for (const y of studs) disc(ctx, c.ink, seam[0], y, p.rain.wire)
}

function stillLife(ctx: Paper, lit: boolean, subject: number) {
  const { cup, foot, radius, lip, handle } = p.sill
  const [x, y, width, h] = cup
  const { ledges, gardens, harbour } = p.motifs
  if ((ledges as readonly number[]).includes(subject)) {
    const origin = subject === ledges[0] ? tile - rail.width : 0
    for (const top of [rail.upper, rail.y, rail.shelf]) books(ctx, origin, top, subject + top)
    if (origin) return
  }
  else if ((harbour as readonly number[]).includes(subject)) seascape(ctx, lit)
  else if (!(gardens as readonly number[]).includes(subject)) books(ctx, 0, rail.y, subject)
  if ((gardens as readonly number[]).includes(subject)) flowers(ctx, lit)
  if ((p.motifs.oilskins as readonly number[]).includes(subject)) oilskin(ctx, lit)
  if (!(p.motifs.cups as readonly number[]).includes(subject)) return
  ctx.strokeStyle = c.ink
  ctx.lineWidth = lip
  ctx.beginPath()
  ctx.arc(...handle, 0, circle)
  ctx.stroke()
  ctx.fillStyle = lit ? c.depth : c.noon
  ctx.beginPath()
  ctx.roundRect(x, y, width, h, [0, 0, radius, radius])
  ctx.fill()
  ctx.fillRect(x + foot, y + h, width - lip - foot, foot)
  ctx.fillStyle = c.pin
  ctx.fillRect(x, y + lip, width, foot)
  ledge(ctx, x - lip - lip, rail.shelf, rail.width + lip)
}

function curtain(ctx: Paper, width: number, dye: string, draw: number) {
  const pin = width * draw
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(width, 0)
  ctx.bezierCurveTo(width, v.middle, pin, v.middle, pin, v.knot)
  ctx.quadraticCurveTo(pin, v.fringe, width, tile)
  ctx.lineTo(0, tile)
  ctx.closePath()
  ctx.clip()
  ctx.fillStyle = dye
  ctx.fillRect(0, 0, width, tile)
  for (let x = 0; x < width; x += v.fold) {
    ctx.lineWidth = v.trim
    ctx.strokeStyle = v.shadow
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x, v.middle, x * draw, v.middle, x * draw, v.knot)
    ctx.quadraticCurveTo(x * draw, v.fringe, x, tile)
    ctx.stroke()
    ctx.strokeStyle = v.light
    ctx.lineWidth = v.weave
    ctx.stroke()
  }
  ctx.fillStyle = c.pin
  ctx.fillRect(0, v.knot, width, v.trim)
  ctx.restore()
  disc(ctx, c.pin, pin, v.knot + v.trim, v.rail, v.tassel)
}

function linen(ctx: Paper, index: number, lit: boolean) {
  const width = v.widths[index]
  ctx.globalAlpha = lit ? v.lit : v.unlit
  curtain(ctx, width, v.colours[index], v.lining)
  if (!(v.unlined as readonly number[]).includes(index)) {
    ctx.save()
    ctx.translate(tile, 0)
    ctx.scale(-1, 1)
    curtain(ctx, width * v.side, v.colours[index], v.lining)
    ctx.restore()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = c.ink
  ctx.fillRect(0, v.peg, tile, v.rail)
  ctx.fillStyle = v.edge
  ctx.fillRect(0, v.peg, tile, 1)
}

function vignette(ctx: Paper, seed: number) {
  const rng = seededRandom(seed)
  for (const dx of [0, 1]) {
    const fade = ctx.createLinearGradient(0, 0, tile * dx, tile * (1 - dx))
    fade.addColorStop(0, stiles.edge)
    fade.addColorStop(stiles.top, stiles.clear)
    fade.addColorStop(stiles.base, stiles.clear)
    fade.addColorStop(1, stiles.edge)
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, tile, tile)
  }
  for (let k = 0; k < stiles.grain; k++) {
    ctx.fillStyle = k % pair ? stiles.hue : stiles.shade
    ctx.fillRect(tile * rng(), tile * rng(), stiles.fibre * rng(), 1)
  }
}

const cache = new WeakMap<Scene, Map<boolean, StandardMaterial>>()

export function interior(scene: Scene, lit: boolean) {
  const palette = cache.get(scene) ?? new Map<boolean, StandardMaterial>()
  const existing = palette.get(lit)
  if (existing) return existing
  const name = lit ? 'Rooms · supper' : 'Rooms · reflection'
  const material = new StandardMaterial(name, scene)
  const size = tile * p.columns
  const texture = new DynamicTexture(name, { width: size, height: size }, scene, true)
  const ctx = texture.getContext() as Paper
  const count = v.widths.length
  for (let k = 0; k < count * p.panels; k++) {
    ctx.save()
    ctx.translate(tile * (k % p.columns), tile * Math.floor(k / p.columns))
    ctx.beginPath()
    ctx.rect(0, 0, tile, tile)
    ctx.clip()
    const index = k % count
    if (k < count) {
      paper(ctx, lit, index)
      stillLife(ctx, lit, index)
      vignette(ctx, index)
    }
    else linen(ctx, index, lit)
    ctx.restore()
  }
  texture.hasAlpha = true
  texture.update()
  material.specularColor.setAll(0)
  material.diffuseTexture = texture
  material.useAlphaFromDiffuseTexture = true
  material.diffuseColor.setAll(lit ? 0 : stiles.dull)
  material.emissiveColor.setAll(lit ? 1 : stiles.darkness)
  material.transparencyMode = StandardMaterial.MATERIAL_ALPHATEST
  cache.set(scene, palette.set(lit, material))
  return material
}
