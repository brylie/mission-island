import type { facePose } from './crew-expression.ts'
import { brows, eyes, fitting, fold, mouths } from './geometry/face-features.ts'
import type { CrewAppearance } from '../crew-appearance.ts'
import { faceDepth } from './face-surface.ts'
import { crewFace } from './geometry/crew-face.ts'

export type Pose = ReturnType<typeof facePose>
const half = 0.5
const { eye, brow, lip, optical } = fitting
const center = crewFace.eye.position

// u runs from the inner to the outer corner. Both lids converge on the same
// gently drooping line. The iris is sampled in head space, independent of open.
export function eyelid(shape: typeof eyes.round, u: number, side: number, pose: Pose, weight = 0) {
  const opening = side < 0 ? pose.left : pose.right
  const taper = (1 - u * u) ** shape.curve
  const closingLine = eye.close * (1 - opening) - Math.max(pose.glare * fitting.glare.lift, pose.scrunch * fitting.scrunch.lift)
  const base = center.y + u * shape.tilt - closingLine * taper
  const space = weight * optical.opening
  const lash = Math.sqrt(taper) * (1 + u * eye.skew)
  const top = base + opening * taper * (shape.top + space) * (1 - eye.skew * u)
  const bottom = base - opening * taper * (shape.bottom + space) * (1 + eye.skew * u)
  return {
    x: side * (center.x + u * shape.width * (1 + optical.width * weight)),
    top,
    bottom,
    lash: (eye.lash + optical.lash * weight) * lash,
    relief: eye.lash * half * lash,
    lower: eye.lower * taper * opening,
    irisX: side * (center.x - eye.inner) + pose.gazeX,
    irisY: center.y + eye.rise + pose.gazeY,
  }
}

export function eyebrow(shape: typeof brows.natural, u: number, side: number, pose: Pose, weight = 0) {
  const lift = side < 0 ? pose.leftLift : pose.rightLift + brow.lift
  const peak = shape.arch * (1 - u * u) * (1 + u * brow.peak)
  const inner = (1 - u) * half
  const root = inner * inner
  const x = center.x + u * brow.span - pose.draw * root
  const y = brow.height + lift * (1 - u * half) + peak + u * shape.slope + pose.inner * root
  const taper = Math.sqrt(1 - u * u) * (1 - u * brow.tail)
  return { x: side * x, y: y + weight * optical.raise, thickness: (shape.thickness + weight * optical.brow) * taper }
}

// Share the seam between both lips. Rounded vowels draw in the corners,
// while the lower lip follows the jaw farther than the upper lip rises.
export function lipSection(shape: typeof mouths.soft, u: number, pose: Pose, weight = 0) {
  const edge = u * u
  const taper = 1 - edge
  const x = shape.width * u * (1 + pose.smile * lip.widen - pose.pucker * lip.pucker)
  const bowDistance = Math.abs(u) - lip.crest
  const bow = shape.bow * Math.exp(-lip.steepness * bowDistance * bowDistance)
  const line = lip.height + edge * (lip.ease + pose.smile * lip.smile) + u * lip.uneven + (bow * half + pose.scrunch * fitting.scrunch.lip) * taper
  const gap = (lip.seam + optical.seam * weight) * half * Math.sqrt(taper)
  const border = taper * (1 - optical.lip * weight)
  const top = line + gap + pose.jaw * taper * lip.lift
  const bottom = line - gap - pose.jaw * taper * lip.drop
  return { x, top, bottom, upper: top + border * (shape.top + bow), lower: bottom - shape.bottom * border }
}

type Stroke = typeof fold.strokes[number]

export function foldWeight({ area, side }: Stroke, pose: Pose) {
  if (area === 'bridge') return pose.draw / fitting.attention.draw
  if (area === 'nose') return pose.scrunch
  const wink = pose.left === 0 ? -side * pose.right : 0
  return Math.min(1, Math.max(0, pose.smile + wink, pose.glare, pose.scrunch))
}

// Trace a little hollow under each cheek or across the nose. The brow pinch
// is nearly vertical, so its width runs across the bridge instead of up.
export function foldSection({ area, side }: Stroke, u: number, weight: number, shape: typeof eyes.round, nose: { wing: number, y: number }) {
  const arc = fold[area]
  const along = u * side * Math.sqrt(weight)
  const taper = 1 - u * u
  const bend = arc.curve * (1 - along * along)
  const width = fold.width * weight * taper * Math.sqrt(taper) * (1 - fold.tilt * along)
  const upright = area !== 'cheek'
  const offsetX = area === 'nose' ? nose.wing : 0
  const offsetY = area === 'nose' ? nose.y : 0
  const inset = area === 'cheek' ? shape.bottom - shape.tilt * along : 0
  return {
    x: side * (offsetX + arc.x + arc.dx * along + (upright ? bend : 0)),
    y: offsetY + arc.y + arc.dy * along + (upright ? 0 : bend) - inset,
    dx: upright ? -side * width : 0,
    dy: upright ? 0 : width,
  }
}

const depthStep = 0.006
const columns = 32, levels = 64
// Sample a symmetric patch once per fitting. Bilinear lookup keeps animation
// off the much more expensive skull, cheek and nose equations.
export function surface(appearance: CrewAppearance) {
  const grid = Float32Array.from({ length: columns * levels }, (_, i) =>
    faceDepth(i % columns * depthStep, Math.floor(i / columns) * depthStep, appearance))
  return (x: number, y: number) => {
    const horizontal = Math.abs(x) / depthStep, vertical = y / depthStep
    const col = Math.floor(horizontal), row = Math.floor(vertical)
    const index = row * columns + col, next = index + columns
    const dx = horizontal - col, dy = vertical - row
    return (grid[index] * (1 - dx) + grid[index + 1] * dx) * (1 - dy)
      + (grid[next] * (1 - dx) + grid[next + 1] * dx) * dy
  }
}
