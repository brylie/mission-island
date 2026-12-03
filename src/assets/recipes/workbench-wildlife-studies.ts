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
  // The hare and fox keep the addresses of the studies they replace.
  subjectIds: { 'mountain-hare': 'hare', 'red-fox': 'fox' } as Readonly<Record<string, string>>,
  // The walker slider's top value means nobody is near.
  walker: { value: 60, min: 2, max: 60, step: 1, heightM: 1.75, widthM: 0.42, color: '#d9713c' },
  // The island's day runs from 6 to 18 (src/weather.ts), so dusk here is the last light before it.
  hours: { dawn: 6.5, noon: 12, dusk: 17.5, night: 23 },
  rainPercent: { value: 0, min: 0, max: 100, step: 5 },
  maxSeed: 9999,
  // Where on Highwood each habitat's animals are shown at player scale: a place name from the island layout.
  habitatPlaces: { pinewood: 'pineDraw', edge: 'birchFlats', birch: 'birchFlats', heath: 'fallowRidge', ridge: 'fallowRidge', bracken: 'bracken', wet: 'creekHead', shore: 'westCove' } as Readonly<Record<string, string>>,
  placeNames: { pineDraw: 'Pine Draw', birchFlats: 'Birch Flats', fallowRidge: 'Fallow Ridge', bracken: 'the bracken slope', creekHead: 'the head of Alder Creek', westCove: 'West Cove' } as Readonly<Record<string, string>>,
  // Ground marks that slide under a travelling animal, so a sliding foot shows.
  marks: { perSide: 7, spacingBodyLengths: 0.45, sizeBodyLengths: 0.07, thicknessM: 0.004, color: '#55695f' },
  joint: { sizeBodyLengths: 0.035, color: '#f2c14e' },
} as const
