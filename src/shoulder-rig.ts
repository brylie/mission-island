// At the end of the pier, leave a lane of water beside the crew.
// As the lens looks straight up the boom retracts to clear the ground.
const followRadius = 5.92
const vehicleRadiusIncrease = 3.38
export const followPitch = 0.32
export const landingPitch = -0.41
const lift = 0.54
const offset = 1.32
export const landingBlend = 3.7
const ease = 0.26
const vehiclePitchDrop = 0.025
const shoulderOffset = 0.38
const vehiclePivotHeight = 1.55
const standingPivotLift = 0.5
export const skyElevation = 1.555
const skyBlendStart = 0.21
const skyBlendEnd = 0.86
const skyArm = 0.06

export function shoulderRig(vehicleBlend: number, pitch: number, deck: number) {
  const elevation = Math.max(-skyElevation, followPitch - vehicleBlend * vehiclePitchDrop + pitch)
  const t = Math.max(0, Math.min(1, (-elevation - skyBlendStart) / (skyBlendEnd - skyBlendStart)))
  const reach = followRadius + vehicleBlend * vehicleRadiusIncrease
  const radius = reach + (skyArm - reach) * t
  const bloom = deck * Math.max(0, 1 - Math.abs(pitch - landingPitch) / ease)
  const shoulder = (shoulderOffset + bloom * offset) * (1 - vehicleBlend)
  const pivotHeight = vehiclePivotHeight + (standingPivotLift + bloom * lift) * (1 - vehicleBlend)
  return { radius, elevation, shoulder, pivotHeight, bloom }
}
