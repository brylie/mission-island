import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { groundWalkers } from './assets/contact-shade'
import { createCrew, poseCrew } from './assets/crew'
import { strayEwe } from './assets/farm-flock'
import { oddCarry, oddWorkLook as look, strayEwe as burnet, walkerLooks } from './assets/geometry/odd-jobs'
import { oddProp, type OddProp } from './assets/odd-job-props'
import { attentionTo, shoesAt } from './crew-floor'
import { createLookoutFire } from './fire-effect'
import type { MeshFactory } from './island-meshes'
import { objectiveMarkerLook } from './assets/geometry/starter-cues'
import { createObjectiveMarker } from './objective-marker'
import { oddCentre, oddJob, oddSite, oddTasks, searchArea, type OddTask } from './odd-jobs'
import type { Snapshot } from './protocol'
import { bearingDegrees } from './spotting'
import { groundHeight } from './terrain'
import { radians } from './watch-bearings'
import { westStride } from './west-stride'
import { distance, type Point, type Pose } from './world'

interface Tag { text: string, at: Point, height: number }
type CrewRig = ReturnType<typeof createCrew>
type Locate = (tag: HTMLElement, at: Point, y: number) => void
export interface RoadsideFrame { camera: Point, factor: number, delta: number, time: number, overview: boolean }
type Frame = RoadsideFrame

// Turns each loose thing its own way, so five pieces of litter never line up.
const scatterTurn = 2.4

// Props are built the first time a job needs them near the camera, then reused.
function propPool(m: MeshFactory) {
  const pool = new Map<OddProp, ReturnType<typeof oddProp>[]>()
  const used = new Map<OddProp, number>()
  function next(kind: OddProp) {
    const index = used.get(kind) ?? 0
    used.set(kind, index + 1)
    const props = pool.get(kind) ?? []
    pool.set(kind, props)
    return props[index] ??= oddProp(m, kind)
  }
  return {
    begin: () => used.clear(),
    show: (kind: OddProp, at: Point, heading = 0) => next(kind).place(at, heading),
    // The free hand carries it, so a partner can see who has the bucket.
    carry(kind: keyof typeof oddCarry, { root, hands: [, free] }: CrewRig) {
      if (root.isEnabled()) next(kind).hang(free.getAbsolutePosition(), oddCarry[kind], root.rotation.y)
    },
    end() {
      for (const [kind, props] of pool) for (const prop of props.slice(used.get(kind) ?? 0)) prop.root.setEnabled(false)
    },
  }
}

function markerPool(m: MeshFactory, size: number, color: string) {
  const rings: TransformNode[] = []
  return (points: readonly Point[]) => {
    points.forEach((at, index) => {
      const ring = rings[index] ??= createObjectiveMarker(m, at, size, color)
      ring.position.set(at.x, groundHeight(at) + objectiveMarkerLook.groundOffset, at.z)
      ring.setEnabled(true)
    })
    for (const ring of rings.slice(points.length)) ring.setEnabled(false)
  }
}

function walkers(m: MeshFactory, contact: ShaderMaterial) {
  const people = new Map<string, { root: TransformNode, leave: (camera: Point) => void, walk: (at: Pose, frame: Frame, rain: number) => void }>()
  function person(name: keyof typeof walkerLooks) {
    const { slot, look: clothes } = walkerLooks[name]
    const rig = createCrew(m, slot)
    rig.setAppearance(clothes)
    rig.root.setEnabled(false)
    const feet = groundWalkers(m, contact, [rig])
    const gait = westStride(rig.root)
    return {
      root: rig.root,
      // The shadow patch has to be told once the walker is gone.
      leave(camera: Point) {
        rig.root.setEnabled(false)
        feet(camera)
      },
      walk(at: Pose, { camera, factor, delta, time }: Frame, rain: number) {
        const mix = rig.root.isEnabled() ? factor : 1
        const { cycle, stride } = gait(at, mix, delta)
        rig.root.setEnabled(true)
        poseCrew(rig, cycle, stride, false, undefined, 0, mix, 0, false, false, { ...shoesAt(rig.root), gaze: attentionTo(rig.root, camera) })
        feet(camera)
        rig.blink(time, rain, 1)
      },
    }
  }
  return (task: OddTask | undefined, frame: Frame, rain: number) => {
    const name = task && oddSite(task).walker as keyof typeof walkerLooks
    for (const [key, { root, leave }] of people) if (key !== name && root.isEnabled()) leave(frame.camera)
    if (!task || !name) return
    const shown = people.get(name) ?? person(name)
    people.set(name, shown)
    shown.walk(task.figure!, frame, rain)
  }
}

function straySheep(m: MeshFactory, contact: ShaderMaterial) {
  let ewe: ReturnType<typeof strayEwe> | undefined
  let previous: Point | undefined
  let speed = 0
  return (task: OddTask | undefined, { camera, factor, delta, time }: Frame) => {
    if (!task) {
      ewe?.root.setEnabled(false)
      previous = undefined
      return
    }
    ewe ??= strayEwe(m, contact, burnet)
    const { root } = ewe
    const mix = root.isEnabled() ? factor : 1
    root.setEnabled(true)
    ewe.pose(task.figure!, { x: camera.x, z: camera.z, heading: 0 }, speed, time, mix)
    // Drive her legs from the ground she covers on screen, so her hooves do not slide.
    if (previous && delta > 0) speed += (distance(previous, root.position) / delta - speed) * factor
    previous = { x: root.position.x, z: root.position.z }
  }
}

function headingOf(task: OddTask, index: number) {
  // Boot prints face the next sign, the way the walker went.
  if (oddJob(task.id).kind !== 'search') return index * scatterTurn + task.run
  const site = oddSite(task)
  const next = task.spots[index + 1]
  return radians(bearingDegrees(site.spots[task.spots[index].at], next ? site.spots[next.at] : site.at!))
}

function carriedBy(task: OddTask): [keyof typeof oddCarry, number[]] | undefined {
  if (task.buckets) return ['bucket', task.buckets]
  const { thing } = oddJob(task.id)
  if (thing !== 'feed' && thing !== 'kit' && thing !== 'parcel') return
  return [thing, task.spots.flatMap(({ by }) => typeof by === 'number' ? [by] : [])]
}

function homeProp(task: OddTask): OddProp | undefined {
  const { kind, thing } = oddJob(task.id)
  if (kind !== 'gather' || thing === 'parcel' || thing === 'kit') return
  return thing === 'cloth' ? 'basket' : 'crate'
}

function tagsFor(task: OddTask, viewer: number, waiting: readonly Point[]): Tag[] {
  const job = oddJob(task.id)
  const site = oddSite(task)
  const tags: Tag[] = waiting.map((at) => ({ text: job.tag, at, height: job.thing ? look.spotTagHeight : look.tallTagHeight }))
  const carrying = task.spots.some(({ by }) => by === viewer)
  if (site.home && (carrying || task.figure?.lead === viewer)) tags.unshift({ text: site.home.name, at: site.home, height: look.spotTagHeight })
  if (job.kind === 'fire') tags.unshift({ text: 'Fire', at: site.at!, height: look.fireTagHeight })
  // Finding the walker is the job, so no label helps until someone has.
  if (task.figure && (job.kind === 'stray' || task.figure.met)) tags.unshift({ text: `${site.walker} · ${task.figure.lead === null ? 'Waiting' : 'Following'}`, at: task.figure, height: job.kind === 'stray' ? look.eweTagHeight : look.figureTagHeight })
  return tags
}

// From above, one label says what the work is and roughly where.
function overviewTag(task: OddTask): Tag {
  const { kind, title } = oddJob(task.id)
  const at = kind === 'search' && !task.figure!.met ? searchArea(task) : task.figure ?? oddSite(task).at ?? oddCentre(task)
  return { text: title, at, height: look.overviewTagHeight }
}

function tagPool(markers: HTMLElement) {
  const nodes = Array.from({ length: look.tags }, () => {
    const node = document.createElement('span')
    node.className = 'place place--active'
    node.hidden = true
    markers.append(node)
    return node
  })
  let shown: Tag[] = []
  return {
    set(tags: Tag[], camera: Point, reach: number) {
      shown = tags.filter(({ at }) => distance(at, camera) < reach)
        .sort((a, b) => distance(a.at, camera) - distance(b.at, camera)).slice(0, nodes.length)
      nodes.forEach((node, index) => {
        const tag = shown[index]
        node.hidden = !tag
        if (tag && node.textContent !== tag.text) node.textContent = tag.text
      })
    },
    place(locate: Locate) {
      for (const [index, { at, height }] of shown.entries()) locate(nodes[index], at, groundHeight(at) + height)
    },
  }
}

// Everything odd jobs and callouts put on the island: loose things, their rings and labels, the yard
// fire, the missing walker and the stray ewe. It draws only what the host's snapshot says.
export function createOddJobsView(m: MeshFactory, contact: ShaderMaterial, markers: HTMLElement, crew: readonly CrewRig[]) {
  const props = propPool(m)
  const spotRings = markerPool(m, look.spotRing, look.spotColor)
  const homeRings = markerPool(m, look.homeRing, look.homeColor)
  const showWalker = walkers(m, contact)
  const showEwe = straySheep(m, contact)
  const tags = tagPool(markers)
  let fire: ReturnType<typeof createLookoutFire> | undefined
  let burning = -1
  let smoulder: { task: OddTask, until: number } | undefined

  function showFire(task: OddTask | undefined, time: number) {
    const at = task && oddSite(task).at
    if (task && at) {
      fire ??= createLookoutFire(m.scene, at.x, at.z, false, look.binFlameSpread)
      if (burning !== task.run) fire.move(at.x, at.z, groundHeight(at) + look.binLift)
      burning = task.run
    }
    fire?.pose(time, task?.heat ?? 0)
  }

  function showThings(task: OddTask, camera: Point) {
    const job = oddJob(task.id)
    const site = oddSite(task)
    const near = (at: Point) => distance(at, camera) < look.drawM
    task.spots.forEach(({ at, by }, index) => {
      const spot = site.spots[at]
      if (!near(spot)) return
      if (job.kind === 'fire') props.show('buckets', spot, Math.atan2(site.at!.x - spot.x, site.at!.z - spot.z))
      else if (job.thing === 'ribbon' && by === 'done') props.show('ribbon-tied', spot, headingOf(task, index))
      else if (job.thing && (by === null || job.kind === 'search')) props.show(job.thing, spot, headingOf(task, index))
      else if (job.thing === 'tray') props.show('tray', spot, headingOf(task, index))
    })
    if (job.kind === 'fire' && near(site.at!)) props.show('bin', site.at!)
    const home = homeProp(task)
    if (home && near(site.home!)) props.show(home, site.home!)
  }

  return {
    update(state: Snapshot | undefined, viewer: number, frame: Frame) {
      const tasks = state ? oddTasks(state) : []
      const { camera, time } = frame
      props.begin()
      const spots: Point[] = [], homes: Point[] = [], labels: Tag[] = []
      for (const task of tasks) {
        const site = oddSite(task)
        const waiting = task.spots.flatMap(({ at, by }) => by === null ? [site.spots[at]] : [])
        showThings(task, camera)
        const load = carriedBy(task)
        for (const id of load?.[1] ?? []) props.carry(load![0], crew[id])
        spots.push(...waiting)
        if (site.home && (task.spots.some(({ by }) => typeof by === 'number') || (task.figure?.lead ?? null) !== null)) homes.push(site.home)
        labels.push(...tagsFor(task, viewer, waiting))
      }
      const yard = tasks.find(({ id }) => oddJob(id).kind === 'fire')
      if (yard) smoulder = { task: yard, until: time + look.binLingerSeconds }
      else if (smoulder && time < smoulder.until) showThings(smoulder.task, camera)
      props.end()
      const close = (at: Point) => distance(at, camera) < look.drawM
      spotRings(spots.filter(close))
      homeRings(homes.filter(close))
      if (frame.overview) tags.set(tasks.map(overviewTag), camera, Infinity)
      else tags.set(labels, camera, look.tagM)
      const kind = (wanted: string) => tasks.find((task) => oddJob(task.id).kind === wanted && (!task.figure || close(task.figure)))
      showFire(yard, time)
      showWalker(kind('search'), frame, state?.weather.rain ?? 0)
      showEwe(kind('stray'), frame)
    },
    caption: (locate: Locate) => tags.place(locate),
  }
}
