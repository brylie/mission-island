// The eye of the first flower is a landing surface. Keep it closed from
// below as well. A radial fold makes neighbouring petals overlap at the base.
import { leafTiles } from '../geometry/boughs.ts'
import { brush } from '../geometry/returning-light.ts'
import { addPad, leafUV, normalize, type MeshData, type Rgb, type Vec3 } from './tree-mesh.ts'
import { blendColor, shade } from './tree-kit.ts'

const { cup, bank, ink } = brush
const half = 0.5
const across = 2
const stride = 3
const tau = Math.PI + Math.PI
const solid = leafUV(leafTiles.solid, half, half)
interface Lobe {
  span: Vec3
  tint: Rgb
  angle: number
  lift: number
  edges?: number
  fold?: number
  vein?: number
}

export function lobe(mesh: MeshData, origin: Vec3, shape: Lobe) {
  const { span, tint, angle, lift, edges, fold = 0, vein = 0 } = shape
  const start = mesh.positions.length
  const c = Math.cos(angle), s = Math.sin(angle)
  // Use the ordinary crown topology, with the solid part of its atlas.
  addPad(mesh, {
    center: [0, 0, 0],
    radius: span,
    segments: edges ?? cup.lobes,
    rings: edges ? 1 : cup.smooth,
    flatten: 0,
    jitter: () => 0,
    color: (h) => shade(tint, cup.shade + (1 - cup.shade) * (1 + h)),
  })
  for (let k = start; k < mesh.positions.length; k += stride) {
    const x = mesh.positions[k], y = mesh.positions[k + 1], z = mesh.positions[k + across]
    const t = half + half * x / span[0]
    const u = z / span[across]
    const rise = t * (lift + fold * (1 - t)) + vein * u * u
    mesh.positions[k] = origin[0] + c * x - s * z
    mesh.positions[k + 1] = origin[1] + y + rise
    mesh.positions[k + across] = origin[across] + s * x + c * z
    const ny = mesh.normals[k + 1]
    const nx = mesh.normals[k] - ny * (lift + fold * (1 - across * t)) * half / span[0]
    const nz = mesh.normals[k + across] - ny * across * vein * u / span[across]
    const normal = normalize([c * nx - s * nz, ny, s * nx + c * nz])
    mesh.normals[k] = normal[0]
    mesh.normals[k + 1] = normal[1]
    mesh.normals[k + across] = normal[across]
    const v = k / stride * across
    mesh.uvs[v] = solid[0]
    mesh.uvs[v + 1] = solid[1]
  }
}

export function blossom(mesh: MeshData, tip: Vec3, colour: Rgb, angle: number, open: boolean, main: boolean) {
  const local = (a: number, d: number, y: number): Vec3 => [tip[0] + Math.cos(a) * d, tip[1] + y, tip[across] + Math.sin(a) * d]
  const rose = colour === ink.pink
  const radius = (open ? bank.open : bank.bud * (rose ? cup.budRim : 1)) * (main ? 1 : cup.spring + cup.ripple * Math.sin(angle))
  for (let j = 0; j < bank.petals; j++) {
    const turn = angle + tau * j / bank.petals
    const wave = Math.sin(turn * cup.salt)
    const a = turn + wave * cup.turn
    const size = radius * (1 + wave * bank.ripple)
    const edge = open ? bank.curl + wave * cup.flounce : bank.petal * (rose ? 1 : cup.soft)
    const tint = blendColor(colour, rose ? cup.blush : cup.apricot, half + wave * half)
    lobe(mesh, local(a, size * cup.overlap, 0), {
      angle: a,
      span: [size * cup.soft, cup.rim, size * cup.overlap],
      lift: edge,
      vein: cup.crease,
      tint,
      fold: open ? -bank.curl : bank.petal,
      edges: main ? undefined : cup.lobes,
    })
  }
  // Three green tips cradle the corolla. The stamen heads are confined
  // to the flower a visitor actually uses and share the same draw.
  for (let i = 0; i < cup.teeth; i++) {
    const a = angle + tau * i / cup.teeth
    lobe(mesh, local(a, cup.side, -cup.drop), {
      angle: a,
      span: [cup.tip * half, cup.side, cup.side],
      tint: ink.young,
      edges: cup.small,
      lift: cup.drop,
    })
  }
  lobe(mesh, local(angle, 0, cup.raised), {
    angle,
    span: [bank.eye, cup.pocket, bank.eye],
    tint: open ? ink.honey : cup.peach,
    lift: 0,
  })
  if (!main || !open) return
  for (let i = 0; i < cup.sprinkle; i++) {
    const a = angle + tau * i / cup.sprinkle
    const h = cup.centre + cup.grain * Math.sin(a)
    const grain = local(a, cup.spindle, h)
    lobe(mesh, grain, { angle: a, span: [cup.grain, cup.rim, cup.grain], tint: cup.apricot, edges: cup.small, lift: 0 })
  }
}
