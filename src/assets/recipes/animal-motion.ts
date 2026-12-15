// Motion clips and behaviour for the animal kit (docs/craft/animal-kit.md).
// Angles are radians about a joint's own axes: x pitches (positive tips +z down), y yaws, z rolls.
// A mirrored joint takes y and z with the sign of its side, so one line poses both ears or wings.

// bias + swing × sin(2π × (cycles × time / cycleS + phaseTurns))
export type Channel = readonly [bias: number, swing?: number, phaseTurns?: number, cycles?: number]

export interface JointClip { x?: Channel, y?: Channel, z?: Channel, sidePhaseTurns?: number }

// A planted leg's foot is held on the ground through `duty` of its cycle while the body travels
// `stepM`, then lifted `liftM` and swung forward. Travel speed follows: stepM / (duty × cycleS).
export interface LegClip { phaseTurns: number, sidePhaseTurns: number, restZM?: number, staggerM?: number }
export interface GaitClip { stepM: number, duty: number, liftM: number }

export interface AnimalClip {
  restEyes?: number
  cycleS: number
  // Travel speed for clips with no gait, such as flight.
  speedMps?: number
  root?: { lift?: Channel, pitch?: Channel, roll?: Channel }
  gait?: GaitClip
  // Legs named here are planted on the ground. A leg left out is posed by its joints, for lying down or flying.
  legs?: Readonly<Record<string, LegClip>>
  joints?: Readonly<Record<string, JointClip>>
}

export interface Condition {
  threatWithinM?: number
  threatBeyondM?: number
  daylight?: boolean
  rainAbove?: number
  // For animals that need the dry, or that only come out in the wet. It holds at the figure itself, where
  // rainAbove does not, so the two with one figure leave no gap between them.
  rainBelow?: number
}

export interface BehaviorState {
  label: string
  clip: string
  // How the animal moves: stays put, wanders its range, turns to face the threat, or runs from it.
  movement: 'still' | 'wander' | 'face' | 'away'
  dwellS: readonly [shortest: number, longest: number]
  // Where it goes when the dwell runs out, with weights.
  next: Readonly<Record<string, number>>
  // The dwell does not run out while this holds, or while any one of a list holds.
  holdWhile?: Condition | readonly Condition[]
}

// Checked in order every step. The first that holds decides the state.
export interface Reaction { to: string, when: Condition, from?: readonly string[], cue: string }

export interface AnimalBehavior {
  start: string
  // The state an animal is posed in when a simulation has stopped it. Without one, its first still state.
  stopped?: string
  rangeM: number
  turnRadPerS: number
  blendS: number
  browseBlendS?: number
  // When the real animal is most active, for the readout.
  active: string
  // Highwood habitats it lives in, most typical first (ids from the habitat layout).
  habitats: readonly string[]
  clips: Readonly<Record<string, AnimalClip>>
  states: Readonly<Record<string, BehaviorState>>
  reactions: readonly Reaction[]
}

// Leg timings shared between animals.
// A walk in lateral sequence, as deer, foxes and most mammals walk: each hind foot lands, then the fore foot on the same side.
export const deerStand = { fore: { phaseTurns: 0.75, sidePhaseTurns: 0.5 }, hind: { phaseTurns: 0, sidePhaseTurns: 0.5 } } as const
export const deerSquare = { fore: { phaseTurns: 0, sidePhaseTurns: 0 }, hind: { phaseTurns: 0, sidePhaseTurns: 0 } } as const
export const smallBound = { fore: { phaseTurns: 0.5, sidePhaseTurns: 0.05 }, hind: { phaseTurns: 0, sidePhaseTurns: 0.05 } } as const
export const foxTrot = { fore: { phaseTurns: 0, sidePhaseTurns: 0.5 }, hind: { phaseTurns: 0.5, sidePhaseTurns: 0.5 } } as const
export const birdStand = { leg: { phaseTurns: 0, sidePhaseTurns: 0.5 } } as const
