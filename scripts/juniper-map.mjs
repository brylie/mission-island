// Run from the repository root with node --experimental-strip-types scripts/juniper-map.mjs
import { writeFileSync } from 'node:fs'
import { shorelineLoops } from '../src/shoreline.ts'
import { roadKinds } from '../src/assets/geometry/road-kinds.ts'
import { sampleRoad } from '../src/road-shape.ts'
import { buildings, extinguisherStations } from '../src/world.ts'
import { roads, walkways, footpaths } from '../src/routes.ts'
import { starterRoads } from '../src/worlds/starter/layout/roads.ts'
import { roadSurface } from '../src/assets/geometry/route-profiles.ts'

import { watchSites } from '../src/worlds/starter/layout/places.ts'
import { grounds } from '../src/assets/geometry/recreation.ts'
import { gathering } from '../src/assets/geometry/green-life.ts'
import { loftFootprints } from '../src/boat-loft.ts'
import { greenTrees } from '../src/assets/geometry/seabrook-gardens.ts'
import { juniperPanels } from '../src/assets/recipes/juniper-map.ts'

const precision = 2
const coastInk = 3
const roadInk = 2
const pathInk = 1.7
const casing = 1.5
const half = 0.5
const labelGap = 4
const northInset = 55
const scaleInset = 18
const captionInset = 26
const points = (line) => line.map(({ x, z }) => x.toFixed(precision) + ',' + (-z).toFixed(precision)).join(' ')
function panel(left, top, width, height, west, north, scale, bar, title, labels) {
  const x = (east) => (east - west) * scale
  const y = (up) => (north - up) * scale
  const strokes = (line, color, size) => '<polyline points="' + points(line) + '" fill="none" stroke="' + color + '" stroke-width="' + size + '"/>'
  return `<svg x="${left}" y="${top}" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#b9dbe0"/>
    <g transform="translate(${x(0)} ${y(0)}) scale(${scale})" stroke-linejoin="round">
      <path fill-rule="evenodd" d="${shorelineLoops().map((loop) => 'M' + points(loop.points) + 'Z').join(' ')}"  fill="#d2dfb6" stroke="#fff3cd" stroke-width="${coastInk / scale}"/>
      ${starterRoads.map((road) => strokes(sampleRoad(road), '#ad794f', Math.max(roadInk / scale, roadKinds[road.kind].width))).join('')}
      ${roads.map((line) => strokes(line, '#596764', roadSurface.width)).join('')}
      ${[...walkways, ...footpaths].map(({ points, width }) => strokes(points, '#859a7d', Math.max(pathInk / scale, width) + casing / scale)).join('')}
      ${[...walkways, ...footpaths].map(({ points, width }) => strokes(points, '#fff8e6', Math.max(pathInk / scale, width))).join('')}
      ${Object.values(grounds).map(({ x, z, w, d, paint }) => `<rect x="${x - w * half}" y="${-z - d * half}" width="${w}" height="${d}" fill="${paint}" stroke="#fff9ec" stroke-width=".2"/>`).join('')}
      ${buildings.map(({ x, z, w, d, roof }) => `<rect x="${x - w * half}" y="${-z - d * half}" width="${w}" height="${d}" fill="${roof}"/>`).join('')}
      ${greenTrees.map(([x, z]) => `<circle cx="${x}" cy="${-z}" r="1.2" fill="#728c54"/>`).join('')}
      ${[...loftFootprints, gathering.stall, gathering.bench, gathering.bell].map(({ x, z, w, d }) => `<rect x="${x - w * half}" y="${-z - d * half}" width="${w}" height="${d}" fill="#b46935"/>`).join('')}
      ${watchSites.map(({ x, z }) => `<path d="M${x} ${-z}l-2 4h4Z" fill="#20454b"/>`).join('')}
      ${extinguisherStations.map(({ x, z }) => `<circle cx="${x}" cy="${-z}" r=".5" fill="#bb3726"/>`).join('')}
    </g>
    ${labels.map(([east, up, label, dx, dy]) => `<g transform="translate(${x(east)} ${y(up)})">
      <path d="M0 0 L${dx} ${dy}" stroke="#20454b"/><circle r="3" fill="#20454b"/>
      <text x="${dx}" y="${dy - labelGap}" text-anchor="${dx < 0 ? 'end' : 'start'}" stroke="#fff9ec" stroke-width="4" paint-order="stroke">${label}</text></g>`).join('')}
    <rect width="100%" height="38" fill="#1d4346"/><text x="15" y="25" fill="white">${title}</text>
    <text x="${width - northInset}" y="25" fill="white">N ↑</text>
    <path d="M18 ${height - scaleInset} h${bar * scale}" stroke="#20454b" stroke-width="4"/>
    <text x="18" y="${height - captionInset}">${bar} m</text></svg>`
}

const map = `<svg xmlns="http://www.w3.org/2000/svg" width="1300" height="1216" font-family="Helvetica, sans-serif" font-weight="600" font-size="16" fill="#15393c">
<rect width="100%" height="100%" fill="#fff9ec"/>
${juniperPanels.map((spec) => panel(...spec)).join('\n')}
</svg>\n`
writeFileSync('docs/design/juniper-map.svg', map)
