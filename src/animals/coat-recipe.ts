// A section lies in the plane normal to its pitch, centred at y, z.
// Spine coordinates are relative to the body joint, lower limbs are
// measured up from the sole. Paint crosses from the back to underside.
export type CoatBinding = string | readonly [from: string, to: string, weight: number]
export type CoatSection = readonly [
  y: number,
  z: number,
  width: number,
  depth: number,
  pitch: number,
  binding: CoatBinding,
  colour?: string,
  underside?: string,
  seam?: number,
]

export interface CoatRecipe {
  fleece?: boolean
  spine: readonly CoatSection[]
  limbs: Readonly<Record<string, {
    // Index of the section through the middle of the socket.
    station: number
    sections: readonly CoatSection[]
  }>>
}
