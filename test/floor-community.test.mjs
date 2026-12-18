import test from 'node:test'
import assert from 'node:assert/strict'
import { fallenWillow } from '../src/assets/willow-fall.ts'
import { sitePropGeometry } from '../src/assets/geometry/site-props.ts'
import { meadowPatch, grazePatch } from '../src/assets/hollow-meadow.ts'
import { blades, juniperFern, sampleUnderstoryBlade } from '../src/assets/understory.ts'
import { seededRandom } from '../src/seeded-random.ts'
import { grassFocus, grassRadius, grassSpray, instance, visibleBlades } from '../src/assets/grass-spray.ts'
import { herbs } from '../src/assets/ground-herbs.ts'
import { groundLayer as g } from '../src/assets/geometry/ground-layer.ts'
import { canGrow, plantRows, groundCommunity, turfCover } from '../src/assets/floor-community.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { groundHeight } from '../src/terrain.ts'
import { roadKinds } from '../src/assets/geometry/road-kinds.ts'
import { footpaths, roads, walkways } from '../src/routes.ts'
import { roadClearance, roadFormation } from '../src/roads.ts'
import { waterAt } from '../src/lantern-water.ts'
import { millPath, millStep, millVerge } from '../src/mill-path.ts'
import { millDoor } from '../src/mill-hall.ts'
import { farmPlots } from '../src/farm.ts'
import { grounds } from '../src/assets/geometry/recreation.ts'
import { buildings } from '../src/world.ts'

function surface({ positions: v, indices, normals, colors }, front = false) {
  const count = v.length / 3
  assert.ok(colors.length === count * 4)
  assert.ok(indices.length > 0 && indices.length % 3 === 0)
  assert.ok(colors.every(Number.isFinite) && v.every(Number.isFinite))
  const area = (a, b, c, i) => {
    const p = (i + 1) % 3, q = (i + 2) % 3
    return (v[a + p] - v[b + p]) * (v[c + q] - v[b + q]) - (v[a + q] - v[b + q]) * (v[c + p] - v[b + p])
  }
  for (let k = 0; k < indices.length; k += 3) {
    const [a, b, c] = indices.slice(k, k + 3).map((i) => i * 3)
    const n = [0, 1, 2].map((i) => area(a, b, c, i))
    assert.ok(Math.hypot(...n) > 1e-10, 'collapsed triangle ' + k / 3)
    if (front)assert.ok(n.reduce((sum, w, i) => sum + w * (normals[a + i] + normals[b + i] + normals[c + i]), 0) > 0, 'inverted face ' + k / 3)
  }
}

test('split willow ends, bark, shelves and limb face out and stay on the old crossing', () => {
  const { trunk } = sitePropGeometry.log
  for (const [x, z] of [[44.5, 106], [-55, 81], [0, 0], [1, 1]]) {
    const data = fallenWillow('#867262', x, z)
    surface(data, true)
    const xs = data.positions.filter((_, k) => k % 3 === 0)
    const ys = data.positions.filter((_, k) => k % 3 === 1)
    assert.ok(Math.max(...xs) <= trunk.size[2] / 2 && Math.min(...xs) >= -trunk.size[2] / 2)
    assert.ok(Math.min(...ys) < 0 && Math.max(...ys) < 0.72)
    assert.ok(data.indices.length / 3 < 9000)
  }
})

test('browsing shortens each clover shoot about its buried stem on sloping terrain', () => {
  const bank = (x, z) => 0.22 * x - 0.18 * z
  const p = meadowPatch(false, 123, bank)
  const out = new Float32Array(p.data.positions.length)
  for (const size of [0.28, 0.5, 0.91, 1]) {
    grazePatch(p, size, out)
    let from = 0
    for (const { base, end } of p.stems) {
      assert.ok(base[1] < bank(base[0], base[2]))
      for (let j = from; j < end; j++) {
        const origin = base[j % 3]
        assert.ok(Math.abs((p.data.positions[j] - origin) * size - (out[j] - origin)) < 1e-6)
      }
      from = end
    }
  }
  surface(p.data)
  surface(meadowPatch(true, 123, bank).data)
})

test('the droplet source lands on the same curved fern tip as the player sees', () => {
  const out = blades()
  const origin = { x: 0, y: -0.025, z: 0 }
  const tip = sampleUnderstoryBlade(out, juniperFern, origin, Math.PI, 0, 1, seededRandom(juniperFern.seed))
  surface(out)
  let d = Infinity
  for (let k = 0; k < out.positions.length; k += 3) {
    d = Math.min(d, Math.hypot(...tip.map((v, i) => out.positions[k + i] - v)))
    assert.deepEqual(out.roots.slice(k, k + 3), [origin.x, origin.y, origin.z])
  }
  assert.ok(d < 0.003)
  assert.ok(tip[1] > 0.2 && tip[1] < juniperFern.height)
})

test('meadow roots avoid the full courts, tilled plots, cottage floors and walked mill approach', () => {
  for (const box of Object.values(grounds)) {
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
      assert.equal(canGrow({ x: box.x + (i / 10 - 0.5) * box.w, z: box.z + (j / 10 - 0.5) * box.d }), false)
    }
  }
  for (const place of [...farmPlots, ...buildings])assert.equal(canGrow(place), false)
  for (let i = 0; i <= 400; i++) {
    const p = millStep(i / 20)
    assert.equal(millVerge(p), 0)
    assert.equal(canGrow(p), false)
    assert.ok(canOccupyGround(p, 0.38, groundHeight(p)))
  }
  assert.deepEqual(millPath[0], millDoor)
  assert.ok(roadClearance(millPath.at(-1)) < 0)
})

test('the path index keeps edges clear between samples and across tile boundaries', () => {
  for (const { points, width } of [...footpaths, ...walkways, ...roads.map((points) => ({ points, width: roadKinds.paved.width + roadKinds.paved.shoulderWidth * 2 }))]) {
    points.slice(1).forEach((b, i) => {
      const a = points[i]
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
      if (!length) return
      for (let d = 0; d < length; d += g.span / 2) {
        for (const edge of [-0.499, 0, 0.499]) {
          const x = a.x + (dx * d + dz * edge * width) / length
          const z = a.z + (dz * d - dx * edge * width) / length
          assert.equal(canGrow({ x, z }), false)
        }
      }
    })
  }
})

const sampleFloor = (...args) => Array.from(plantRows(...args))

test('ground sampling stays local and identical through a tile unload or different accent draw', () => {
  const tuft = grassSpray()
  surface({ positions: tuft.pos, indices: tuft.indices, colors: tuft.rgb })
  assert.ok(tuft.indices.length / 3 <= 45)
  for (const [column, row] of [[-98, 52], [-7, 10], [-59, 37], [-66, 36], [4, 2]]) {
    const patch = herbs(), matrices = [], colors = [], repeated = []
    sampleFloor(column, row, (p, random) => {
      assert.ok(p.x >= column * g.span && p.x < (column + 1) * g.span)
      assert.ok(p.z >= row * g.span && p.z < (row + 1) * g.span)
      assert.ok(p.y >= waterAt(p) && p.y === groundHeight(p))
      assert.ok(p.height > 0 && p.height < 1)
      instance(matrices, colors, p)
      patch.add(p, random)
    })
    sampleFloor(column + 1, row, () => {})
    sampleFloor(column, row, (p) => instance(repeated, [], p))
    assert.deepEqual(repeated, matrices)
    const changed = []
    sampleFloor(column, row, (p) => instance(changed, [], p), g.seed + 1)
    if (matrices.length) assert.notDeepEqual(changed, matrices)
    assert.ok(matrices.length <= g.across ** 2 * 16 && matrices.length === colors.length * 4)
    assert.ok(patch.indices.length / 3 < 9000)
    surface({ positions: patch.pos, indices: patch.indices, colors: patch.rgb })
  }
})

test('Low keeps the long tips with fewer roots and one bend per blade', () => {
  const fan = grassSpray(true)
  surface({ positions: fan.pos, indices: fan.indices, colors: fan.rgb })
  assert.equal(fan.count, 5)
  assert.equal(fan.indices.length / 3, 15)
  assert.equal(fan.pos.length / 3, 25)
  assert.ok(g.lightFan.across ** 2 <= 576)
  for (let i = 0; i < fan.indices.length; i++) {
    assert.equal(fan.rgb[fan.indices[i] * 4 + 3], g.bladeReach[Math.floor(i / fan.indicesPerBlade)])
  }
  const scatter = () => {
    const roots = []
    sampleFloor(-3, 3, (p) => roots.push([p.x, p.z]), g.seed, true)
    return roots
  }
  const roots = scatter()
  assert.ok(roots.length > 0 && roots.length <= g.lightFan.across ** 2)
  assert.deepEqual(scatter(), roots)
})

test('the distant turf wash crosses the pasture and open slope but leaves paved and flooded vertices bare', () => {
  const cover = (p) => turfCover(p, groundHeight(p), roadFormation(p))
  for (const p of [{ x: 12, z: -4 }, { x: -22, z: 25 }, { x: -95, z: 210 }]) {
    assert.equal(cover(p), 1)
    assert.equal(turfCover(p, waterAt(p), Infinity), 0)
    assert.equal(turfCover(p, groundHeight(p), 0), 0)
    assert.equal(turfCover(p, groundHeight(p), g.gutter), 0)
    assert.equal(turfCover(p, groundHeight(p), g.gutter + 0.001), 1)
  }
  for (const p of [...Object.values(grounds), ...farmPlots, ...buildings, millStep(2)]) assert.equal(cover(p), 0)
})

test('same shore changes from scrub to wet-margin greens and thins on steep rock', () => {
  const p = { x: -432, z: 244 }
  const water = groundCommunity(p, 4, 0.1, 0.25)
  const scrub = groundCommunity(p, 4, 0.1, 2)
  const rock = groundCommunity(p, 4, 1.3, 2)
  assert.equal(water.wet, true)
  assert.equal(scrub.wet, false)
  assert.ok(water.growth > scrub.growth && scrub.growth > rock.growth)
  assert.ok(rock.abundance < scrub.abundance)
})

test('tufts leave both rounded shoulders clear where Ferry Green meets High Street', () => {
  for (const mouth of [34, 58]) {
    for (let i = -40; i <= 40; ++i) {
      for (let j = -40; j <= 40; ++j) {
        const point = { x: 64 + i / 5, z: mouth + j / 5 }
        if (roadFormation(point) <= 0.16) assert.equal(canGrow(point), false, JSON.stringify(point))
      }
    }
  }
})

test('turning the trailing camera keeps the grass ahead and the walker in the low tier', () => {
  const feet = { x: -71, z: 92 }
  for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const eye = { x: feet.x - x * 5.62, z: feet.z - z * 5.62 }
    const focus = grassFocus(eye, { x: x * 0.95, z: z * 0.95 })
    const ahead = (focus.x - feet.x) * x + (focus.z - feet.z) * z
    assert.ok(ahead > 0 && ahead < g.low / 2)
    assert.deepEqual(grassFocus(eye, { x: 0, z: 0 }), eye)
  }
})

test('the first incoming tile is beyond every blade fade even on a tile boundary', () => {
  const { indices, rgb } = grassSpray()
  const stride = indices.length / g.bladeReach.length
  for (const range of [g.low, g.range]) {
    const incoming = grassRadius(range) * g.span - g.rootMargin
    assert.ok(incoming >= range)
    assert.equal(visibleBlades(incoming, range), 0)
    assert.equal(visibleBlades(0, range), g.bladeReach.length)
    assert.ok(visibleBlades(0.9 * range, range) < g.bladeReach.length / 2)
    for (let d = 0; d < range; d += 0.25) {
      // The draw may omit only complete blades already hidden by the shader.
      const end = visibleBlades(d, range) * stride
      for (const [i, v] of indices.entries()) assert.equal(rgb[v * 4 + 3] * range > d, i < end)
    }
  }
})

test('root angle staggers the fade while keeping the longest blades well ahead on Low', () => {
  const tint = []
  const root = { x: 0, y: 1, z: 0, dx: 0.6, dz: 0.1, width: 0.3, height: 0.4, hue: [1, 1, 1] }
  for (const angle of [-Math.PI / 2, Math.PI / 2]) instance([], tint, { ...root, angle })
  assert.equal(tint[3], 1)
  assert.ok(tint[7] < tint[3] && tint[7] * g.low >= 12)
})
