import { crewFace } from './geometry/crew-face.ts'
import { smoothstep } from '../math/smoothstep.ts'

const b = crewFace.blush
const xyz = 3, rgba = 4, hex = 16, digits = 2
const square = (n: number) => n * n

// The same tilted wash underlies skin, markings and the folds below the eyes.
export function cheekStrength(across: number, y: number) {
  const x = Math.abs(across)
  const cheek = square((x - b.x) / b.spread) + square((y - b.y - b.slope * (x - b.x)) / b.height)
  const nose = square(x / crewFace.complexion.noseWidth) + square((y - b.y) / crewFace.complexion.noseHeight)
  return Math.exp(-cheek) + b.nose * Math.exp(-nose)
}

export function cheekPigment(tone: string) {
  const red = parseInt(tone.slice(1, 1 + digits), hex)
  const deep = smoothstep((b.fair - red) / (b.fair - b.dark))
  return b.light.map((start, c) => start + (b.deep[c] - start) * deep)
}

export function cheekWash(positions: number[], colors: number[]) {
  const mask = new Float32Array(positions.length / xyz)
  for (let i = 0; i < positions.length; i += xyz) {
    const j = i + 1
    if (positions[j + 1] <= 0) continue
    mask[i / xyz] = cheekStrength(positions[i], positions[j])
  }
  const pixels = Float32Array.from(colors)
  let last = 0, tone = ''
  let pigment: number[] = []
  function paint(amount: number, skinHex: string) {
    if (amount === last && (!amount || skinHex === tone)) return
    last = amount
    if (tone !== skinHex) pigment = cheekPigment(skinHex)
    tone = skinHex
    for (let c = 0; c < xyz; c++) {
      const gain = amount * pigment[c]
      for (let i = 0, j = c; i < mask.length; i++, j += rgba) pixels[j] = colors[j] * (1 + gain * mask[i])
    }
    return pixels
  }
  return { pixels, paint }
}
