import { Body, Box, Vec3, type World } from 'cannon-es'
import { campArt } from '../assets/geometry/bivouac.ts'
import { margins, platforms } from '../assets/geometry/curiosity.ts'
import { windBirds } from '../assets/geometry/wind-birds.ts'
import { wharf } from '../assets/geometry/strand-walk.ts'
import { atWalk, houseStart, type Walk } from '../curiosity-sites.ts'
import { groundHeight } from '../terrain.ts'

const half = 0.5
const across = 2

// A carried box can be put down or thrown anywhere, even outside the
// camera's streamed area. Put the upper face exactly under the boots.
export function addWalkColliders(world: World) {
  const { house, landing, camp } = platforms
  function block(site: Walk, x: number, z: number, top: number, width: number, depth: number, thickness: number, tilt = 0) {
    const at = atWalk(site, [x, z])
    const r = thickness * half
    const body = new Body({
      position: new Vec3(at.x + r * Math.sin(tilt), top - r * Math.cos(tilt), at.z),
      shape: new Box(new Vec3(width * half, r, depth * half)),
    })
    if (tilt) body.quaternion.setFromEuler(0, 0, tilt)
    world.addBody(body)
  }

  const { rail, theatre } = windBirds
  const base = groundHeight(atWalk('birds'))
  block('birds', 0, 0, base + rail.height + rail.thick * half, rail.width, rail.depth, rail.thick)
  block('birds', 0, 0, base + theatre.y + theatre.height * half, theatre.width, rail.depth, theatre.height)
  for (const { x } of windBirds.hands) {
    block('birds', x, 0, base + rail.height, rail.post, rail.post, rail.height + rail.bury)
  }
  const width = house.right - house.left, depth = house.side * across
  block('house', 0, 0, house.level, width, depth, house.depth)
  const rise = house.level - groundHeight(houseStart)
  const run = house.left - house.foot
  const incline = Math.atan2(rise, run)
  const midX = (house.foot + house.left) * half, midY = house.level - rise * half
  const length = Math.hypot(run, rise)
  block('house', midX, 0, midY, length, house.path * across, house.depth, incline)
  for (const [x, z, radius] of [house.trunk, house.fork]) {
    block('house', x, z, house.level + margins.tree, radius * across, radius * across, margins.tree)
  }
  for (const side of [-1, 1]) {
    const edge = (house.side + house.path) * half
    block('house', 0, side * house.side, house.level + house.rail, width, house.railWidth, house.rail)
    block('house', house.left, side * edge, house.level + house.rail, house.railWidth, house.side - house.path, house.rail)
    block('house', midX, side * house.path, midY + house.rail, length, house.railWidth, house.rail, incline)
    block('camp', 0, side * camp.side, camp.level + camp.eaves, camp.right - camp.left, camp.wall, camp.eaves)
  }
  block('house', house.right, 0, house.level + house.rail, house.railWidth, depth, house.rail)
  block('camp', camp.left, 0, camp.level + camp.eaves, camp.wall, across * camp.side, camp.eaves)
  block('camp', 0, 0, camp.level, camp.right - camp.left, across * camp.side, campArt.runner)
  block('camp', (camp.porch + camp.right) * half, 0, camp.level - camp.drop, camp.porch - camp.right, across * camp.side, across * campArt.joint)
  block('landing', 0, (landing.north + landing.south) * half, landing.level, across * landing.half, landing.north - landing.south, wharf.plank)
  for (const [x, z, y] of landing.posts) {
    const height = y - groundHeight(atWalk('landing', [x, z])) + wharf.sink
    if (height > 0) block('landing', x, z, y, across * margins.pier, across * margins.pier, height)
  }
}
