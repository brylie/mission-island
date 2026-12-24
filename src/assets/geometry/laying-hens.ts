// Tapered hackles, bare shanks and upswept tail from Hen on street,
// Just chaos, CC BY 2.0. No part of the photograph is in the game.
// https://commons.wikimedia.org/wiki/File:Hen_on_street.jpg
const feathers = {
  head: '#984522',
  breast: '#cc7b38',
  copper: '#b05928',
  tail: '#432c2c',
  flight: '#753c27',
  quill: '#e5a84c',
  comb: '#cd3929',
  beak: '#ecaa42',
  dark: '#201719',
  iris: '#e9b657',
  glint: '#fffdef',
}

export const poppy = {
  name: 'Poppy',
  size: '0.47 m hen',
  lengthM: 0.62,
  segments: 7,
  paint: feathers,
  legs: {},
  joints: {
    body: { pivot: [0, 0.228, 0], shapes: [
      { kind: 'loft', axis: 'z', paint: 'breast', rings: [
        [-0.223, 0.05, 0.056, 0.034],
        [-0.165, 0.013, 0.091, 0.089],
        [-0.083, -0.003, 0.116, 0.123],
        [-0.012, -0.006, 0.138, 0.134],
        [0.077, 0.014, 0.124, 0.124],
        [0.135, 0.052, 0.093, 0.092],
        [0.175, 0.077, 0.056, 0.06],
      ] },
      { kind: 'ellipsoid', paint: 'copper', at: [0, 0.07, -0.076], size: [0.219, 0.113, 0.302], tilt: [0.07, 0, 0] },
      { kind: 'ellipsoid', paint: 'flight', at: [0.087, 0.013, -0.081], size: [0.103, 0.134, 0.236], tilt: [0.15, 0.174, 0], bothSides: true },
      { kind: 'ellipsoid', paint: 'copper', at: [0.107, 0.037, -0.039], size: [0.092, 0.134, 0.227], tilt: [0.242, 0.147, 0.087], bothSides: true },
      { kind: 'ellipsoid', paint: 'quill', at: [0.146, 0.046, -0.024], size: [0.015, 0.028, 0.052], tilt: [-0.24, 0, 0], bothSides: true },
      { kind: 'ellipsoid', paint: 'quill', at: [0.138, 0.067, -0.074], size: [0.013, 0.024, 0.043], tilt: [-0.37, 0, 0], bothSides: true },
      { kind: 'ellipsoid', paint: 'breast', at: [0.062, -0.087, 0], size: [0.089, 0.133, 0.106], tilt: [-0.32, 0, 0], bothSides: true },
    ] },
    neck: { parent: 'body', pivot: [0, 0.054, 0.102], shapes: [
      { kind: 'loft', axis: 'y', paint: 'head', rings: [
        [-0.041, 0, 0.061, 0.058],
        [0.006, 0, 0.087, 0.092],
        [0.043, 0.009, 0.08, 0.083],
        [0.108, 0.052, 0.049, 0.048],
        [0.151, 0.071, 0.04, 0.038],
      ] },
      { kind: 'ellipsoid', paint: 'copper', at: [0.05, 0.063, 0.046], size: [0.032, 0.098, 0.047], tilt: [0.33, 0, 0.44], bothSides: true },
    ] },
    head: { parent: 'neck', pivot: [0, 0.145, 0.074], shapes: [
      { kind: 'ellipsoid', paint: 'head', at: [0, 0, 0.012], size: [0.107, 0.116, 0.129] },
      { kind: 'ellipsoid', paint: 'comb', at: [0, 0.047, 0.014], size: [0.022, 0.05, 0.113] },
      { kind: 'cone', paint: 'comb', at: [0, 0.076, 0.004], top: 0.005, bottom: 0.029, height: 0.053, sides: 5, tilt: [-0.36, 0, 0] },
      { kind: 'cone', paint: 'comb', at: [0, 0.066, 0.038], top: 0.004, bottom: 0.027, height: 0.049, sides: 5, tilt: [-0.24, 0, 0] },
      { kind: 'cone', paint: 'comb', at: [0, 0.055, -0.026], top: 0.004, bottom: 0.026, height: 0.044, sides: 5, tilt: [-0.61, 0, 0] },
      { kind: 'ellipsoid', paint: 'comb', at: [0.012, -0.054, 0.043], size: [0.026, 0.061, 0.037], tilt: [-0.16, 0, 0], bothSides: true },
      { kind: 'cone', paint: 'beak', at: [0, -0.018, 0.085], top: 0.002, bottom: 0.045, height: 0.072, sides: 6, tilt: [1.804, 0, 0] },
    ] },
    eyes: { parent: 'head', pivot: [0, 0.006, 0], shapes: [
      { kind: 'ellipsoid', paint: 'iris', at: [0.047, 0, 0.036], size: [0.017, 0.039, 0.038], bothSides: true },
      { kind: 'ellipsoid', paint: 'dark', at: [0.052, 0, 0.037], size: [0.015, 0.024, 0.025], bothSides: true },
      { kind: 'ellipsoid', paint: 'glint', at: [0.058, 0.005, 0.04], size: [0.006, 0.006, 0.006], bothSides: true },
    ] },
    tail: { parent: 'body', pivot: [0, 0.057, -0.166], shapes: [
      { kind: 'ellipsoid', paint: 'tail', at: [0, 0.067, -0.063], size: [0.122, 0.249, 0.082], tilt: [-0.7, 0, 0] },
      { kind: 'ellipsoid', paint: 'flight', at: [0.034, 0.058, -0.063], size: [0.087, 0.214, 0.057], tilt: [-0.907, 0, -0.12], bothSides: true },
      { kind: 'ellipsoid', paint: 'copper', at: [0.041, 0.013, -0.028], size: [0.089, 0.094, 0.163], tilt: [0.375, 0, 0], bothSides: true },
    ] },
    leg: { mirrored: true, pivot: [0.059, 0.13, 0], shapes: [
      { kind: 'cone', paint: 'beak', at: [0, -0.062, 0], top: 0.017, bottom: 0.012, height: 0.132, sides: 6, tilt: [-0.28, 0, 0] },
      { kind: 'cone', paint: 'beak', at: [0, -0.124, 0.037], top: 0.005, bottom: 0.012, height: 0.074, sides: 5, tilt: [1.59, 0, 0] },
      { kind: 'cone', paint: 'beak', at: [0.016, -0.124, 0.034], top: 0.005, bottom: 0.012, height: 0.056, sides: 5, tilt: [1.58, 0.68, 0] },
      { kind: 'cone', paint: 'beak', at: [-0.014, -0.124, 0.034], top: 0.005, bottom: 0.012, height: 0.056, sides: 5, tilt: [1.58, -0.68, 0] },
    ] },
  },
} as const

export const dot = {
  ...poppy,
  name: 'Dot',
  paint: { ...feathers, head: '#523936', breast: '#ffefc9', copper: '#eee3b9', quill: '#623f34', flight: '#bc987a', tail: '#3e3836' },
} as const
