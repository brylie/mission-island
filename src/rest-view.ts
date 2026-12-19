import type { ServerMessage, Snapshot } from './protocol'
import type { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { walkingHeight } from './terrain'
import { blanketView, restFrame, restPlace, settlingCrew } from './rest'
import './rest.css'

export function bedside(follow: FreeCamera, target: Vector3, bed: ReturnType<typeof restPlace>, aspect: number) {
  const view = blanketView(bed, aspect)
  if (!bed || !view) return
  const floor = walkingHeight(bed)
  follow.position.set(view.x, floor + view.y, view.z)
  target.set(view.x, floor + view.targetY, bed.z)
  follow.fov = view.fov
  follow.setTarget(target)
}

export function createRestView() {
  let start = 0
  let before: Snapshot | undefined
  let layer: HTMLDivElement | undefined
  const motion = matchMedia('(prefers-reduced-motion: reduce)')

  function clear() {
    if (!layer) return false
    layer.remove()
    layer = before = undefined
    return true
  }

  function notice(message: ServerMessage, state: Snapshot | undefined, viewer: number) {
    if (message.type === 'welcome') clear()
    if (message.type !== 'rested' || !state || document.hidden) return
    const local = state.players.find((p) => p.connected && p.id === viewer)
    if (!local) return
    clear()
    // Solo and last-to-vote players may never receive a sleeping snapshot.
    before = settlingCrew(state)
    start = performance.now()
    layer = document.createElement('div')
    layer.className = 'sleep-lids'
    layer.setAttribute('aria-hidden', 'true')
    if (!restPlace(state, local)) layer.append(document.createElement('i'))
    document.body.append(layer)
  }

  function frame(current?: Snapshot) {
    if (!layer) return current
    const { closed, done, before: settling } = restFrame(performance.now() - start, motion.matches)
    if (done || document.hidden || !current) {
      clear()
      return current
    }
    layer.style.setProperty('--closed', String(closed))
    return settling ? before : current
  }

  return { notice, frame, clear }
}
