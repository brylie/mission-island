import test from 'node:test'
import assert from 'node:assert/strict'
import { offset } from '../src/world.ts'
import { groundHeight } from '../src/terrain.ts'
import { listeningPlaces } from '../src/worlds/starter/layout/wildlife.ts'
import { createPoseBlender, snapshotPose } from '../src/animals/animal-behavior.ts'
import { muzzle, roeStance } from '../src/animals/roe-stance.ts'
import { bankAngles } from '../src/animals/bank-angles.ts'
import { subdivide } from '../src/math/subdivision.ts'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { Scene } from '@babylonjs/core/scene.js'
import { animalModels, animalBehaviors } from '../src/animals/animal-catalog.ts'
import { animalSides, blendPose, clipPose, sideKey, footPosition } from '../src/animals/animal-pose.ts'
import { bindCoat } from '../src/animals/coat-mesh.ts'
import { coatSurface } from '../src/animals/coat-surface.ts'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'

// Use Babylon's linked bones and the same palette the vertex shader receives.
function make(id) {
  const model = animalModels[id]
  const engine = new NullEngine()
  const scene = new Scene(engine)
  const root = new TransformNode(id, scene)
  const nodes = new Map()
  for (const [name, joint] of Object.entries(model.joints)) {
    const parent = model.joints[joint.parent]
    for (const [side, sign] of joint.mirrored ? animalSides : [['', 1]]) {
      const key = side ? sideKey(name, side) : name
      const node = new TransformNode(key, scene)
      node.position.set(...joint.pivot)
      node.position.x *= sign
      node.parent = nodes.get(parent?.mirrored ? sideKey(joint.parent, side) : joint.parent) ?? root
      nodes.set(key, node)
    }
  }
  let mesh
  const m = {
    scene,
    surface(name, positions, indices) {
      mesh = new Mesh(name, scene)
      mesh.setVerticesData(VertexBuffer.PositionKind, positions)
      mesh.setIndices(indices)
      return mesh
    },
    shadows: { addShadowCaster() {} },
  }
  bindCoat(m, model, model.coat, nodes, root)
  const keys = [...nodes.keys()]
  const data = coatSurface(model, model.coat, keys)
  const { weights, bones, positions } = data
  const source = []
  for (let i = 0; i < positions.length / 3; i++) {
    source.push(keys[bones[i * 4]])
  }
  function frame(pose, at, skin) {
    for (const [name, rotation] of Object.entries(pose.joints)) {
      nodes.get(name).rotation.set(rotation.x, rotation.y, rotation.z)
    }
    const body = nodes.get('body')
    body.position.y = model.joints.body.pivot[1] + pose.lift
    body.rotation.x += pose.pitch
    body.rotation.z += pose.roll
    const skeleton = mesh.skeleton
    skeleton.prepare(true)
    const matrices = skeleton.getTransformMatrices(mesh)
    const low = {}
    const floor = at ? groundHeight(at) : 0
    for (let i = 0; i < source.length; i++) {
      const key = source[i]
      if (skin && !skin.has(i)) continue
      if (at && !key.includes('Foot')) continue
      const j = i * 3
      let level = 0, x = 0, z = 0
      for (let k = 0; k < 4; k++) {
        const influence = i * 4 + k
        const base = bones[influence] * 16
        const y = matrices[base + 1] * positions[j] + matrices[base + 5] * positions[j + 1] + matrices[base + 9] * positions[j + 2] + matrices[base + 13]
        level += weights[influence] * y
        if (!at && !skin) continue
        x += weights[influence] * (matrices[base] * positions[j] + matrices[base + 4] * positions[j + 1] + matrices[base + 8] * positions[j + 2] + matrices[base + 12])
        z += weights[influence] * (matrices[base + 2] * positions[j] + matrices[base + 6] * positions[j + 1] + matrices[base + 10] * positions[j + 2] + matrices[base + 14])
      }
      if (skin) skin.set(i, [x, level, z])
      if (at) level += floor - groundHeight(offset(at, x, z))
      low[key] = Math.min(low[key] ?? Infinity, level)
    }
    return low
  }
  return { frame, data, source, dispose() {
    root.dispose()
    assert.equal(scene.skeletons.length, 0)
    scene.dispose()
    engine.dispose()
  } }
}

for (const id of Object.keys(animalModels).filter((id) => animalModels[id].coat)) {
  test(id + ' has a continuous, oriented mantle with convex joint weights', (t) => {
    const { data, dispose } = make(id)
    t.after(dispose)
    const { positions, weights, colours, triangles } = data
    const count = positions.length / 3
    assert.ok(count < 6350)
    const edges = new Set()
    let volume = 0
    for (let i = 0; i < triangles.length; i += 3) {
      const face = triangles.slice(i, i + 3)
      const [[a, b, c], [d, e, f], [g, h, k]] = face.map((n) => positions.slice(n * 3, n * 3 + 3))
      volume += a * (e * k - f * h) + b * (f * g - d * k) + c * (d * h - e * g)
      for (let j = 0; j < 3; j++) edges.add(face[j] * count + face[(j + 1) % 3])
    }
    assert.ok(volume < 0, 'clockwise outward normals ' + volume)
    assert.equal(edges.size, triangles.length)
    for (const edge of edges) assert.ok(edges.has((edge % count) * count + Math.floor(edge / count)))
    assert.equal(count - edges.size / 2 + triangles.length / 3, 2)
    assert.ok(colours.every((c) => c >= 0 && c <= 1.08))
    for (let i = 0; i < weights.length; i += 4) {
      const active = weights.slice(i, i + 4)
      assert.ok(active.every((v) => v >= 0))
      assert.ok(Math.abs(active.reduce((sum, w) => sum + w, 0) - 1) < 1e-8)
    }
  })

  test(id + ' stands up and settles without folding its legs through the floor', (t) => {
    const { frame, dispose } = make(id)
    t.after(dispose)
    const states = animalBehaviors[id].states
    const resting = (states.resting ?? states.sheltering).clip
    for (const { clip } of Object.values(states)) {
      for (let i = 0; i <= 20; i++) {
        const pose = blendPose(id, clipPose(id, resting, i * 0.035), clipPose(id, clip, i * 0.035), i / 20)
        const lowest = Math.min(...Object.values(frame(pose)))
        assert.ok(lowest > -0.005, resting + ' to ' + clip + ' ' + lowest)
      }
    }
  })

  test(id + ' plants the visible pad without burying any of the coat in the studio floor', (t) => {
    const { frame, dispose } = make(id)
    t.after(dispose)
    for (const [name, clip] of Object.entries(animalBehaviors[id].clips)) {
      for (let i = 0; i < 48; i++) {
        const pose = clipPose(id, name, i * clip.cycleS / 48)
        const result = frame(pose)
        for (const [key, y] of Object.entries(result)) {
          assert.ok(y > -0.0025, name + ' ' + key + ' sinks ' + y)
          if (!key.includes('Foot')) continue
          const [leg, side] = key.split('Foot.')
          const foot = footPosition(id, leg, side, pose)
          if (Math.abs(foot.y) < 0.003) assert.ok(Math.abs(foot.y - y) < 0.0025, name + ' ' + key + ' floats ' + y)
        }
      }
    }
  })
}

test('the skinned sole also meets Westfell through a turn', (t) => {
  const { frame, dispose } = make('roe-deer')
  t.after(dispose)
  const [west] = listeningPlaces
  for (const name of ['watch', 'graze', 'alert', 'walk', 'bound']) {
    for (let i = 0; i < 150; i++) {
      const at = { x: west.x + Math.sin(i) * 5, z: west.z + Math.cos(i) * 5, heading: i * 0.29 }
      const sample = () => clipPose('roe-deer', name, i * 0.063)
      const original = sample()
      const pose = roeStance(sample(), at, groundHeight, Number(name !== 'walk' && name !== 'bound'))
      const result = frame(pose, at)
      for (const [key, y] of Object.entries(result)) {
        const [leg, side] = key.split('Foot.')
        if (footPosition('roe-deer', leg, side, original).y < 0.013) assert.ok(Math.abs(y) < 0.005, name + ' ' + key + ' ' + y)
      }
    }
  }
})

test('cross slope and lengthwise fall use the same local axes as the rig', () => {
  const at = { x: 1, z: 2 }
  const bank = (point) => 0.21 * point.x - 0.37 * point.z
  for (const heading of [0, Math.PI / 2, Math.PI, 5]) {
    const { pitch, roll } = bankAngles(at, heading, bank)
    const y = bank(at)
    assert.ok(Math.abs(bank(offset({ ...at, heading }, 0, 1)) - y + Math.tan(pitch)) < 1e-8)
    assert.ok(Math.abs(bank(offset({ ...at, heading }, 1, 0)) - y - Math.tan(roll) / Math.cos(pitch)) < 1e-8)
  }
})

test('symmetric controls stay symmetric through subdivision and open seams fail early', () => {
  const cage = [[1, 1, 1], [1, -1, -1], [-1, -1, 1], [-1, 1, -1]]
  const faces = [[0, 1, 2], [1, 0, 3], [0, 2, 3], [2, 1, 3]]
  const { rows } = subdivide(cage, faces)
  for (const vertex of rows.slice(0, 4)) {
    for (const value of vertex) assert.ok(Math.abs(Math.abs(value) - Math.abs(rows[0][0])) < 1e-10)
  }
  assert.throws(() => subdivide(cage, faces.slice(1)), /two faces/)
})

// The pivot-to-head distance can stay constant while an interpolated
// coat collapses. Track opposing painted vertices on the actual skin.
function deerContours(data, source) {
  const section = animalModels['roe-deer'].coat.spine
  const neck = section.slice(16, 24)
  const looking = []
  function locate(y, z, bone) {
    let best = Infinity, at
    for (let j = 0; j < data.positions.length; j += 3) {
      if (typeof bone === 'string' && bone !== source[j / 3]) continue
      const [a, b, c] = data.positions.slice(j, j + 3)
      const miss = Math.hypot(a, b - y - animalModels['roe-deer'].joints.body.pivot[1], c - z)
      if (miss < best) {
        best = miss
        at = j / 3
      }
    }
    looking.push(at)
    return at
  }
  const rings = neck.map(([y, z, , depth, pitch, bone]) => {
    const dy = depth * Math.cos(pitch), dz = depth * Math.sin(pitch)
    return [locate(y + dy, z - dz, bone), locate(y - dy, z + dz, bone)]
  })
  assert.equal(new Set(looking).size, looking.length)
  return rings
}

test('the muzzle sweeps smoothly through a quiet dip while the ruff keeps its depth and length and the hooves stay planted', (t) => {
  const { frame, data, source, dispose } = make('roe-deer')
  t.after(dispose)
  const rings = deerContours(data, source)
  const [west] = listeningPlaces
  const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2)
  const length = (points) => points.slice(1).reduce((sum, p, i) => sum + gap(p, points[i]), 0)
  function check(name, value, low, high) {
    assert.ok(value >= low && value <= high, name + ' ' + value)
  }
  for (let k = -1; k < 10; k++) {
    const at = { x: west.x + 3 * Math.sin(k), z: west.z + 4 * Math.cos(k), heading: k }
    const terrain = k < 0 ? () => 0 : groundHeight
    let nose, initial, feet
    const sample = createPoseBlender('roe-deer')
    for (let j = 36; j <= 330; j++) {
      const t = j / 60
      const down = t >= 1 && t < 4
      const pose = roeStance(sample(down ? 'grazing' : 'watching', t, 0), at, terrain)
      const n = muzzle(pose)
      const air = n.y + terrain(at) - terrain(offset(at, 0, n.z))
      check('height', air, 0.02, down && t > 2.2 ? 0.09 : 1.7)
      if (nose) check('step', Math.hypot(nose.z - n.z, nose.y - n.y), 0, 0.053)
      nose = n
      const contact = animalSides.flatMap(([side]) => ['fore', 'hind'].map((leg) => footPosition('roe-deer', leg, side, pose).z))
      feet ??= contact
      check('slide', gap(contact, feet), 0, 0.001)
      if (j % 6) continue
      const skin = new Map(rings.flat().map((i) => [i, null]))
      frame(pose, undefined, skin)
      const bands = rings.map(([a, b]) => [skin.get(a), skin.get(b)])
      const centres = bands.map(([a, b]) => mid(a, b))
      const depths = bands.map(([a, b]) => gap(a, b))
      const span = length(centres)
      initial ??= { span, depths }
      check('length', span / initial.span, 0.96, 1.04)
      for (const [i, depth] of depths.entries()) check('depth' + i, depth / initial.depths[i], 0.89, 1.08)
    }
  }
})

test('a sudden departure interrupts the slower browse from its current posture', () => {
  const sample = createPoseBlender('roe-deer')
  sample('watching', 0)
  sample('grazing', 2)
  const before = sample('grazing', 2.56)
  const during = sample('fleeing', 2.56)
  assert.ok(Math.abs(before.joints.neck.x - during.joints.neck.x) < 0.001)
  assert.ok(sample('fleeing', 2.8).speed > 0)
  assert.deepEqual(sample('fleeing', 3.03), clipPose('roe-deer', 'bound', 3.03))
})

test('the last stride finishes before the buck reaches the grass', () => {
  const snapshot = { state: 'grazing', previous: 'walking', sinceS: 0.6, x: 0, z: 0, heading: 0 }
  const pose = snapshotPose('roe-deer', snapshot, 4)
  const target = clipPose('roe-deer', 'graze', 4)
  assert.equal(pose.speed, 0)
  assert.ok(pose.joints.neck.x < target.joints.neck.x)
  assert.ok(pose.joints.neck.x > clipPose('roe-deer', 'walk', 4).joints.neck.x)
  for (const [side] of animalSides) {
    for (const leg of ['fore', 'hind']) {
      const placed = footPosition('roe-deer', leg, side, pose)
      const mark = footPosition('roe-deer', leg, side, target)
      assert.ok(Math.hypot(placed.y - mark.y, placed.z - mark.z) < 1e-8)
    }
  }
})
