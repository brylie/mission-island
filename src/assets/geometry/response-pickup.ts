// Seabrook Fire and Rescue crew-cab pickup, the first emergency vehicle a crew
// learns to drive. Model origin is on the ground, +Z forward, +Y up, +X right.

const half = 0.5
const nose = 2.45
const tail = -2.42
const wheelRadius = 0.4
const frontAxle = 1.45
const rearAxle = -1.5
const sill = 0.52
// Wheel wells keep a clear gap above the tires.
const wellTop = 0.88
const beltline = 1.1

const cabRear = -0.55
const cabFront = 0.95
const roofTop = 1.93
const bedFront = -0.62
const bedLip = 1.4
const rockerX = 0.92
const tailLightY = 0.98

export const responsePickupSpec = {
  name: 'Fire and Rescue pickup',
  width: 1.92,
  length: nose - tail,
  // Body center along Z, for the walking footprint.
  centerZ: (nose + tail) * half,
  height: 2.08,
  wheelRadius,
  halfTrack: 0.82,
  axles: [rearAxle, frontAxle],
  tireDepth: 0.3,
} as const

export const responsePickupBody = {
  finish: '#c64f41',
  frame: { center: [0, 0.48, 0], size: [1.1, 0.22, 4.4] },
  // The upper body runs nose to tail above the wells; rockers and corners close them.
  tailBed: { center: [0, 0.99, -1.49], size: [1.92, 0.22, 1.86] },
  bridge: { center: [0, 1.107, 0.824], size: [1.842, 0.106, 0.252] },
  underbody: { halfWidth: 0.62, profile: [[tail + 0.1, 0.4], [nose - 0.1, 0.4], [nose - 0.1, 0.72], [tail + 0.1, 0.72]] },
  // Rockers and corners stand just inside the body sides and short of its ends,
  // so no two faces share a plane.
  rocker: { center: [rockerX, (sill + wellTop) * half, -0.025], size: [0.07, wellTop - sill, 1.95] },
  frontCorner: { center: [rockerX, 0.73, 2.2], size: [0.07, 0.34, 0.48] },
  rearCorner: { center: [rockerX, 0.73, -2.19], size: [0.07, 0.34, 0.42] },
  cab: {
    halfWidth: 0.05,
    offset: 0.91,
    profile: [[cabRear - 0.01, wellTop], [cabFront - 0.23, wellTop], [cabFront - 0.23, 1.16], [cabRear - 0.01, 1.16]],
  },
  door: {
    seams: { x: 0.96, z: [-0.49, 0.79], y: 0.848, size: [0.016, 0.609, 0.012] },
    handles: { x: 0.97, z: [-0.31], y: 1.06, size: [0.03, 0.04, 0.16] },
    stripe: { center: [0.963, 0.97, -0.6], size: [0.01, 0.08, 3.6] },
    // A cream shield with a red flame marks the Seabrook crew on each front door.
    shield: { centerX: 0.966, halfWidth: 0.006, profile: [[0.22, 0.76], [0.46, 0.76], [0.52, 0.86], [0.46, 1.0], [0.22, 1.0], [0.16, 0.86]] },
    flame: { centerX: 0.973, halfWidth: 0.004, profile: [[0.27, 0.79], [0.41, 0.79], [0.37, 0.88], [0.34, 0.97], [0.31, 0.88]] },
  },
  mirror: {
    mount: { center: [0.98, 1.25, 0.82], size: [0.12, 0.04, 0.04] },
    housing: { center: [1.06, 1.32, 0.82], size: [0.08, 0.2, 0.12] },
    glass: { center: [1.06, 1.32, 0.755], size: [0.065, 0.15, 0.015] },
  },
  runningBoard: { center: [1.0, 0.5, 0.18], size: [0.18, 0.05, 1.5] },
  lightBar: {
    base: { center: [0, roofTop + 0.035, 0.1], size: [1.2, 0.07, 0.26] },
    lens: { x: 0.36, center: [0, roofTop + 0.1, 0.1], size: [0.4, 0.1, 0.22] },
    clear: { center: [0, roofTop + 0.09, 0.1], size: [0.26, 0.08, 0.2] },
  },
  grille: {
    surround: { center: [0, 0.98, nose + 0.01], size: [0.82, 0.22, 0.04] },
    bar: { heights: [0.92, 0.98, 1.04], z: nose + 0.035, size: [0.72, 0.022, 0.022] },
  },
  indicator: { center: [0.874, 0.99, 2.41], size: [0.08, 0.12, 0.04] },
  pushBar: { x: [-0.36, 0.36], center: [0, 0.86, nose + 0.12], size: [0.06, 0.42, 0.06], rail: { center: [0, 1.05, nose + 0.12], size: [0.84, 0.06, 0.07] } },
  bed: {
    floor: { center: [0, beltline + 0.01, (tail + bedFront) * half], size: [1.7, 0.02, bedFront - tail - 0.06] },
    // Bed sides and tailgate stand a few millimetres proud of the body's tail.
    side: { centerX: 0.913, halfWidth: 0.05, profile: [[tail - 0.01, beltline - 0.02], [bedFront, beltline - 0.02], [bedFront, bedLip], [tail - 0.01, bedLip]] },
    railCap: { center: [0.91, bedLip + 0.02, (tail + bedFront) * half], size: [0.14, 0.04, bedFront - tail - 0.02] },
    headboard: { center: [0, (beltline + bedLip) * half, bedFront + 0.03], size: [1.72, bedLip - beltline, 0.06] },
    tailgate: { center: [0, (beltline + bedLip) * half, tail + 0.025], size: [1.71, bedLip - beltline + 0.04, 0.06] },
    tailgateHandle: { center: [0, 1.34, tail - 0.005], size: [0.28, 0.05, 0.03] },
    // A response locker spans the bed behind the cab; the crew's rescue gear rides in front of it.
    locker: { center: [0, 1.36, -1.0], size: [1.66, 0.5, 0.56] },
    lockerLid: { center: [0, 1.62, -1.0], size: [1.72, 0.03, 0.58] },
    lockerLatch: { x: [-0.4, 0.4], center: [0, 1.42, -1.29], size: [0.12, 0.08, 0.02] },
  },
  rear: {
    bumper: { center: [0, 0.58, tail - 0.06], size: [1.9, 0.16, 0.16] },
    lightHousing: { center: [0.86, tailLightY, tail - 0.01], size: [0.16, 0.34, 0.05] },
    amberLens: { center: [0.86, tailLightY - 0.12, tail - 0.04], size: [0.11, 0.07, 0.03] },
  },
} as const

export const responsePickupLights = {
  head: { x: 0.66, y: 1.0, z: nose + 0.035, size: [0.24, 0.13, 0.03] },
  tail: { x: 0.86, y: tailLightY + 0.05, z: tail - 0.04, size: [0.11, 0.18, 0.03] },
} as const

const bedFloorTop = beltline + 0.02
const lidTop = 1.635
const lockerFront = -1.31
const quarterTurn = Math.PI / 2
// Where each piece of rescue gear rides, in pickup coordinates. Extinguishers
// lie lengthwise with their base toward the tailgate; `lift` raises a lying
// tank's axis to its radius, and `yaw` turns a piece within the bed. The radio,
// whistle and flashlight stand against the locker front, where the crew can see
// them; the ring buoy and throw bag ride on the locker lid.
export const responsePickupGear = [
  { kind: 'extinguisher', x: -0.55, y: bedFloorTop, z: -2.3, lie: true, lift: 0.175, yaw: 0 },
  { kind: 'extinguisher', x: 0.55, y: bedFloorTop, z: -2.3, lie: true, lift: 0.175, yaw: 0 },
  { kind: 'first-aid', x: 0, y: bedFloorTop, z: -1.66, lie: false, lift: 0, yaw: 0 },
  { kind: 'radio', x: -0.32, y: bedFloorTop, z: lockerFront, lie: false, lift: 0, yaw: 0 },
  { kind: 'whistle', x: 0, y: bedFloorTop, z: lockerFront, lie: false, lift: 0, yaw: 0 },
  { kind: 'flashlight', x: 0.32, y: bedFloorTop, z: lockerFront - 0.04, lie: false, lift: 0, yaw: quarterTurn },
  { kind: 'ring-buoy', x: -0.42, y: lidTop, z: -1.05, lie: false, lift: 0, yaw: 0 },
  { kind: 'throw-bag', x: 0.45, y: lidTop, z: -1.0, lie: false, lift: 0, yaw: 0 },
] as const

// Each learner vehicle's gear table; only the pickup carries gear so far.
export const learnerVehicleGear = { pickup: responsePickupGear } as const

// The pickup carries vehicle-size extinguishers, drawn smaller than the Fire Supplies pair.
export const pickupExtinguisherScale = 0.62

// Physics shapes, centered on the model origin. The driver sits on the left.
export const responsePickupColliders = [
  { center: [0, 0.78, 0], size: [1.9, 0.6, 4.8] },
  { center: [0, 1.48, 0.2], size: [1.82, 0.8, 1.5] },
  { center: [0, 1.36, -1.0], size: [1.7, 0.5, 0.56] },
] as const

// A low cradle between the bull bars, drum behind the two guide rollers.
export const pickupWinch = {
  cradle: { center: [0, 0.507, 2.49], size: [0.83, 0.085, 0.42] },
  cheek: { center: [0.295, 0.65, 2.52], size: [0.1, 0.22, 0.22] },
  drum: { center: [0, 0.65, 2.52], diameter: 0.185, width: 0.5, turns: 12, winding: 0.034 },
  roller: { levels: [0.585, 0.706], z: 2.694, width: 0.42, diameter: 0.048, x: 0.218, height: 0.18 },
  eye: [0, 0.645, 2.73],
  sides: 12,
  line: { diameter: 0.034, colour: '#f1b645', travel: 0.14, grip: 0.21, lift: 0.13 },
  hook: { colour: '#f19233', gauge: 0.037, points: [[0, 0], [0.003, -0.07], [0.031, -0.098], [0.022, -0.142], [-0.023, -0.158], [-0.062, -0.126], [-0.054, -0.091]] },
} as const
