import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { Craft, Mailboat, PennyPost } from '../penny-post'
import { groundHeight } from '../terrain'
import { crewHomes, distance, type Point } from '../world'
import { quarterTurnRadians } from '../math/angles'
import { fittings as a } from './geometry/penny-fitting'
import { fittings, packet, twoSided, joiners } from './penny-fitting'
import { assembly } from './garden-room'
import { proofPlate, woodcut } from './woodcut'
import { gathering } from './geometry/green-life'
import { printRoom } from './geometry/print-room'
import { plankHull } from './clinker'
import { lanternWater as pond } from './geometry/lantern-site'
import { penny as p, printShop as f } from './geometry/penny-post'
import { coastalDetails } from './geometry/coastal-architecture'
import { windowGarden } from './geometry/rooms'
import { starterHouseModel } from './geometry/starter-house'
import { loft } from './geometry/boat-loft'

const both = [-1, 1]
const half = 0.5
const { stand: s, outlet: g, woodcut: t } = f

function colours(m: MeshFactory, root: TransformNode, cloth: number) {
  const { trim, dye } = loft.flags[cloth] ?? loft.flags[0]
  // Hang from the mast so the cloth also reads end-on from the jetty.
  for (const [x, size, color] of [[f.flagX, f.flag, dye], [f.barX, f.bar, trim]] as const) {
    const run = x - f.mastX
    const [width, height, depth] = size
    m.box(f.mastX + run * Math.cos(f.wind), f.flagY, -run * Math.sin(f.wind), width, height, depth, color, root).rotation.y = f.wind
  }
}

export function carvePenny(m: MeshFactory, root: TransformNode, kind: Craft | 'wreck', cloth = 0) {
  plankHull(m, root, f.hull, f.lap)
  fittings(m, root)
  m.box(0, f.railY, 0, ...f.rail, m.paintSurface('wood', a.old), root)
  packet(m, root)
  if (kind === 'wreck') {
    twoSided(m, root, 'Torn corner', a.torn, f.sail)
    m.cylinder(f.mastX, f.snapY, 0, ...f.splinter, f.sides, f.varnish, root).rotation.z = f.snapped
    return
  }
  m.cylinder(f.mastX, f.mastY, 0, ...f.mast, f.sides, f.varnish, root)
  m.box(f.rudderX, 0, 0, ...f.rudder, f.varnish, root).rotation.z = f.rake
  if (kind === 'wood') {
    colours(m, root, cloth)
    m.box(f.rudderX, 0, 0, ...a.blade, f.paint, root)
  }
  else {
    m.box(f.sparX, f.sparY, 0, ...f.spar, f.plank, root)
    twoSided(m, root, 'Kit’s sail', [f.mastX, f.head, 0, f.clewX, f.sparY, 0, f.mastX, f.sparY, 0], f.sail)
    m.box(f.patchX, f.patchY, 0, ...f.patch, f.rust, root).rotation.z = f.patchTilt
  }
}

function pennyModel(m: MeshFactory, kind: Craft | 'wreck', cloth = 0) {
  return assembly(m, 'Penny · ' + kind, (root) => carvePenny(m, root, kind, cloth))
}

function workStand(m: MeshFactory, east: boolean) {
  const at = east ? p.loom : p.cradle
  const root = assembly(m, east ? 'Sail loft' : 'Keel blocks', (node) => {
    joiners(m, node, east)
    for (const x of both) for (const z of both) m.box(x * s.x, s.legY, z * s.z, ...s.leg, f.varnish, node)
    for (const z of a.bench.planks) m.box(0, s.topY, z, ...s.top, m.paintSurface('wood', f.varnish), node)
    const sign = east ? 1 : -1
    m.box(s.x * sign, s.uprightY, -s.z, ...s.head, f.varnish, node)
    m.box(s.tailX * sign, s.tailY, -s.z, ...s.tail, east ? f.sail : f.rust, node)
    m.box(s.hemX * sign, s.tailY, -s.z, ...s.hem, east ? f.rust : f.bright, node)
    if (east) {
      m.cylinder(s.rollX, s.rollY, 0, ...s.coil, f.sides, f.sail, node).rotation.x = quarterTurnRadians
      m.box(0, s.clothY, 0, ...s.cloth, f.paint, node)
      m.box(0, s.foldY, -s.apron, ...s.fold, f.paint, node)
    }
    else {
      for (const end of both) m.box(0, s.firstY, end * s.offset, ...s.billet, f.cord, node)
      m.box(s.offset, s.secondY, 0, ...s.billet, f.plank, node).rotation.y = s.drift
    }
  })
  root.position.set(at.x, groundHeight(at), at.z)
  return root
}

function race(m: MeshFactory) {
  const root = assembly(m, 'Leaf screen', (node) => {
    for (const side of both) {
      m.box(0, g.grateY, side * g.barZ, ...g.rim, f.rust, node)
      m.box(side * g.width, g.railY, 0, ...g.strap, f.iron, node)
    }
    for (let i = 0; i < g.bars; i++) m.box((i - (g.bars - 1) * half) * g.step, g.grateY, 0, ...g.part, f.iron, node)
  })
  const drift = assembly(m, 'Storm wrack', (node) => {
    for (const [x, y, z, length, tilt] of g.twigs) m.box(x, y + g.grateY, z, length, g.stick, g.stick, f.varnish, node).rotation.y = tilt
  })
  root.position.set(pond.grate.x, pond.level, pond.grate.z)
  drift.position.copyFrom(root.position)
  const wreck = pennyModel(m, 'wreck')
  wreck.position.set(p.broken.x, groundHeight(p.broken) + f.wreckY, p.broken.z)
  wreck.rotation.z = f.list
  return { root, drift, wreck }
}

function proofs(m: MeshFactory) {
  let printed: boolean | undefined, sheets: TransformNode[] = []
  let plate: ReturnType<typeof proofPlate> | undefined
  return (camera: Point, story?: PennyPost) => {
    const sail = story?.repair?.kind === 'sail'
    if (story?.print !== undefined && sail !== printed) {
      printed = sail
      for (const sheet of sheets) sheet.dispose()
      plate?.dispose(false, true)
      const block = proofPlate(m, sail)
      plate = block
      sheets = crewHomes.map(({ chest, building }) => {
        const sheet = woodcut(m, block)
        const box = building.frontage === 'blue' && coastalDetails.windowBox
        const height = box ? building.h * starterHouseModel.windows.heightRatio - box.y : t.y
        const relief = box ? box.setback + box.depth * half + windowGarden.rim : 0
        const front = building.z - building.d * half
        if (box) {
          const depth = windowGarden.rim
          m.box(0, 0, (t.frame[2] + depth) * half, t.mount, box.h * half, depth, f.varnish, sheet)
        }
        sheet.position.set(chest.x + t.x, height, front - relief - t.frame[2] * half)
        return sheet
      })
      const proof = woodcut(m, block)
      const { stall } = gathering
      const { printed: hook } = printRoom
      proof.position.set(stall.x + hook.x, groundHeight(stall) + hook.y, stall.z + hook.z)
      proof.rotation.z = hook.slant
      sheets.push(proof)
    }
    for (const sheet of sheets) sheet.setEnabled(story?.print !== undefined && distance(camera, sheet.position) < f.reach)
  }
}

export function poolPost(m: MeshFactory) {
  const print = proofs(m)
  let slip: ReturnType<typeof race> | undefined, stands: TransformNode[] = []
  let model: TransformNode | undefined, key = ''
  return (camera: Point, time: number, story?: PennyPost, boat?: Mailboat, cloth = 0) => {
    print(camera, story)
    const close = distance(camera, pond) < f.reach
    if (!slip && !close) return
    if (!slip) {
      slip = race(m)
      stands = [workStand(m, false), workStand(m, true)]
    }
    for (const stand of stands) stand.setEnabled(close)
    slip.root.setEnabled(close)
    slip.wreck.setEnabled(close && story?.found === undefined)
    slip.drift.setEnabled(close && story?.found === undefined)
    const kind = story?.repair?.kind
    if (!close || !kind) {
      model?.setEnabled(false)
      return
    }
    if (!model || key !== kind + cloth) {
      model?.dispose()
      model = pennyModel(m, kind, cloth)
      key = kind + cloth
    }
    model.setEnabled(true)
    const spot = boat ?? p.start
    model.position.set(spot.x, pond.level + f.bob * Math.cos(time * f.rate), spot.z)
    model.rotation.y = (boat?.heading ?? Math.PI) + quarterTurnRadians
    model.rotation.x = f.roll * Math.sin(time * f.rollRate)
  }
}
