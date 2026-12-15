// One Catmull–Clark refinement for a closed control cage. Channels may also
// include colour or joint weights. All channels use the same local averages.
const edgeEnds = 2

function mean(points: number[][], ring: number[]) {
  const centre = Array<number>(points[ring[0]].length).fill(0)
  for (const id of ring) {
    const row = points[id]
    for (let i = 0; i < row.length; i++) centre[i] += row[i] / ring.length
  }
  return centre
}

export function subdivide(points: number[][], faces: number[][]) {
  const centres = faces.map((face) => mean(points, face))
  const rows = [...points, ...centres]
  const neighbours = points.map(() => [] as number[])
  const edges = new Map<number, number>()
  const quads: number[][] = []
  function mid(a: number, b: number, centre: number) {
    const key = Math.min(a, b) * points.length + Math.max(a, b)
    const prior = edges.get(key)
    if (prior === undefined) {
      // Retain the first centre here until the adjacent face arrives.
      edges.set(key, rows.length)
      return rows.push([centre]) - 1
    }
    const [other] = rows[prior]
    rows[prior] = mean(rows, [a, b, centre, other])
    return prior
  }
  faces.forEach((face, index) => {
    const centre = points.length + index
    const n = face.length
    const between = face.map((a, i) => mid(a, face[(i + 1) % n], centre))
    face.forEach((a, i) => {
      neighbours[a].push(centre, face[(i + 1) % n])
      quads.push([a, between[i], centre, between[(i + n - 1) % n]])
    })
  })
  // (F + 2R + (n - 3)P) / n, with R the mean of the edge midpoints.
  const source = rows.slice()
  neighbours.forEach((ring, i) => {
    if (!ring.length) return
    const valence = ring.length / edgeEnds
    const mix = edgeEnds / valence
    rows[i] = mean(source, ring).map((v, j) => v * mix + points[i][j] * (1 - mix))
  })
  if ((rows.length - centres.length - points.length) * edgeEnds !== quads.length || rows.some((row) => row.length !== points[0].length)) {
    throw new Error('The control cage must have two faces at every edge')
  }
  const triangles: number[] = []
  for (const [a, b, c, d] of quads) {
    triangles.push(a, b, c, c, d, a)
  }
  return { rows, triangles }
}
