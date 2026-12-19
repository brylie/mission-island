import type { Lane, Point3 } from './engine.ts'

export type Ear = Point3 & { forwardX: number, forwardZ: number }
export type Spread = { radiusMetres: number, panSeconds: number }

const spatialSmoothingSeconds = 0.03
const pannerReferenceMetres = 3
const pannerRolloff = 1.1
const pannerMaximumMetres = 90
const rampTimeConstants = 3
const defaultLaneRampSeconds = 0.4

// Babylon uses a left-handed frame and Web Audio a right-handed one; mirror z so left stays left.
function place(panner: PannerNode, { x, y, z }: Point3, at: number) {
  panner.positionX.setTargetAtTime(x, at, spatialSmoothingSeconds)
  panner.positionY.setTargetAtTime(y, at, spatialSmoothingSeconds)
  panner.positionZ.setTargetAtTime(-z, at, spatialSmoothingSeconds)
}

export function spatial(context: BaseAudioContext) {
  const panner = context.createPanner()
  panner.panningModel = 'equalpower'
  panner.distanceModel = 'inverse'
  panner.refDistance = pannerReferenceMetres
  panner.rolloffFactor = pannerRolloff
  panner.maxDistance = pannerMaximumMetres
  return panner
}

export function createLane(context: BaseAudioContext, bus: AudioNode, positioned: boolean | Spread, listener: () => Ear | undefined): Lane {
  const level = context.createGain()
  level.gain.value = 0
  const panner = positioned === true ? spatial(context) : null
  const spread = typeof positioned === 'object' ? positioned : null
  const stereo = spread ? context.createStereoPanner() : null
  let attenuation = 1
  level.connect(panner ?? stereo ?? bus)
  stereo?.connect(bus)
  panner?.connect(bus)
  return {
    input: level,
    setGain(value, seconds = defaultLaneRampSeconds) {
      level.gain.setTargetAtTime(Math.max(0, value) * attenuation, context.currentTime, seconds / rampTimeConstants)
    },
    setPosition(point) {
      if (panner) place(panner, point, context.currentTime)
      if (!stereo || !spread) return
      const ear = listener()
      if (!ear) return
      // A crown has breadth. Glide its bearing directly, so changing trees
      // never takes a point source through the listener's head.
      const x = point.x - ear.x, z = point.z - ear.z, y = point.y - ear.y
      const lateral = x * ear.forwardZ - z * ear.forwardX
      const pan = lateral / Math.hypot(x, y, z, spread.radiusMetres)
      stereo.pan.setTargetAtTime(pan, context.currentTime, spread.panSeconds / rampTimeConstants)
      // Match the inverse distance model of point sources before the level ramp.
      const distance = Math.max(pannerReferenceMetres, Math.hypot(x, y, z))
      attenuation = pannerReferenceMetres / (pannerReferenceMetres + pannerRolloff * (distance - pannerReferenceMetres))
    },
    dispose() {
      level.disconnect()
      stereo?.disconnect()
      panner?.disconnect()
    },
  }
}

export function placeListener(context: BaseAudioContext, point: Point3, forward: Point3, jump: boolean) {
  const listener = context.listener
  const at = context.currentTime
  if (!listener.positionX) {
    listener.setPosition(point.x, point.y, -point.z)
    listener.setOrientation(forward.x, forward.y, -forward.z, 0, 1, 0)
    return
  }
  if (jump) {
    // Following an old listener hundreds of metres through the island can
    // briefly bring unrelated emitters right up to a player's ear.
    for (const [param, value] of [[listener.positionX, point.x], [listener.positionY, point.y], [listener.positionZ, -point.z]] as const) {
      param.cancelScheduledValues(at)
      param.setValueAtTime(value, at)
    }
  }
  else {
    listener.positionX.setTargetAtTime(point.x, at, spatialSmoothingSeconds)
    listener.positionY.setTargetAtTime(point.y, at, spatialSmoothingSeconds)
    listener.positionZ.setTargetAtTime(-point.z, at, spatialSmoothingSeconds)
  }
  listener.forwardX.setTargetAtTime(forward.x, at, spatialSmoothingSeconds)
  listener.forwardY.setTargetAtTime(forward.y, at, spatialSmoothingSeconds)
  listener.forwardZ.setTargetAtTime(-forward.z, at, spatialSmoothingSeconds)
}
