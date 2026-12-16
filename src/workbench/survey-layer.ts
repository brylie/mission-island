import { chart as c } from '../assets/geometry/observer-chart'
import { distance, type Point } from '../world'

export interface Survey { points: Point[], yaw: number }

export function surveyLayer(ink: CanvasRenderingContext2D, screen: (p: Point) => Point) {
  let stations: { point: Point, label: Point }[] = []
  function draw(pin: Point, survey?: Survey) {
    stations = []
    if (!survey) return
    const focus = screen(pin)
    const direction = survey.yaw - Math.PI * c.half
    ink.save()
    ink.beginPath()
    ink.moveTo(focus.x, focus.z)
    ink.arc(focus.x, focus.z, c.drift, direction - c.fanAngle, direction + c.fanAngle)
    ink.closePath()
    ink.fillStyle = c.fanTint
    ink.strokeStyle = c.surveyTint
    ink.lineWidth = 1
    ink.fill()
    ink.stroke()
    survey.points.forEach((point, i) => {
      const p = screen(point)
      if (distance(p, focus) < c.halo) {
        ink.beginPath()
        ink.moveTo(p.x - c.dot, p.z - c.dot)
        p.x -= c.margin
        p.z -= c.margin
        ink.lineWidth = c.twig
        ink.stroke()
      }
      stations.push({ point, label: p })
      ink.beginPath()
      ink.arc(p.x, p.z, c.large, 0, Math.PI * c.ratio)
      ink.fillStyle = c.ink
      ink.fill()
      ink.lineWidth = c.line
      ink.fillStyle = ink.strokeStyle = c.surveyTint
      ink.stroke()
      ink.fillText(String(i + 1), p.x, p.z)
    })
    ink.restore()
  }
  return { draw, hit: (p: Point) => stations.find((s) => distance(p, s.label) <= c.large)?.point }
}
