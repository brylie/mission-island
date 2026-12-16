// Regenerate with node --experimental-strip-types scripts/survey-juniper.mjs
import { Buffer } from 'node:buffer'
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { fieldPlates as p } from '../src/assets/recipes/field-plates.ts'
import { pngFormat } from '../src/assets/geometry/island-preview.ts'
import { bankSprays } from '../src/bank-sprays.ts'
import { highwoodPlanting } from '../src/worlds/starter/highwood-planting.ts'
import { highwoodGroundAt, habitatFromGround, dominantHabitat } from '../src/worlds/starter/highwood-habitat.ts'
import { onHighwood } from '../src/worlds/starter/highwood-habitat-source.ts'
import { streamReaches, watersheds, watershedAt } from '../src/worlds/starter/highwood-streams.ts'
import { roadCulverts } from '../src/roads.ts'
import { starterRoads } from '../src/worlds/starter/layout/roads.ts'
import { starterFords } from '../src/worlds/starter/layout/fords.ts'
import { sampleRoad } from '../src/road-shape.ts'
import { distance } from '../src/world.ts'
import { groundHeight, waterLevel } from '../src/terrain.ts'
import { listeningPlaces } from '../src/worlds/starter/layout/wildlife.ts'
import { listeningSites } from '../src/woodland-sites.ts'

const digits = 1
const maxChannel = 255
const hectare = 10000
const half = 0.5
const across = 2
const { columns, rows, step, west, north, scale, ink, paper, margin, heading, base, tiny, stake } = p
const width = columns * scale
const height = rows * scale
const span = scale / step
const location = (x, z) => [(x - west) * span, (north - z) * span]
const band = (value, breaks) => breaks.filter((from) => value >= from).length
const stroke = (path, colour, weight) => {
  const d = path.map(({ x, z }) => location(x, z).map(Math.round).join(',')).filter((v, i, a) => v !== a[i - 1])
  return `<path d="M${d.join(' ')}" fill="none" stroke="${colour}" stroke-width="${weight}"/>`
}
const marks = (points, colour, size) => points.map(({ x, z }) => {
  const [u, v] = location(x, z)
  return `<circle cx="${Math.round(u)}" cy="${Math.round(v)}" r="${size}" fill="${colour}" stroke="${paper}"/>`
}).join('')
const count = (values) => {
  const result = new Map()
  for (const value of values) result.set(value, (result.get(value) ?? 0) + 1)
  return result
}
function rgb(hex, delta = 0) {
  return [...Buffer.from(hex.slice(1), 'hex')].map((c) => Math.round(Math.max(0, Math.min(maxChannel, c + delta))))
}
function chunk(type, data) {
  const { lengthBytes, crcBytes } = pngFormat
  const body = Buffer.concat([Buffer.from(type), data])
  const length = Buffer.alloc(lengthBytes), crc = Buffer.alloc(crcBytes)
  length.writeUInt32BE(data.length)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}
function raster(cells) {
  const { channels } = pngFormat
  const h = Buffer.alloc(pngFormat.headerBytes)
  h.writeUInt32BE(columns)
  h.writeUInt32BE(rows, pngFormat.heightOffset)
  h[pngFormat.bitDepthOffset] = pngFormat.bitDepth
  h[pngFormat.colourTypeOffset] = pngFormat.truecolour
  const stride = columns * channels + 1
  const bytes = Buffer.alloc(rows * stride)
  cells.forEach((v, i) => {
    bytes.set(v, i * channels + Math.floor(i / columns) + 1)
  })
  const png = Buffer.concat([Buffer.from(pngFormat.signature), chunk('IHDR', h), chunk('IDAT', deflateSync(bytes)), chunk('IEND', Buffer.alloc(0))])
  return `<image width="${width}" height="${height}" href="data:image/png;base64,${png.toString('base64')}"/>`
}

const patches = highwoodPlanting()
const bin = (x, z) => Math.floor(x / p.plantBin) + '/' + Math.floor(z / p.plantBin)
const density = count(patches.filter((v) => v.layer === 'understory').map(({ x, z }) => {
  const [u, v] = location(x, z)
  return bin(u / scale, v / scale)
}))
const data = Array.from({ length: columns * rows }, (_, i) => {
  const u = i % columns, v = Math.floor(i / columns)
  const point = { x: west + (u + half) * step, z: north - (v + half) * step }
  const elevation = groundHeight(point)
  if (elevation <= waterLevel) return undefined
  const land = onHighwood(point)
  const ground = highwoodGroundAt(point)
  const shade = (groundHeight({ x: point.x + step, z: point.z - step }) - elevation) / step
  const light = p.burnish * Math.max(-1, Math.min(1, shade))
  return {
    slope: rgb(p.slopes[band(ground.slope, p.slopeBreaks)], light),
    water: rgb(p.moisture[Math.min(p.moisture.length - 1, Math.floor(ground.wetness * p.moisture.length))], light * p.shine),
    under: rgb(p.succession[band(density.get(bin(u, v)) ?? 0, p.layerBreaks)]),
    cover: land ? dominantHabitat(habitatFromGround(ground)) : undefined,
  }
})
function map(style) {
  return raster(data.map((item, index) => {
    if (!item) return rgb(p.sea)
    if (item.cover) return style(item)
    const diagonal = index % columns + Math.floor(index / columns)
    return rgb(diagonal % p.interval < p.stripe ? p.hatch : p.human)
  }))
}
const creeks = streamReaches.map((r) => stroke(r.points, p.creek, p.trunk)).join('')
const roads = starterRoads.map((road) => ({ road, route: sampleRoad(road) }))
const tracks = roads.map(({ route }) => stroke(route, p.roads, p.stroke)).join('')
const water = roadCulverts()
const locations = p.places.map(([x, z, title, dx, dy]) => {
  const [u, v] = location(x, z)
  return `<g transform="translate(${u} ${v})"><circle r="3"/><path d="M0 0L${dx} ${dy}" stroke="${ink}"/><text x="${dx}" y="${dy}" stroke="${paper}" stroke-width="4" paint-order="stroke" text-anchor="${dx < 0 ? 'end' : 'start'}">${title}</text></g>`
}).join('')
function panel(col, row, title, caption, image, key, note) {
  const scaleBar = p.bar * span
  const gap = width / key.length
  const legend = key.map(([colour, name], i) => `<g transform="translate(${i * gap} ${base})">
    <rect width="${p.swatch}" height="${p.swatch}" y="-11" fill="${colour}"/>
    <text x="${p.swatch + p.keyGap}">${name}</text></g>`).join('')
  return `<g transform="translate(${col * p.width + margin} ${row * p.height})">
    <text y="29" font-size="${p.headingSize}">${title}</text><text font-weight="400" y="51">${caption}</text>
    <g transform="translate(0 ${heading})">${image}
      <text x="${width - margin}" text-anchor="end" y="30">N ↑</text>
      <rect x="${margin}" y="${margin}" width="20" height="14" fill="url(#hatch)"/>
      <text x="${margin + p.keyIndent}" y="${margin + p.swatch}">Designed coast</text>
      <rect x="${margin}" y="${height - margin}" width="${scaleBar}" height="4"/>
      <text x="${margin}" y="${height - margin - p.keyGap}">${p.bar} m</text>
    </g>
    ${legend}
    <text y="589" font-weight="400">${note}</text>
  </g>`
}
const labels = (colours, names) => colours.map((c, i) => [c, names[i]])
const trees = listeningSites()
const poles = starterFords.map((f) => f.at)
const plate = `<svg xmlns="http://www.w3.org/2000/svg" width="${p.width * across}" height="${p.height * across}" viewBox="0 0 ${p.width * across} ${p.height * across}" font-family="Helvetica,Arial,sans-serif" font-size="${tiny}" font-weight="600" fill="${ink}">
<title>Juniper Island • Land and water inventory</title>
<defs><pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${p.human}"/><path d="M-5 5L5 -5M0 10L10 0M5 15L15 5" stroke="${p.hatch}" stroke-width="3"/></pattern></defs>
<rect width="100%" height="100%" fill="${paper}"/>
${panel(0, 0, p.elevation, 'Rise over run on the generated ground. Shading follows local relief.', map((item) => item.slope) + tracks + locations, labels(p.slopes, ['0–8%', '8–15%', '15–30%', '30–60%', '60–100%', '100%+']), 'The rust lines are the forest roads and west track. Hatching marks land outside the habitat survey.')}
${panel(1, 0, p.flow, 'Relative soil water in fifths, with stream reaches, roads and crossing works.', map((item) => item.water) + creeks + tracks + marks(water.map((c) => c.inlet), p.crossing, p.contact) + marks(poles, ink, stake), labels(p.moisture, ['Drier', 'Low', 'Middle', 'High', 'Wetter']), 'Orange dots mark drainage pockets. The dark dot at the mouth of Alder Creek marks the ford.')}
${panel(0, 1, p.habitat, 'Strongest habitat weight at each sample. Neighbouring types blend on the ground.', map((item) => rgb(p.vegetation[item.cover][0])) + tracks, Object.values(p.vegetation), 'A rocky shoulder may still carry shrubs. The open classes include places between trees.')}
${panel(1, 1, p.cover, 'Understorey placements per 12 × 12 m square, with retained deadwood and listening places.', map((item) => item.under) + creeks + tracks + marks(patches.filter((v) => v.layer === 'deadwood'), '#b56645', p.stroke) + marks(trees, ink, stake), [...labels(p.succession, ['None', '1–4', '5–9', '10+']), ['#b56645', 'Deadwood'], [ink, 'Wildlife']], 'Dark dots mark the seed sites for woodland visitors. The animals move beyond them.')}
</svg>\n`
writeFileSync('docs/design/juniper-field-plates.svg', plate)

const records = (values, fn) => values.map(fn).join('\n')
const enters = (list) => [...count(list).entries()].sort((a, b) => b[1] - a[1])
const habitats = enters(data.flatMap((item) => item?.cover ? [item.cover] : []))
const cells = Math.pow(step, across)
const position = (point) => point ? Math.round(point.x) + ', ' + Math.round(point.z) : 'No outlet'
const length = (route) => route.slice(1).reduce((s, at, i) => s + distance(at, route[i]), 0)
const area = (m) => (m / hectare).toFixed(digits)
const ledger = `# Juniper • survey ledger

**Game measurements · 16 December 2026.** Use these numbers to compare the cost and reach of different layouts. Generated with [survey-juniper.mjs](../../scripts/survey-juniper.mjs). Read alongside the [field plan](juniper-stewardship.md). Positions use east and north in metres. Only the displayed numbers are rounded.

## Highwood

Dominant habitat in a ${step} m sample grid. A hectare means 10,000 square metres in game space. The sampled area excludes the designed south, the sea and the first 20 cm of exposed land. The layer counts include all ${patches.length} placements from the Highwood bake. There are also ${bankSprays().length} local shrubs and saplings by the ledges at Lantern Water, excluded from those counts. Individual templates or draws in a single view are different measures.

| Habitat | Samples | Approx. ha |
| --- | ---: | ---: |
${records(habitats, ([id, n]) => `| ${id} | ${n} | ${area(n * cells)} |`)}

| Layer and model | Placed |
| --- | ---: |
${records(enters(patches.map((v) => v.layer + ' · ' + v.species)), ([id, n]) => `| ${id} | ${n} |`)}

## Listening places

The last column reports access to the deer model. Sightings depend on the animals' movements and the approach.

| Place | Origin | East, north (m) | Seed | Deer |
| --- | --- | --- | ---: | --- |
${records(trees, (site) => `| ${site.id} | ${listeningPlaces.some((place) => place.id === site.id) ? 'Authored' : 'Survey'} | ${position(site)} | ${site.seed} | ${site.deer ? 'Yes' : 'No'} |`)}

## Roads

Centreline in plan, sampled at the game's road spacing. The numbers omit rise and the paved village streets.

| Route | Metres | Pockets | With outlet |
| --- | ---: | ---: | ---: |
${records(roads, ({ road, route }) => {
  const work = water.filter((c) => c.road === road.id)
  return `| ${road.name} | ${Math.round(length(route))} | ${work.length} | ${work.filter((c) => c.outlet).length} |`
})}

| Road | Metres along | Inlet | Outlet | Basin |
| --- | ---: | --- | --- | ---: |
${records(water, (c) => `| ${c.road} | ${Math.round(c.along)} | ${position(c.inlet)} | ${position(c.outlet)} | ${watershedAt(c.inlet) ?? 'Outside'} |`)}

## Drainage

${streamReaches.length} reaches, ${streamReaches.filter((r) => r.down < 0).length} terminal reaches. The baked basin index keeps the ${watersheds.length} largest. Zero denotes the unnumbered coastal ground. This reports the catchments before local building, pond and road grading.

| Basin | Outlet | Catchment ha |
| --- | --- | ---: |
${records(watersheds, (basin, i) => `| ${i + 1} | ${position(basin.outlet)} | ${area(basin.areaM2)} |`)}
`
writeFileSync('docs/design/juniper-inventory.md', ledger)
