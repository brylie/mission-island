export const triggerGrip = { offsetX: 0.0392, y: -0.5614, z: 0.0111 } as const
// The middle of the curled fingers, where a carried handle runs. Tools sit further out, against the palm.
export const crewHandleGrip = { offsetX: 0.05, y: -0.572, z: 0.0125 } as const
export const crewToolGrip = { offsetX: 0.081, y: -0.572, z: 0.0125 } as const

// A hold with its own hand shape. The point is where the hand meets the prop. Then come the curl of
// the fingers, the opening of the thumb, and the turn and bend of the wrist in radians.
// Tray: the palm turns up, the fingers lie under the board and the thumb lies along the end rail.
export const trayGrip = { offsetX: 0.063, y: -0.6, z: 0.117, curl: 0.055, spread: 0, turn: 0.976, bend: 0.797 } as const
// Cup: the point is on the palm, and the cup's own radius is added to reach its middle.
// The swivel lifts the elbow away from the ribs.
export const cupGrip = { offsetX: 0.12, y: -0.573, z: 0.1, curl: 0.55, spread: 0.65, turn: 1.5, bend: 0.32, swivel: 1.55 } as const

export const crewSkiffSeats = [[-0.44, -0.39, 0.25], [0.44, -0.39, 0.25]] as const

export const crewHoe = {
  tilt: -0.8,
  shaft: { centre: [0, -0.36, 0], diameter: 0.068, length: 1.29, sides: 9, color: '#ab784d' },
  blade: { centre: [0, -0.99, 0.08], size: [0.21, 0.082, 0.34], color: '#58716e' },
  soilContact: [0, -1, 0.09],
} as const

export const crewWateringCan = {
  scale: 0.76,
  body: { centre: [0, -0.16, 0.15], size: [0.33, 0.42, 0.32], color: '#608f87' },
  spout: { centre: [0, -0.16, 0.35], size: [0.073, 0.09, 0.25], tilt: -0.35, color: '#6a9990' },
  rose: { centre: [0, -0.13, 0.48], size: [0.117, 0.11, 0.09], color: '#d0ae72' },
  sprayOrigin: [0, -0.13, 0.54],
} as const

export const crewPaddle = {
  shaft: { centre: [0, 0.03, 0], diameter: 0.052, length: 1.8, sides: 8, color: '#8f6746' },
  blade: { centre: [0, -0.96, 0], size: [0.25, 0.4, 0.068], color: '#c29862' },
  waterContact: [0, -1.09, 0],
  // Droplets follow the blade up to this height above the water.
  dripHeight: 0.4,
} as const

export const crewFishingRod = {
  shaft: { centre: [0, -0.6, 0], topDiameter: 0.04, bottomDiameter: 0.013, length: 1.65, sides: 8, color: '#496552' },
  reel: { centre: [0, -0.12, 0.06], size: [0.13, 0.12, 0.09], color: '#cbd4bd' },
} as const
