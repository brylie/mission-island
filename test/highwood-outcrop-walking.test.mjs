import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rockBlockFacets, rockBlockLean } from '../src/granite-blocks.ts'
import { highwoodSolidTop } from '../src/highwood-solids.ts'
import { highwoodGraniteRocks } from '../src/highwood-outcrops.ts'
import { stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { walkingHeight } from '../src/terrain.ts'
import { jumpSpeed } from '../src/world.ts'

// A walker meets Highwood's granite through the real movement step: the drawn woolsack
// stops them at its side, and they can climb an outcrop by jumping from block to block.

const tick = 1 / 30
const approachM = 4
const arrivedM = 0.25
const walkTicks = 150
// How far short of the drawn rock a walker may stop: their probe radius plus a little gap.
const stopShortM = 0.6
const levelM = 0.01
const crossGrain = Math.PI / 2

function walker(point) {
  const player = { ...point, y: walkingHeight(point), heading: 0, grounded: true, onBed: false, swimming: false }
  return { player, verticalSpeed: 0 }
}

function walk(motion, goal, jumping) {
  for (let step = 0; step < walkTicks; step++) {
    const { player } = motion
    const dx = goal.x - player.x, dz = goal.z - player.z, length = Math.hypot(dx, dz)
    if (length < arrivedM) return
    if (jumping && player.grounded) {
      motion.verticalSpeed = jumpSpeed
      player.grounded = false
    }
    stepPlayerOnTerrain(motion, [], { x: dx / length, z: dz / length, spray: false, careful: false, sprint: false }, false, tick, () => -Infinity)
  }
}

// The drawn rock's nearest point to the walker, in plan, along the edges of the block's facets
// that stand above its base: the side between two points can bulge closer than either point.
function drawnGap(rock, index, point) {
  const slab = rock.slabs[index]
  const above = ([, y]) => y >= rock.ground + slab.base
  const toEdge = ([ax, , az], [bx, , bz]) => {
    const dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((point.x - ax) * dx + (point.z - az) * dz) / (dx * dx + dz * dz || 1)))
    return Math.hypot(point.x - ax - dx * t, point.z - az - dz * t)
  }
  let nearest = Infinity
  for (const { corners } of rockBlockFacets(rock, index)) {
    corners.forEach((corner, i) => {
      const next = corners[(i + 1) % corners.length]
      if (above(corner) && above(next)) nearest = Math.min(nearest, toEdge(corner, next))
    })
  }
  return nearest
}

// A two-block outcrop, low enough at its side to jump onto.
const outcrop = highwoodGraniteRocks().find((rock) => {
  if (rock.kind !== 'outcrop' || rock.slabs.length < 2 || rock.slabs[1].form !== 'block') return false
  const [foot] = rock.slabs, side = foot.heading + crossGrain
  const start = { x: rock.x + Math.cos(side) * approachM, z: rock.z + Math.sin(side) * approachM }
  return rock.ground + foot.height - walkingHeight(start) < 1
})

test('a walker stops at a woolsack\'s drawn side and climbs an outcrop block by block', () => {
  assert.ok(outcrop, 'a low two-block outcrop stands somewhere on Highwood')
  const [foot, upper] = outcrop.slabs, side = foot.heading + crossGrain
  const start = { x: outcrop.x + Math.cos(side) * approachM, z: outcrop.z + Math.sin(side) * approachM }
  const centre = { x: outcrop.x + foot.dx, z: outcrop.z + foot.dz }

  const blocked = walker(start)
  walk(blocked, centre, false)
  const gap = drawnGap(outcrop, 0, blocked.player)
  assert.ok(gap > 0 && gap < stopShortM, `stopped ${gap.toFixed(2)} m from the drawn rock`)

  const climber = walker(start)
  walk(climber, centre, true)
  walk(climber, { x: outcrop.x + upper.dx, z: outcrop.z + upper.dz }, true)
  // Let the last jump land.
  walk(climber, climber.player, false)
  for (let step = 0; step < walkTicks && !climber.player.grounded; step++) stepPlayerOnTerrain(climber, [], { x: 0, z: 0, spray: false, careful: false, sprint: false }, false, tick, () => -Infinity)
  // On top of the upper block, or of a higher one it climbed on to: within its top's lean of
  // the top's middle height.
  const tops = outcrop.slabs.map((slab, index) => {
    const { tiltU, tiltV } = rockBlockLean(outcrop, index)
    return { middle: outcrop.ground + slab.base + slab.height, lean: (slab.length * Math.abs(tiltU) + slab.width * Math.abs(tiltV)) / 2 + levelM }
  })
  const standing = climber.player.y
  assert.ok(tops.slice(1).some(({ middle, lean }) => Math.abs(standing - middle) < lean), `stands at ${standing.toFixed(2)}, not on a block from the second up`)
})

test('no woolsack\'s drawn top stands above the solid a walker stands on there', () => {
  let worst = -Infinity
  for (const rock of highwoodGraniteRocks()) {
    rock.slabs.forEach((slab, index) => {
      for (const { corners } of rockBlockFacets(rock, index)) {
        for (const [x, y, z] of corners) if (y > rock.ground + slab.base + slab.height / 2) worst = Math.max(worst, y - highwoodSolidTop({ x, z }, 0))
      }
    })
  }
  assert.ok(worst <= levelM, `a drawn top stands ${worst.toFixed(3)} m above its walking solid`)
})
