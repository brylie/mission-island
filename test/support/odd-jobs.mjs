import { oddSite, oddSubject } from '../../src/odd-jobs.ts'
import { walkingHeight } from '../../src/terrain.ts'
import { jobBoard } from '../../src/jobs.ts'
import { player, setup, tokens } from './game-harness.mjs'

export const boardSpot = { x: jobBoard.x, z: jobBoard.z - 1.6 }

// A crew past the starter shift, standing at the board, with the live host state to arrange.
export function oddCrew(t, { size = 1, arrange, islandTime = 10, playtest } = {}) {
  const players = Array.from({ length: size }, (_, id) => player(id, { x: boardSpot.x + id, z: boardSpot.z }))
  const host = setup(t, {
    players,
    playtest,
    arrange(save) {
      save.world.mission = 'complete'
      save.world.fire = 0
      save.islandTime = islandTime
      save.world.events.nextFireAt = 1e9
      arrange?.(save)
    },
  })
  const crew = players.map((_, id) => host.join(tokens[id]))
  const state = host.game.tick()
  const stand = (id, point) => {
    Object.assign(state.players[id], { x: point.x, z: point.z, y: walkingHeight(point), grounded: true })
    host.advance()
  }
  const act = (id, action, task, index = 0) => {
    crew[id].request('interact', { choice: { action, subject: oddSubject(task, index) } })
    host.advance()
  }
  // Works every waiting spot, then hands in if the job asks for it.
  const workAll = (id, task) => {
    const site = oddSite(task)
    task.spots.forEach((spot, index) => {
      if (spot.by !== null) return
      stand(id, site.spots[spot.at])
      act(id, 'odd-spot', task, index)
    })
  }
  return { ...host, crew, state, stand, act, workAll, notices: (id = 0) => crew[id].messages.filter(({ type }) => type === 'odd-job') }
}
