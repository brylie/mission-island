import { URL } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { propertySizes } from '../src/assets/geometry/workbench-properties.ts'
import { boundary, centre, contains, intersection, largestPatch, properties, structures, survey } from '../src/workbench/property-survey.ts'
import { loftDeck } from '../src/boat-loft.ts'
import { backPath } from '../src/worlds/starter/residents/wren-route.ts'
import { distanceToRoute } from '../src/routes.ts'
import { buildings } from '../src/world.ts'

test('every Juniper property matches the master plan and only unsited trials need a pin', () => {
  const plan = readFileSync(new URL('../docs/design/juniper-island.md', import.meta.url), 'utf8')
  const rows = [...plan.split('### Property area schedule')[1].matchAll(/^\| ([^|]+) \| ([\d,]+) \(([\d.]+) × ([\d.]+)\)/gm)]
  assert.equal(rows.length, 37)
  assert.equal(new Set(propertySizes.map((p) => p.id)).size, rows.length)
  assert.deepEqual(propertySizes.map(({ name, w, d }) => [name, w * d, w, d]), rows.map(([, name, gross, w, d]) => [name, Number(gross.replaceAll(',', '')), Number(w), Number(d)]))
  assert.deepEqual(propertySizes.filter((p) => !centre(p)).map((p) => p.id), ['home', 'stables'])
  for (const shell of buildings) {
    const lot = properties.find((p) => p.site.id === shell.frontage)
    assert.ok(lot && contains(lot, shell))
    assert.ok(structures.includes(shell))
  }
})

test('buildings facing east or west are square, so the survey can use their stored width and depth', () => {
  for (const { frontage, heading = 0, w, d } of buildings) {
    if (Math.abs(Math.sin(heading)) > 0.5) assert.equal(w, d, frontage + ' needs an oriented footprint in the property survey')
  }
})

test('the movable home trial uses the entire gross plot and leaves existing sites untouched', () => {
  const home = propertySizes.find((s) => s.id === 'home')
  assert.equal(boundary(home), undefined)
  const trial = boundary(home, { x: 10, z: 12 })
  assert.equal(trial.w * trial.d, 1440)
  assert.equal(intersection(trial, boundary(home, { x: 50, z: 12 })), 0)
  assert.equal(intersection(trial, boundary(home, { x: 30, z: 12 })), 720)
  assert.equal(centre(home), undefined)
})

test('expansion is the largest unbroken rectangle and cannot bridge a path', () => {
  const plot = { x: 3, z: 1.5, w: 6, d: 3 }
  const split = [true, true, false, true, true, true]
  assert.deepEqual(largestPatch([split, split, split], plot), { x: 4.5, z: 1.5, w: 3, d: 3 })
  assert.equal(largestPatch([[false]], plot), undefined)
  assert.deepEqual(largestPatch([[true, true], [true, true]], plot), plot)
})

test('tea room keeps its current shell distinct from open land, neighbour claims and the public entry', () => {
  const tea = properties.find((p) => p.site.id === 'tea')
  const result = survey(tea.site, tea)
  const shell = buildings.find(({ frontage }) => frontage === 'tea')
  assert.ok(Math.abs(result.footprint - shell.w * shell.d) < 1e-9)
  assert.ok(result.usable > 0 && result.usable < tea.w * tea.d - result.footprint)
  assert.ok(result.patch.w * result.patch.d <= result.usable)
  for (const p of result.open) {
    assert.ok(!structures.some((s) => contains(s, p)))
    assert.ok(!result.neighbours.some((n) => contains(n, p)))
    assert.ok(Math.abs(p.x - tea.x) > 1 || p.z < tea.z - shell.d / 2 - 1.5 || p.z > tea.z - shell.d / 2)
  }
})

test('the shared lawn counts the part of the Weather Boat deck within its provisional boundary', () => {
  const lawn = properties.find((p) => p.site.id === 'lawn')
  const result = survey(lawn.site, lawn)
  assert.ok(result.footprint > 0)
  assert.equal(result.footprint, intersection(lawn, loftDeck))
  assert.ok(!result.open.some((p) => contains(loftDeck, p)))
})

test('Wren can still take the detour behind the cottage even when the gate is shut', () => {
  const wren = properties.find((p) => p.site.id === 'wren')
  const result = survey(wren.site, wren)
  const landing = { x: wren.x, z: wren.z + 3.9 / 2 + 0.75, w: 2, d: 1.5 }
  assert.ok(result.open.length)
  assert.ok(result.open.every((p) => !contains(landing, p) && distanceToRoute(p, backPath) > 0.6))
})
