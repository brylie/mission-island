// How Highwood's streams look. Low water is clear and peaty (`clearTint`), and flood water carries
// silt and peat and turns toward `floodTint`. `turbidFlow` is the flow, as a multiple of the
// channel-forming flow, at which it is fully silty. The ground beside the water is wet
// (`wetTint`) for `wetMarginM` on each side, and the sky glints off it in `sheenTint`.
export const streamWater = {
  clearTint: '#2f4740',
  floodTint: '#75786a',
  wetTint: '#2e2a1e',
  sheenTint: '#b9cdd0',
  turbidFlow: 1.5,
  wetMarginM: 0.25,
  // The shader's tuning. Noise scales are per metre unless noted; smoothstep pairs run from start to full.
  shader: {
    // How ragged the water's edge is, and the shares of the half width over which water and wet ground end.
    raggedScale: 2.6,
    raggedAmount: 0.3,
    bodyEdge: [0.55, 0.8],
    wetEdge: [0.72, 1],
    // Ripples run downstream from `clear` to `flood` metres a second, over a slower broad noise.
    runSpeed: { clear: 0.5, flood: 1.6 },
    rippleAlong: 2.2,
    rippleAcross: 2.4,
    rippleShare: 0.6,
    broadScale: 5,
    broadSpeed: 0.4,
    broadShare: 0.4,
    rippleDark: 0.86,
    rippleLight: 0.3,
    // Sky reflected at a glance, and the bright glints on ripple crests.
    sheenPower: 3,
    sheenBase: 0.12,
    sheenGrazing: 0.5,
    sheenRipple: [0.35, 0.8],
    glint: 0.35,
    glintRipple: [0.74, 0.86],
    glintClear: 0.35,
    glintSilt: 0.65,
    // Light at night, and how much rain darkens the water.
    night: [0.22, 0.32, 0.49],
    rainDark: 0.28,
    opacity: { clear: 0.82, flood: 0.96, wet: 0.6 },
  },
  // Out to this share of its half width the surface lies flat; past it, it thins to its edge.
  bodyShare: 0.6,
  // Numbers stored with each vertex for the shader: side, metres downstream, silt and water left.
  shadeSize: 4,
  // The water stands this far above the bed at the channel's middle, at least, so a trickle still shows.
  minimumDepthM: 0.04,
  // Over a ford, this far, to stand clear of the road's surface.
  fordDepthM: 0.12,
  // Narrower water than this is not drawn; water at least that wide is drawn no narrower than
  // `drawnWidthM`, so a trickle still reads as a wet strip at walking height.
  minimumWidthM: 0.25,
  drawnWidthM: 0.6,
  // Corner-cutting passes that round the stored cell-by-cell course, and how often flows are
  // worked out again, in seconds.
  smoothingPasses: 2,
  refreshSeconds: 0.25,
  // Where a road stands on more fill than this, the stream runs through it in a culvert, under the fill.
  culvertFillM: 0.4,
  // At the sea a stream runs on over the beach in steps of `mouthStepM`, at most `mouthSteps` of
  // them, until the ground is `mouthDepthM` under the tide. Its bed there is `mouthSinkM` under it.
  mouthStepM: 2,
  mouthSteps: 10,
  mouthDepthM: 0.5,
  mouthSinkM: 0.06,
  // The water drops to the tide over its last `mouthRiseM` of fall, then lies `overSeaM` above it,
  // spreading by up to `mouthSpread` of its width as it fades.
  mouthRiseM: 0.6,
  mouthSpread: 1.5,
  overSeaM: 0.03,
  // A fixed sky (a capture or study) shows a steady storm: its rain share times this rate, in mm/h.
  previewPeakMmH: 110,
} as const
