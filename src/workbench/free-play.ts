import { tickSeconds } from '../simulation/host-clock.ts'
import { grounds, playPieces } from '../assets/geometry/recreation.ts'
import { pitches } from '../playgrounds.ts'
import { newPlayground, type Ground } from '../recreation.ts'
import { stepPlay, toss } from '../simulation/playground.ts'
import { walkingHeight } from '../terrain.ts'
import type { Values } from './subject.ts'

const percent = 100
const degrees = 180
const release = 0.53
const settle = 6.7
const preset = (name: string) => name !== 'Pallino'

// Landmarks and motion come from the production build. At normal speed
// advance whole host ticks including on a seek. The rim is sensitive to
// how each tick is divided into smaller contact steps.
export function previewCourt() {
  let game = newPlayground()
  let key = ''
  let past = 0
  return (time: number, values: Values) => {
    const site = values.pitch as Ground
    const signature = [site, values.effort, values.direction].join('/')
    const now = Math.floor(Math.max(0, Math.min(settle, time - release)) / tickSeconds)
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
    while (past < now) {
      stepPlay(game, tickSeconds)
      past++
    }
    const current = ball.asleep ? 'At rest' : 'In play'
    const result = ball.scored ? site === 'shoes' ? 'Ringer' : ball.bank ? 'Bank shot' : 'Basket' : current
    return { game, label: grounds[site].title + ' · ' + result }
  }
}
