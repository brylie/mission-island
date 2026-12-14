import { grounds, playPieces } from '../assets/geometry/recreation'
import { pitches } from '../playgrounds'
import { newPlayground, type Ground } from '../recreation'
import { stepPlay, toss } from '../simulation/playground'
import { walkingHeight } from '../terrain'
import type { Values } from './subject'

const percent = 100
const degrees = 180
const release = 0.53
const settle = 6.7
const preset = (name: string) => name !== 'Pallino'

// Landmarks and motion come from the production build. At normal speed
// step only the elapsed interval. A seek reconstructs one bounded throw.
export function previewCourt() {
  let game = newPlayground()
  let key = ''
  let past = 0
  return (time: number, values: Values) => {
    const site = values.pitch as Ground
    const signature = [site, values.effort, values.direction].join('/')
    const now = Math.max(0, Math.min(settle, time - release))
    const id = playPieces.findIndex((p) => p.site === site && preset(p.name))
    if (signature !== key || now < past) {
      key = signature
      game = newPlayground()
      past = 0
    }
    const ball = game.pieces[id]
    if (now > 0 && !past) {
      const start = pitches[site]
      const aim = start.heading + Number(values.direction) * Math.PI / degrees
      toss(ball, { ...start, id: 0, y: walkingHeight(start) }, aim, Number(values.effort) / percent)
    }
    if (now > past) stepPlay(game, now - past)
    past = now
    const current = ball.asleep ? 'At rest' : 'In play'
    const result = ball.scored ? site === 'shoes' ? 'Ringer' : ball.bank ? 'Bank shot' : 'Basket' : current
    return { game, label: grounds[site].title + ' · ' + result }
  }
}
