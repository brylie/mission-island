export const gullReview = {
  perch: { x: 0, y: 0.705, z: 0, heading: 0 },
  piling: { diameter: 0.43, sides: 7 },
  conditions: { clear: { hour: 12, rain: 0 }, wet: { hour: 12, rain: 1 }, dusk: { hour: 18, rain: 0 } },
  angle: 0.48,
} as const

export const juniperNatureReview = {
  clearingOffset: { x: 5, z: -3 },
  maxGrowthSeed: 9999,
  scalePercent: { value: 100, min: 28, max: 120, step: 1 },
} as const

export const animalKitReview = {
  durationS: 90,
  angle: 0.62,
  cameraBodyLengths: 3,
  // A small animal that flies well above its own length is framed by its flight height instead.
  cameraFlightHeights: 1.6,
  // The hare and fox keep the addresses of the studies they replace.
  subjectIds: { 'mountain-hare': 'hare', 'red-fox': 'fox' } as Readonly<Record<string, string>>,
  // The walker slider's top value means nobody is near.
  walker: { value: 60, min: 1, max: 60, step: 1, heightM: 1.75, widthM: 0.42, color: '#d9713c' },
  // The island's day runs from 6 to 18 (src/weather.ts), so dusk here is the last light before it.
  hours: { dawn: 6.5, noon: 12, dusk: 17.5, night: 23 },
  rainPercent: { value: 0, min: 0, max: 100, step: 5 },
  maxSeed: 9999,
  // Where on Highwood each habitat's animals are shown at player scale: a gently sloping spot of dry land, clear of
  // the roads, where the island's habitat model (highwood-habitat.ts) gives that habitat the strongest claim. A test holds each one to it.
  habitatSites: {
    pinewood: { x: -219, z: 457, name: 'Pine Draw' },
    edge: { x: -275, z: 345, name: 'a gap in the wood by Alder Creek' },
    birch: { x: -435, z: 306, name: 'Birch Flats' },
    heath: { x: -185, z: 380, name: 'the heath on Fallow Ridge' },
    ridge: { x: -145, z: 270, name: 'the ridge below Cairn Summit' },
    bracken: { x: -255, z: 330, name: 'the bracken slope above Alder Creek' },
    wet: { x: -340, z: 260, name: 'the wet woodland above West Cove' },
    shore: { x: -338, z: 222, name: 'West Cove' },
  } as Readonly<Record<string, { x: number, z: number, name: string }>>,
  // Ground marks that slide under a travelling animal, so a sliding foot shows.
  marks: { perSide: 7, spacingBodyLengths: 0.45, sizeBodyLengths: 0.07, thicknessM: 0.004, color: '#55695f' },
  joint: { sizeBodyLengths: 0.035, color: '#f2c14e' },
} as const
