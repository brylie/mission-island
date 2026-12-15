import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import type { Snapshot } from '../protocol'
import type { WildlifeFrame } from '../wildlife'
import { windAt } from '../island-wind'
import { distance } from '../world'
import { schoolCloth as c, vane as v } from './geometry/windfish'
import { rope } from './boat-loft'
import { assembly } from './garden-room'

const half = 0.5
const xyz = 3
const both = [1, -1]

// Cut both faces from the same bowed grid. The swallow tail has its own
// notch, the big canvas has a row of painted scales along its foot.
function scaleMark(i: number, j: number) {
  const { start, gap, line, blot, size, speck, raise, splash } = c.motif
  if (j < start - speck || j > c.columns - start + speck) return false
  if ((j === blot + speck && i === line + speck) || (j === blot - speck && i === line + raise)) return true
  const centre = Math.round(j / gap) * gap
  return Math.hypot(j - centre, i - (centre === blot ? splash : line)) < size
}

function sheet(m: MeshFactory, root: TransformNode, flag: boolean) {
  const pos: number[] = [], faces: number[] = [], colors: number[] = []
  const rows = flag ? c.fork : c.rows
  const across = flag ? v.pennant.segments : c.columns
  const linen = Color3.FromHexString(v.milk)
  const red = Color3.FromHexString(v.scarlet)
  const hem = Color3.FromHexString(v.repair)
  for (const sign of both) {
    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      for (let j = 0; j <= across; j++) {
        const s = j / across
        const k = pos.length / xyz
        const arch = Math.sin(s * Math.PI)
        const height = t * c.hoist
        if (flag) {
          const length = i === 1 ? c.notch : 1
          pos.push(-v.pennant.length * length * s, (t - half) * c.strip * (1 - s * c.narrow) + v.pennant.angle * s, arch * c.turn)
        }
        else {
          const width = (1 - t) * c.span + t * c.peak
          pos.push(-width * s, height + c.rake * s, arch * width * c.bow)
        }
        const dye = flag ? j === 1 ? linen : red : i < c.edge ? scaleMark(i, j) ? linen : hem : i >= rows - c.cap ? red : linen
        const fold = 1 - c.fold * Math.cos(c.wave * s + t)
        colors.push(dye.r * fold, dye.g * fold, dye.b * fold, 1)
        if (!i || !j) continue
        const l = k - across - 1
        if (sign > 0) faces.push(k - 1, k, l, l, l - 1, k - 1)
        else faces.push(k - 1, l, k, l, k - 1, l - 1)
      }
    }
  }
  const mesh = m.surface('School sailcloth', pos, faces, '#ffffff', root)
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  return mesh
}

export function pennon(m: MeshFactory, cork: TransformNode, height: number = v.pennant.height, scale = 1) {
  const p = v.pennant
  const flag = sheet(m, cork, true)
  flag.position.y = height - half * c.strip * scale
  flag.scaling.setAll(scale)
  return (time: number, clock: number, yaw = 0) => {
    const { heading, strength } = windAt(clock)
    flag.rotation.y = heading + half * Math.PI - yaw + Math.sin(time * p.twist) * c.flap * strength
    flag.rotation.z = Math.sin(time * p.rate) * p.ripple
    flag.scaling.z = scale * (1 + half * Math.cos(time * p.rate))
  }
}

function rig(m: MeshFactory, boat: TransformNode) {
  const leg = assembly(m, 'Lent from Seabrook School', (post) => {
    m.cylinder(0, half * c.height, 0, c.tip, c.core, c.height, c.round, c.pine, post)
    for (const y of c.hoops) m.cylinder(0, y, 0, c.cuff, c.cuff, c.wrap, c.round, v.brass, post)
    m.sphere(0, c.height, 0, c.cuff, c.cuff, c.cuff, v.repair, post)
  })
  leg.parent = boat
  leg.position.set(c.x, c.y, c.z)
  const spar = new TransformNode('Reef', m.scene)
  spar.parent = leg
  spar.position.y = c.foot
  const sail = sheet(m, spar, false)
  const stay = rope(m, spar, c.pine, c.rod)
  stay(Vector3.Zero(), new Vector3(-c.span, c.rake, 0))
  const line = rope(m, spar, v.scales, c.halyard)
  const head = new Vector3()
  const tack = new Vector3(-c.span, c.rake, 0)
  const flag = pennon(m, leg, c.height, c.mini)
  let amount: number = c.closed
  function draw(frame: WildlifeFrame, full: boolean, still: boolean, clock: number) {
    const target = full ? 1 : c.closed
    const step = frame.delta * c.speed
    amount = still ? target : Math.max(amount - step, Math.min(amount + step, target))
    sail.scaling.y = amount
    sail.scaling.z = amount * (1 + c.luff * Math.sin(c.speed * frame.time))
    sail.rotation.z = (amount - 1) * c.bind
    spar.rotation.y = c.angle + c.turn * Math.sin(frame.time * c.light)
    head.y = c.hoist * amount
    line(head, tack)
    flag(frame.time, clock, boat.rotation.y)
  }
  return { leg, draw }
}

export function schoolSail(m: MeshFactory, boat: TransformNode) {
  let dress: ReturnType<typeof rig> | undefined
  return (frame: WildlifeFrame, snapshot?: Snapshot) => {
    const granted = snapshot ? snapshot.greenLife?.windfish?.told !== undefined : frame.schoolSail
    const near = Boolean(granted && distance(frame.camera, boat.position) < v.reach)
    dress?.leg.setEnabled(near)
    if (!near) return
    dress ??= rig(m, boat)
    dress.draw(frame, snapshot?.canvasUp ?? true, !snapshot, snapshot?.islandTime ?? frame.time)
  }
}
