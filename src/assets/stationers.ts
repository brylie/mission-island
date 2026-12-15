import { coastalProfile } from './coastal-profiles'
import { createIslandMaterial } from '../materials'
import { atlasRibbon } from './atlas-ribbon'
import { counterMap, desktop, panelLight } from './stationers-print'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Material } from '@babylonjs/core/Materials/material'
import type { MeshFactory } from '../island-meshes'
import { stationers as s } from './geometry/stationers'

const half = 0.5
const sides = [-1, 1]
const { cabinet: c, opening, door, wood, worn, ink, marine, dark, honey, buff, cream, red, book, bar, desk, box, legs, shelf, mail, bell, lamp, page } = s

function counter(m: MeshFactory, root: TransformNode, front: number) {
  function block(x: number, y: number, z: number, w: number, h: number, d: number, color: string | Material) {
    return m.box(x, y, front + z, w, h, d, color, root)
  }
  function round(x: number, y: number, z: number, diameter: number, height: number, color: string) {
    return m.cylinder(x, y, front + z, diameter, diameter, height, bell.sides, color, root)
  }
  return { block, round, m, root, front }
}
type Tools = ReturnType<typeof counter>

function cubbies({ block }: Tools) {
  const x = door.x
  block(x, door.y, door.z, ...door.size, marine)
  block(x + door.hinge, door.y, door.size[2] - door.inset, door.brass, door.brass, door.brass, honey)
  for (const [j, y] of shelf.rows.entries()) {
    block(0, y, shelf.inset, desk.width, shelf.slat, opening.depth - shelf.inset + shelf.depths[0], wood)
    for (const [i, dx] of shelf.bins.entries()) {
      if (j === 0) block(dx + shelf.depths[0], (shelf.rows[0] + shelf.rows.at(-1)!) * half, shelf.inset, shelf.slat, shelf.rows.at(-1)! - y, shelf.tab + shelf.depths[0], worn)
      if (j < shelf.rows.length - 1 && (j !== i || !i)) {
        const height = shelf.thick + shelf.lip * (j + i)
        const across = i === j ? -1 : 1
        const reach = across * c.stamp
        block(dx, y + height * half, shelf.inset, shelf.widths[i], height, shelf.depths[j], i === j ? buff : cream).rotation.y = reach
        const spread = shelf.widths[i] + c.button
        block(dx + reach, y + height, shelf.inset - c.button, spread, shelf.lip, shelf.depths[j], [red, c.mint, buff][j]).rotation.y = -reach
      }
      block(dx, y, shelf.inset - shelf.depths[0], shelf.tab, shelf.ticket, shelf.lip, honey)
    }
  }
}

function serviceBell({ m, front, root, round }: Tools) {
  const brass = s.bronze
  const { x, z, foot, base } = bell
  const { y } = desk
  round(x, y + base * half, z, foot, base, dark)
  round(x, y + base, z, foot + mail.seam, c.letter, worn)
  const dome = coastalProfile(m, root, 'Worn service bell', brass.tint, brass.profile, brass.turns)
  dome.position.set(x, y, front + z)
  dome.rotation.x = -Math.PI * half
  const metal = createIslandMaterial(m.scene, 'Spun brass', brass.tint)
  metal.specularColor.set(...brass.glint)
  metal.specularPower = brass.roughness
  dome.material = metal
  round(x, y + brass.collar, z, brass.gleam, brass.line, brass.stain)
  round(x, y + brass.stem, z, c.button, brass.stemHeight, brass.stain)
  m.sphere(x, y + brass.buttonTop, front + z, ...brass.button, honey, root, false, bell.sides)
}

function writing({ block, round, m, root, front }: Tools) {
  const { y } = desk
  desktop(m, root, front)
  const { stroke, pencil, point, lead, pageStack } = s.memories
  const [w, h, length] = stroke
  const nib = length * half
  block(pencil.x, y + h * half, pencil.z, ...stroke, honey).rotation.y = pencil.yaw
  for (const [gap, reach, color] of [[nib + point * half, point, buff], [nib + point + lead * half, lead, ink], [-nib, point, red]] as const) {
    const wide = color === ink ? w * half : w
    block(pencil.x + gap * Math.sin(pencil.yaw), y + h * half, pencil.z + gap * Math.cos(pencil.yaw), wide, h, reach, color).rotation.y = pencil.yaw
  }
  block(page.x, y + pageStack * half, page.z, page.width - page.tongue, pageStack, page.depth - page.tongue, buff)
  block(mail.x, y + mail.y, mail.z, ...mail.size, cream).rotation.y = mail.yaw
  for (const side of sides) {
    block(mail.x + side * mail.wax, y + mail.lift, mail.z, mail.fold, mail.seam, mail.seam, buff).rotation.y = mail.yaw + side * mail.crease
    block(page.x + side * page.width * half * half, y + page.board, page.z, page.width * half, page.board, page.depth, ink)
    block(page.x + side * page.width * half * half, y + pageStack, page.z, page.width * half, page.board, page.depth - mail.seam, cream).rotation.z = side * page.tilt
    block(page.x + side * page.width * half * half, y + page.rise, page.z, page.width * half, page.tongue, page.depth, cream).rotation.z = side * page.tilt
  }
  round(mail.x, y + mail.lift, mail.z, mail.wax, mail.lift, red)
  serviceBell({ block, round, m, root, front })
  counterMap(m, root, front)
  round(lamp.x, y + lamp.base * half, lamp.z, lamp.width, lamp.base, honey)
  round(lamp.x, y + lamp.rise * half, lamp.z, lamp.stem, lamp.rise, worn)
  round(lamp.x, y + lamp.rise, lamp.z, lamp.width - mail.seam, lamp.light, buff)
  round(lamp.x, y + lamp.rise + lamp.light, lamp.z, lamp.width, lamp.shade, marine)
  round(lamp.x, y + lamp.rise + lamp.shade, lamp.z, lamp.brass, lamp.brass, honey)
}

function returns({ block }: Tools) {
  const { x } = book
  const a = s.memories
  for (const side of sides) {
    block(x + side * legs.lateral, box.y, box.front - book.thick, box.copper, box.height - box.slot, box.copper, marine)
    block(x + side * legs.lateral, legs.rail - a.foot, book.z, a.foot, box.copper, a.foot, honey)
    block(x + side * legs.lateral, box.y - box.label, box.front - book.thick - box.inset, a.lock, a.lock, a.lock, honey)
  }
  block(x, legs.rail - a.foot, book.z, box.width - box.slot, legs.size, legs.size, worn)
  block(bar.x, a.support, bar.z * half, legs.size, legs.brace, legs.size, wood).rotation.x = -a.angle
  block(bar.x, bar.y - bar.thick - legs.brace * half, bar.z, legs.size, legs.brace, legs.size, marine)
  block(x, box.y, book.z + box.inset, box.width, box.height, box.depth, marine)
  block(x, box.y, box.front, box.width - box.inset, box.height - box.label, book.thick, ink)
  block(x, box.y, box.front - book.thick, box.width - box.slot, box.slot, box.copper, dark)
  block(x, box.y + box.slot * half, box.front - book.thick, box.width, box.copper, box.slot, honey)
  block(x, box.y - box.slot, box.front - book.thick, a.lettering[0] + box.inset, a.lettering[1] + box.inset, box.copper, honey)
  for (const side of sides) {
    const post = x + side * legs.lateral
    block(post, legs.rail, book.z, legs.size, legs.height, legs.size, wood)
    block(post, legs.rail - legs.height * half, book.z, legs.shoe, legs.shoe, legs.shoe, dark)
    block(post, book.y - legs.inset, book.z * half, legs.size, legs.size, -book.z, worn)
    block(post, box.y, book.z * half, legs.size, legs.brace, legs.size, worn).rotation.x = legs.angle
  }
  block(bar.x, bar.y - bar.thick, bar.z * half, bar.width, legs.size, -bar.z, dark)
  block(bar.x, bar.y - legs.inset - box.slot, bar.z, bar.width - box.slot, box.label, legs.size, marine)
  const { paper: p } = s
  for (let i = 0; i < p.count; i++) {
    block(-p.side, bar.y - p.high - p.gut * i, bar.z - box.copper, p.bar, p.gut, p.depth, [red, cream, marine][i]).rotation.z = p.angle
  }
}

export function postWall(m: MeshFactory, root: TransformNode, material: Material, w: number, h: number, front: number) {
  const tools = counter(m, root, front)
  const { block } = tools
  const side = (w - opening.width) * half
  for (const sign of sides) {
    block((w - side) * half * sign, h * half, -front, side, h, -front - front, material)
    block((opening.width + opening.jamb) * half * sign, opening.height * half, opening.depth * half, opening.jamb, opening.height, opening.depth, wood)
  }
  const cap = h - opening.height
  block(0, h - cap * half, -front, opening.width, cap, -front - front, material)
  const rear = -front - front - opening.depth
  block(0, opening.height * half, opening.depth + rear * half, opening.width, opening.height, rear, material)
  block(0, opening.height * half, opening.depth, opening.width, opening.height, opening.jamb, dark)
  block(0, opening.threshold + shelf.slat * half, desk.z, desk.width, shelf.slat, opening.depth, worn)
  block(0, (desk.y + opening.threshold - desk.thick) * half, desk.z, desk.width, desk.y - opening.threshold - desk.thick, desk.depth - desk.thick, marine)
  for (const ledge of [desk, bar, book]) block(ledge.x, ledge.y - ledge.thick * half, ledge.z, ledge.width, ledge.thick, ledge.depth, worn)
  const toe = desk.z - desk.depth * half
  block(0, opening.threshold + c.heel, toe, desk.width, c.heel, c.heel, ink)
  block(0, desk.y - c.apron, toe, desk.width, c.fin, c.fin, dark)
  for (const sign of sides) {
    block(sign * (desk.width - c.fin) * half, legs.rail + c.heart, toe, c.fin, c.square, c.fin, wood)
    block(sign * page.width * half, legs.rail + c.heart, toe + shelf.slat, c.brass, c.square, c.fin, c.mint)
  }
  block(0, box.y, toe, c.handle, c.shelf, c.shelf, honey)
  cubbies(tools)
  writing(tools)
  returns(tools)
  const detail = new TransformNode('Under the desk lamp', m.scene)
  detail.position.copyFrom(root.position)
  detail.rotation.copyFrom(root.rotation)
  const ribbon = atlasRibbon(m, detail, front)
  const bulb = m.sphere(lamp.x, desk.y + lamp.rise, front + lamp.z, lamp.shade, lamp.shade, lamp.shade, buff, detail, false)
  const lampPool = panelLight(m, detail, front)
  const off = m.paint('#c6bc8a'), on = m.paint(cream, true)
  function show(pulled: boolean, lit: boolean, age?: number) {
    bulb.material = lit ? on : off
    lampPool(lit)
    ribbon(pulled, age)
  }
  show(false, false)
  return show
}
