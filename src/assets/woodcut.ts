import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { printShop } from './geometry/penny-post'
import { printBlock as b } from './geometry/print-block'
import { joinery } from './geometry/starter-house'
import { assembly } from './garden-room'

const half = 0.5
const across = [-1, 1]
const t = printShop.woodcut

type Outline = readonly (readonly number[])[]
function ink(ctx: CanvasRenderingContext2D, sail: boolean) {
  function mark(points: Outline, dye: string, line = false) {
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    if (line) {
      ctx.strokeStyle = dye
      ctx.lineWidth = b.brush
      ctx.stroke()
    }
    else {
      ctx.fillStyle = dye
      ctx.fill()
    }
  }
  ctx.fillStyle = b.paper
  ctx.fillRect(0, 0, b.width, b.height)
  ctx.save()
  ctx.beginPath()
  ctx.rect(b.rim, b.rim, b.width - b.rim / half, b.height - b.rim / half)
  ctx.clip()
  ctx.fillStyle = b.sky
  ctx.fillRect(0, 0, b.width, b.horizon)
  ctx.fillStyle = b.sun
  ctx.beginPath()
  ctx.arc(...b.light, 0, Math.PI / half)
  ctx.fill()
  for (const [x, y] of b.rays) {
    const tilt = Math.atan2(y - b.light[1], x - b.light[0])
    mark([[x, y], [x + b.scar * Math.cos(tilt), y + b.scar * Math.sin(tilt)]], b.sun, true)
  }
  mark(b.ridge, b.mist)
  mark(b.far, b.water)
  for (const [x, y] of b.trees) {
    const height = b.horizon - y
    for (const side of across) mark(b.crown.map(([s, h]) => [x + s * height * b.pineWidth * side, y + h * height]).concat([[x, b.horizon]]), b.sea)
  }
  for (const [x, y] of b.scudding) mark([[x - b.wing, y - b.brush], [x, y + b.brush], [x + b.wing, y - b.brush]], b.shade, true)
  ctx.fillStyle = b.sea
  ctx.fillRect(0, b.horizon, b.width, b.height)
  ctx.fillStyle = b.shade
  ctx.fillRect(...b.mast)
  mark(b.hull, b.paper)
  mark(b.repair, sail ? b.shade : b.sun)
  mark(sail ? b.sail : b.pennant, b.sun)
  if (sail) mark(b.patch, b.paper)
  for (const [x, y, w] of b.foam) {
    mark([[x, y], [x + w * b.chop, y + b.heightOfWave], [x + w, y], [x + w - b.curl, y + b.heightOfWave], [x + b.curl, y + b.curl]], b.mist)
  }
  mark(b.stamp, b.sun)
  mark(b.cross, b.gull, true)
  const random = seededRandom(b.seed)
  ctx.globalAlpha = b.opacity
  for (let i = 0; i < b.grain; i++) {
    ctx.fillStyle = i % across.length ? b.paper : b.shade
    ctx.fillRect(random() * b.width, random() * b.height, random() * b.grainWidth, 1)
  }
  ctx.restore()
}

// One impression on the proof at the stall and on both cottage copies.
export function proofPlate(m: MeshFactory, sail: boolean) {
  const name = sail ? 'The patched sail' : 'The scarlet keel'
  const material = new StandardMaterial(name, m.scene)
  const plate = new DynamicTexture(name, { width: b.width, height: b.height }, m.scene, true)
  ink(plate.getContext() as CanvasRenderingContext2D, sail)
  plate.update()
  material.diffuseTexture = plate
  material.specularColor.setAll(0)
  return material
}

export function woodcut(m: MeshFactory, plate: StandardMaterial) {
  const w = t.paper[0] * half, h = t.paper[1] * half
  const z = -t.paper[2] * half - b.relief
  return assembly(m, 'The first voyage', (root) => {
    m.box(0, 0, 0, ...t.frame, printShop.varnish, root)
    m.box(0, 0, 0, ...t.paper, printShop.paint, root)
    m.surface('Kit’s print', [-w, -h, z, w, -h, z, w, h, z, -w, h, z], [...joinery.signIndices], plate, root, [0, 0, 1, 0, 1, 1, 0, 1])
  })
}
