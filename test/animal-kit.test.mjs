import assert from 'node:assert/strict'
import { test } from 'node:test'
import { animalBehaviors, animalModels } from '../src/animals/animal-catalog.ts'
import { animalReferences } from '../src/assets/geometry/animal-references.ts'
import { readReference } from '../src/workbench/reference-link.ts'
import { biomeAnimalStates } from '../src/biome-animal-states.ts'
import { animalKitReview } from '../src/assets/recipes/workbench-wildlife-studies.ts'
import { dominantHabitat, highwoodHabitatAt } from '../src/worlds/starter/highwood-habitat.ts'
import { groundHeight } from '../src/terrain.ts'
import { clearOfEarthworks } from '../src/worlds/starter/highwood-clearings.ts'
import { highwoodHabitatIds } from '../src/worlds/starter/layout/highwood-habitats.ts'
import { createAnimalRun, createPoseBlender, createSpeedMeter, snapshotPose } from '../src/animals/animal-behavior.ts'
import { animalSides, clipPose, clipSpeed, footPosition, sideKey } from '../src/animals/animal-pose.ts'

const ids = Object.keys(animalModels)
const noon = { hour: 12, rain: 0 }
// A time when the animal is up and about: night for those that rest by day.
// A rule that also names a walker is a reaction to the walker, not a habit of the hour.
const habit = ({ when }) => when.threatWithinM === undefined
const awake = (id) => ({ hour: animalBehaviors[id].reactions.some((rule) => habit(rule) && rule.when.daylight === true) ? 23 : 12, rain: 0 })
const wrap = (turns) => turns - Math.floor(turns)
// How far a planted foot may miss its mark: a fiftieth of the leg, so a squirrel is held as tightly as a deer.
const tolerance = (id, leg) => Math.max(0.003, (animalModels[id].legs[leg].upperM + animalModels[id].legs[leg].lowerM) / 50)

test('every clip, state and reaction names parts that exist', () => {
  for (const id of ids) {
    const { joints, legs } = animalModels[id]
    const { clips, states, reactions, start } = animalBehaviors[id]
    assert.ok(joints.body && !joints.body.parent, `${id} needs a root body joint`)
    for (const [name, joint] of Object.entries(joints)) {
      if (joint.parent) assert.ok(joints[joint.parent], `${id} ${name} hangs from a missing joint`)
      for (const shape of joint.shapes) assert.ok(animalModels[id].paint[shape.paint], `${id} ${name} uses an unknown paint`)
    }
    for (const [name, leg] of Object.entries(legs)) {
      const hip = joints.body.pivot[1] + joints[leg.upper].pivot[1]
      // A leg may be longer than the hip is high, as a crouching frog's legs are, but never shorter or twice as long.
      const reach = leg.upperM + leg.lowerM
      assert.ok(hip - reach < 0.005 && reach < hip * 2, `${id} ${name} leg should reach the ground when standing`)
      if (leg.middle) {
        assert.equal(joints[leg.middle].parent, leg.upper)
        assert.equal(joints[leg.lower].parent, leg.middle)
        assert.ok(Math.abs(joints[leg.middle].pivot[1] + leg.upperM - leg.middleM) < 1e-9)
      }
      if (leg.padM) {
        assert.equal(joints[name + 'Foot'].parent, leg.lower)
        assert.equal(joints[name + 'Foot'].pivot[1], -leg.lowerM)
      }
      assert.ok(Math.abs(joints[leg.lower].pivot[1] + (leg.middleM ?? leg.upperM)) < 1e-9, `${id} ${name} knee should sit at the end of the upper leg`)
    }
    for (const [name, clip] of Object.entries(clips)) {
      for (const joint of Object.keys(clip.joints ?? {})) assert.ok(joints[joint], `${id} ${name} poses a missing joint ${joint}`)
      for (const leg of Object.keys(clip.legs ?? {})) assert.ok(legs[leg], `${id} ${name} plants a missing leg ${leg}`)
      if (clip.gait) assert.ok(clip.legs, `${id} ${name} has a gait but no planted legs`)
    }
    assert.ok(states[start])
    if (animalBehaviors[id].stopped) assert.ok(states[animalBehaviors[id].stopped], `${id} stops in a missing state`)
    for (const habitat of animalBehaviors[id].habitats) assert.ok(highwoodHabitatIds.includes(habitat), `${id} lives in an unknown habitat ${habitat}`)
    for (const [name, state] of Object.entries(states)) {
      assert.ok(clips[state.clip], `${id} ${name} plays a missing clip`)
      for (const next of Object.keys(state.next)) assert.ok(states[next], `${id} ${name} leads to a missing state`)
    }
    for (const reaction of reactions) {
      assert.ok(states[reaction.to])
      for (const from of reaction.from ?? []) assert.ok(states[from])
    }
  }
})

test('a planted foot stays on the ground and does not slide while the body travels', () => {
  for (const id of ids) {
    for (const [name, clip] of Object.entries(animalBehaviors[id].clips)) {
      if (!clip.gait) continue
      const speed = clipSpeed(clip)
      for (const [legName, timing] of Object.entries(clip.legs)) {
        for (const [side, sign] of animalSides) {
          const offset = timing.phaseTurns + (sign < 0 ? timing.sidePhaseTurns : 0)
          let anchor
          for (let i = 1; i < 40; i++) {
            // Sample only this foot's stance, which is the first `duty` of its own cycle.
            const phase = clip.gait.duty * i / 40
            const time = wrap(phase - offset) * clip.cycleS
            const pose = clipPose(id, name, time)
            const foot = footPosition(id, legName, side, pose)
            // The body moved speed × (time in stance) since touchdown, so add it back to get a ground position.
            const ground = foot.z + speed * phase * clip.cycleS
            anchor ??= ground
            assert.ok(Math.abs(foot.y) < tolerance(id, legName), `${id} ${name} ${legName} ${side} foot leaves the ground by ${foot.y.toFixed(3)} m`)
            assert.ok(Math.abs(ground - anchor) < tolerance(id, legName), `${id} ${name} ${legName} ${side} foot slides ${(ground - anchor).toFixed(3)} m`)
          }
        }
      }
    }
  }
})

test('standing clips keep every planted foot on the ground', () => {
  for (const id of ids) {
    for (const [name, clip] of Object.entries(animalBehaviors[id].clips)) {
      if (clip.gait || !clip.legs) continue
      for (let time = 0; time < clip.cycleS; time += clip.cycleS / 12) {
        const pose = clipPose(id, name, time)
        for (const legName of Object.keys(clip.legs)) {
          for (const [side] of animalSides) {
            assert.ok(Math.abs(footPosition(id, legName, side, pose).y) < tolerance(id, legName), `${id} ${name} ${legName} floats or sinks`)
          }
        }
      }
    }
  }
})

test('the same seed and stimuli give the same run, forward or after scrubbing back', () => {
  for (const id of ids) {
    const first = createAnimalRun(id, 7), second = createAnimalRun(id, 7), other = createAnimalRun(id, 8)
    const direct = first.at(60, noon)
    second.at(75, noon)
    assert.deepEqual(second.at(60, noon), direct)
    assert.notDeepEqual(other.at(60, noon), direct)
  }
})

test('left alone, an animal visits each of its everyday states and stays in its range', () => {
  for (const id of ids) {
    const { states, reactions, rangeM } = animalBehaviors[id]
    const reactive = new Set(reactions.map(({ to }) => to))
    const seen = new Set()
    for (const seed of [1, 2, 3]) {
      const run = createAnimalRun(id, seed)
      for (let time = 0; time < 600; time += 0.5) {
        const snapshot = run.at(time, awake(id))
        seen.add(snapshot.state)
        assert.ok(Math.hypot(snapshot.x, snapshot.z) < rangeM * 1.5, `${id} strays ${Math.hypot(snapshot.x, snapshot.z).toFixed(1)} m`)
      }
    }
    for (const name of Object.keys(states)) {
      const reachable = Object.values(states).some((state) => name in state.next)
      if (reachable && !reactive.has(name)) assert.ok(seen.has(name), `${id} never chose ${name}`)
    }
  }
})

test('a walker makes an animal alert, then flee, and it settles after the walker leaves', () => {
  for (const id of ids) {
    const { reactions, states } = animalBehaviors[id]
    const [flee, alert] = reactions
    const run = createAnimalRun(id, 3)
    const far = { ...awake(id), threat: { x: alert.when.threatWithinM - 1, z: 0 } }
    assert.equal(run.at(2, far).state, alert.to)
    const near = run.at(3, { ...awake(id), threat: { x: flee.when.threatWithinM - 1, z: 0 } })
    assert.equal(near.state, flee.to)
    const fled = run.at(12, { ...awake(id), threat: { x: flee.when.threatWithinM - 1, z: 0 } })
    assert.ok(Math.hypot(fled.x - flee.when.threatWithinM + 1, fled.z) > flee.when.threatWithinM, `${id} did not get away`)
    const later = run.at(80, awake(id))
    assert.ok(![flee.to, alert.to].includes(later.state), `${id} is still ${states[later.state].label} long after the walker left`)
  }
})

test('an animal disturbed at rest settles again without a step of travel', () => {
  // A roosting tit, a walker in its alert range for twenty seconds, then nobody.
  const run = createAnimalRun('crested-tit', 1)
  const seen = new Set()
  for (let time = 1; time < 60; time += 0.05) seen.add(run.at(time, { hour: 23, rain: 0, threat: time > 5 && time < 25 ? { x: 7.5, z: 0 } : undefined }).state)
  assert.deepEqual([...seen].sort(), ['alert', 'roosting'])
})

test('darkness, daylight and heavy rain send each animal to rest as its habits say', () => {
  for (const id of ids) {
    const { reactions } = animalBehaviors[id]
    const dark = reactions.filter(habit).find(({ when }) => when.daylight === false)
    const light = reactions.filter(habit).find(({ when }) => when.daylight === true)
    const wet = reactions.filter(habit).find(({ when }) => when.rainAbove !== undefined)
    // The hare and the fox are out at night, the marten and the frog rest by day, and the frog likes rain.
    if (dark) assert.equal(createAnimalRun(id, 1).at(1, { hour: 23, rain: 0 }).state, dark.to)
    if (light) assert.equal(createAnimalRun(id, 1).at(1, { hour: 12, rain: 0 }).state, light.to)
    if (wet) assert.equal(createAnimalRun(id, 1).at(1, { ...awake(id), rain: 1 }).state, wet.to)
    assert.ok(dark || light || wet, `${id} never rests`)
  }
  // A frog tucked away on a dry day comes out when it rains.
  assert.notEqual(createAnimalRun('common-frog', 1).at(60, { hour: 12, rain: 1 }).state, 'hiding')
})

test('a change of state never snaps the pose', () => {
  const step = 1 / 60
  for (const id of ids) {
    const run = createAnimalRun(id, 5)
    let before
    for (let time = 0; time < 120; time += step) {
      const snapshot = run.at(time, time > 40 && time < 60 ? { ...noon, threat: { x: 6, z: 0 } } : noon)
      if (before) {
        // What the pose would be now had nothing been decided, against what it is: the clips' own motion cancels out.
        const undecided = snapshotPose(id, { ...before, sinceS: before.sinceS + step }, time)
        const pose = snapshotPose(id, snapshot, time)
        for (const [key, joint] of Object.entries(pose.joints)) {
          const jump = Math.max(Math.abs(joint.x - undecided.joints[key].x), Math.abs(joint.y - undecided.joints[key].y), Math.abs(joint.z - undecided.joints[key].z))
          assert.ok(jump < 0.05, `${id} ${key} snaps ${jump.toFixed(2)} rad entering ${snapshot.state} at ${time.toFixed(2)} s`)
        }
        assert.ok(Math.abs(pose.lift - undecided.lift) < 0.005, `${id} jumps entering ${snapshot.state} at ${time.toFixed(2)} s`)
      }
      before = snapshot
    }
  }
})

test('mirrored joints get a left and a right pose', () => {
  const pose = clipPose('roe-deer', 'walk', 0.3)
  for (const [side] of animalSides) assert.ok(pose.joints[sideKey('foreUpper', side)])
  assert.equal(pose.joints['ear.left'].z, -pose.joints['ear.right'].z)
})

test('every animal has a side-profile and a behaviour photo the reference pane can open', () => {
  for (const id of ids) {
    for (const pose of ['profile', 'behaviour']) {
      const photo = animalReferences[id].find((candidate) => candidate.pose === pose)
      assert.ok(photo, `${id} has no ${pose} photo`)
      assert.ok(readReference(photo.photo)?.commons, `${id} ${pose} photo is not a Commons file page`)
      assert.ok(photo.licence && photo.author && photo.shows)
    }
  }
})

test('the Workbench stands each habitat\'s animals on dry land, off the roads, that the island counts as that habitat', () => {
  for (const habitat of highwoodHabitatIds) {
    const site = animalKitReview.habitatSites[habitat]
    assert.ok(site?.name, `${habitat} has no named site on the island`)
    assert.equal(dominantHabitat(highwoodHabitatAt(site)), habitat, `${site.name} is not ${habitat}`)
    assert.ok(groundHeight(site) > 0, `${site.name} is under water`)
    assert.ok(clearOfEarthworks(site), `${site.name} is on a road`)
  }
})

test('everything the Juniper Hollow simulation says an animal is doing has a kit state to pose it', () => {
  const doing = { 'mountain-hare': ['wandering', 'seeking', 'grazing', 'fleeing', 'sheltering'], 'red-fox': ['patrolling', 'chasing', 'watching', 'fleeing'] }
  assert.deepEqual(Object.keys(biomeAnimalStates).sort(), [...new Set(Object.values(doing).flat())].sort())
  for (const [id, behaviors] of Object.entries(doing)) {
    const pose = createPoseBlender(id)
    for (const [i, behavior] of behaviors.entries()) assert.ok(pose(biomeAnimalStates[behavior], i))
    assert.throws(() => pose('seeking', 9), /no "seeking" state/)
  }
  // A hare heading for food hops; it does not glide in its grazing pose.
  const hop = createPoseBlender('mountain-hare')(biomeAnimalStates.seeking, 0.2)
  assert.deepEqual(hop, clipPose('mountain-hare', 'hop', 0.2))
})

test('a simulated animal that changes its mind twice within a blend does not snap', () => {
  const frame = 1 / 60
  for (const [id, a, b, c] of [['mountain-hare', 'grazing', 'fleeing', 'sheltering'], ['red-fox', 'patrolling', 'fleeing', 'watching']]) {
    const { blendS } = animalBehaviors[id]
    const hasty = createPoseBlender(id), steady = createPoseBlender(id)
    const secondChange = 66, firstChange = 60
    const held = firstChange + Math.floor(blendS / frame) - 1
    for (let i = 0; i <= held; i++) {
      const first = i < firstChange ? a : b
      // The hasty one is told to change again a tenth of a second in. It finishes the first change before starting the second.
      assert.deepEqual(hasty(i < secondChange ? first : c, i * frame), steady(first, i * frame), `${id} cut a blend short at frame ${i}`)
    }
    for (let i = held + 1; i < held + 120; i++) hasty(c, i * frame)
    assert.deepEqual(hasty(c, 9), createPoseBlender(id)(c, 9))
  }
})

test('a simulated animal steps at the pace of its real speed', () => {
  const sprint = animalBehaviors['mountain-hare'].clips.sprint
  const cycles = (speed) => {
    const pose = createPoseBlender('mountain-hare')
    let last
    for (let i = 0; i <= 60; i++) last = pose('fleeing', i / 60, speed)
    return last
  }
  const natural = sprint.gait.stepM / (sprint.gait.duty * sprint.cycleS)
  assert.deepEqual(cycles(natural), cycles(undefined))
  assert.notDeepEqual(cycles(natural * 1.3), cycles(natural))
})

test('no steady mix of walker, hour and rain makes an animal trade states back and forth', () => {
  const longestCalmS = 300
  for (const id of ids) {
    for (const range of [3, 9, 13, 19, 28, 39, 80]) {
      for (const hour of [12, 23]) {
        for (const rain of [0, 1]) {
          const run = createAnimalRun(id, 5)
          let changes = 0
          let state = run.at(0, { hour, rain }).state
          for (let t = 0; t < longestCalmS; t += 0.1) {
            const now = run.at(t, { hour, rain, threat: { x: range, z: 0 } })
            if (now.state !== state) changes++
            state = now.state
          }
          // The shortest state lasts a second or more, so one change a second would already be chatter.
          assert.ok(changes < longestCalmS / 2, `${id} changed state ${changes} times with a walker ${range} m off, hour ${hour}, rain ${rain}`)
        }
      }
    }
  }
})

test('speed read from a simulation that moves in tenth-second steps is right at any frame rate', () => {
  const stepS = 0.1, speedMps = 2.7
  for (const fps of [24, 60, 144]) {
    const meter = createSpeedMeter()
    let moved = 0, sum = 0, count = 0
    for (let frame = 1; frame <= fps * 4; frame++) {
      const time = frame / fps
      const target = Math.floor(time / stepS) * stepS * speedMps
      const read = meter(target - moved, 1 / fps)
      moved = target
      if (time <= 2) continue
      sum += read
      count++
    }
    assert.ok(Math.abs(sum / count - speedMps) < speedMps * 0.05, `${fps} fps read ${sum / count} m/s for ${speedMps}`)
  }
})

test('a simulated animal that has stopped stands, whatever its behaviour is called', () => {
  const pose = createPoseBlender('mountain-hare')
  let last
  for (let i = 0; i <= 120; i++) last = pose('wandering', i / 60, 0)
  assert.deepEqual(last, createPoseBlender('mountain-hare')('grazing', 2))
  // Stopped while fleeing, it is cornered and sits up to watch, not back to feeding.
  const cornered = createPoseBlender('mountain-hare')
  for (let i = 0; i <= 120; i++) last = cornered('fleeing', i / 60, 0)
  assert.deepEqual(last, createPoseBlender('mountain-hare')('watching', 2))
  // A stopped fox stands. It does not curl up asleep in the middle of its round.
  const fox = createPoseBlender('red-fox')
  for (let i = 0; i <= 120; i++) last = fox('patrolling', i / 60, 0)
  assert.deepEqual(last, createPoseBlender('red-fox')('watching', 2))
})

test('an animal at rest that cannot or need not move sits tight when a walker comes', () => {
  // A tawny owl at its day roost lets a walker come close before it flies.
  const owl = createAnimalRun('tawny-owl', 1)
  assert.equal(owl.at(5, noon).state, 'roosting')
  assert.equal(owl.at(10, { ...noon, threat: { x: 15, z: 0 } }).state, 'roosting')
  assert.equal(owl.at(11, { ...noon, threat: { x: 7, z: 0 } }).state, 'fleeing')
  // A fritillary is too cold to fly at night, however near the walker.
  const butterfly = createAnimalRun('pearl-bordered-fritillary', 1)
  const night = { hour: 23, rain: 0 }
  assert.equal(butterfly.at(5, night).state, 'roosting')
  assert.equal(butterfly.at(10, { ...night, threat: { x: 1, z: 0 } }).state, 'roosting')
  // One a walker has made wary by day settles when night falls, and does not fly from them in the dark.
  for (const id of ['pearl-bordered-fritillary', 'common-lizard']) {
    const { reactions } = animalBehaviors[id]
    const [flee, alert] = reactions
    const run = createAnimalRun(id, 1)
    assert.equal(run.at(2, { ...noon, threat: { x: alert.when.threatWithinM - 0.5, z: 0 } }).state, alert.to)
    const rest = reactions.find((rule) => habit(rule) && rule.when.daylight === false).to
    assert.equal(run.at(4, { ...night, threat: { x: flee.when.threatWithinM - 0.5, z: 0 } }).state, rest)
    // At the very rain figure that sends it to rest when passed, it is still warm enough to get away.
    const wet = reactions.find((rule) => habit(rule) && rule.when.rainAbove !== undefined).when.rainAbove
    const damp = createAnimalRun(id, 1), seen = new Set()
    for (let time = 0; time < 8; time += 0.25) seen.add(damp.at(time, { hour: 12, rain: wet, threat: { x: flee.when.threatWithinM - 0.5, z: 0 } }).state)
    assert.ok(seen.has(flee.to), `${id} ignores a walker at ${wet} rain`)
  }
})

test('an animal with no legs is posed by its joints alone', () => {
  assert.deepEqual(animalModels['pearl-bordered-fritillary'].legs, {})
  const shut = clipPose('pearl-bordered-fritillary', 'shut', 0), open = clipPose('pearl-bordered-fritillary', 'bask', 0)
  assert.ok(shut.joints['wing.right'].z > open.joints['wing.right'].z + 1)
  assert.equal(shut.joints['wing.left'].z, -shut.joints['wing.right'].z)
  assert.equal(clipSpeed(animalBehaviors['pearl-bordered-fritillary'].clips.flutter), 2)
})
