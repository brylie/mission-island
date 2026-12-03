// Where a road fords a stream instead of crossing it on a culvert: the road dips to the stream
// bed over `lengthM`, its surface `liftM` above the lowest ground there, so the water runs
// over it rather than ponding behind a fill. `at` is a point on the road's centreline.

export const starterFords = [
  // Alder Creek's ford on the west track, just above the creek's mouth, where the banks are low enough for a track.
  { id: 'alder-ford', name: 'Alder Creek ford', road: 'west-track', at: { x: -430, z: 234 }, lengthM: 14, liftM: 0.1 },
] as const
