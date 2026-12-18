import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { midTrail, westBends, westKit, westPine, westShelter, westTarget } from '../src/west-walk.ts'
import { distance } from '../src/world.ts'

// Recompute the pin while walking, so an early switch that cuts a
// corner through a trunk fails even if the exact endpoints are clear.
function follow(west, start, pins) {
  const state = { greenLife: { west }, players: [] }
  const player = { ...start }
  let index = 0
  for (let i = 0; i < 1500; i++) {
    assert.ok(canOccupyGround(player, 0.72, 0), JSON.stringify(player))
    const target = westTarget(state, player)
    if (distance(target, pins[index]) > 0) index++
    assert.ok(pins[index] && !distance(target, pins[index]), JSON.stringify({ player, target, pins }))
    const gap = distance(player, target)
    if (gap < 0.1 && index === pins.length - 1) return
    player.x += (target.x - player.x) * 0.1 / gap
    player.z += (target.z - player.z) * 0.1 / gap
  }
  assert.fail('Pin never reached the destination')
}

test('marking, meeting and recovering Jo follow the clear trail in both directions', () => {
  const [pine, rock] = westBends
  follow({ kit: true, strips: [null, null] }, westKit, [westPine, pine.spots[0]])
  for (const a of [0, 1]) {
    const first = pine.spots[a]
    follow({ kit: true, strips: [a, null] }, first, [midTrail, rock.spots[0]])
    for (const b of [0, 1]) {
      const second = rock.spots[b]
      const west = { kit: true, strips: [a, b] }
      follow({ ...west, outcome: 'crew' }, westKit, [westPine, first, midTrail, second, westShelter])
      follow(west, second, [midTrail, first, westPine])
      for (const guiding of [true, false]) {
        follow({ ...west, outing: { along: 0, guiding } }, westShelter, [second, midTrail, first, westPine])
      }
    }
  }
})
