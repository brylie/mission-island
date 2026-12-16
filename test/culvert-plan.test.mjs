import assert from 'node:assert/strict'
import { test } from 'node:test'
import { headwaters } from '../src/assets/geometry/headwaters.ts'
import { culvertModel } from '../src/assets/geometry/culverts.ts'
import { roadSurfaceModel } from '../src/assets/geometry/route-profiles.ts'
import { dropRimRise, planCulverts } from '../src/assets/culvert-plan.ts'
import { roadClearance, roadCulverts, roadEarthworks, roadSurfaceSource } from '../src/roads.ts'

const roads = { clearance: roadClearance, carriageway: (point) => roadSurfaceSource.fieldsAt(point).carriageway, earthworks: roadEarthworks }

test('the Headwaters grate fits a generated inlet and the tidied verge stays off the road', () => {
  const culverts = roadCulverts()
  const { grate, pile, bed, branch } = headwaters
  const inlet = planCulverts(culverts, roads).find(({ at }) => at.x === grate.x && at.z === grate.z)
  assert.equal(inlet.kind, 'drop-inlet')
  assert.ok(dropRimRise > roadSurfaceModel.lift)
  assert.equal(culverts[inlet.culvert].road, 'headwaters')
  assert.ok(Math.abs(Math.atan2(inlet.facing.x, inlet.facing.z) - grate.yaw) < 0.02)
  assert.ok(roads.carriageway(branch) < 0)
  assert.ok(roads.carriageway(pile) > 1.4 && roads.carriageway(bed) > 0.6)
})

test('every culvert with an outlet has an outlet structure below the road, apart from its inlet', () => {
  const culverts = roadCulverts()
  const ends = planCulverts(culverts, roads)
  const missing = []
  culverts.forEach((culvert, index) => {
    if (!culvert.outlet) return
    const outlet = ends.find((end) => end.culvert === index && end.kind === 'outlet')
    // A shared outlet: another culvert's outlet structure stands where this one's would.
    const shared = ends.some((end) => end.kind === 'outlet' && end.culvert !== index && Math.hypot(end.at.x - culvert.outlet.x, end.at.z - culvert.outlet.z) < culvertModel.shareM + culvertModel.searchM)
    if (!outlet && !shared) missing.push(`${culvert.road} at ${culvert.along.toFixed(0)} m`)
    if (outlet) assert.ok(Math.hypot(outlet.at.x - culvert.inlet.x, outlet.at.z - culvert.inlet.z) > culvertModel.shareM, `${culvert.road} at ${culvert.along.toFixed(0)} m: outlet on its inlet`)
  })
  assert.deepEqual(missing, [])
  // Every end stands off the carriageway.
  assert.deepEqual(ends.filter((end) => roads.carriageway(end.at) <= 0).map((end) => end.kind), [])
})
