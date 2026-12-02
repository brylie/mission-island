// How Highwood's streams answer the rain. The method and its sources are in
// docs/field-guide/processes/watersheds.md. Rain rates are millimetres an hour; times are hours
// on the island clock.
export const highwoodStormFlow = {
  // A nine-day pattern of storms, laid over weather.ts's three-day shower cycle (every third day
  // is dry, so its entry is null). Through a shower the rate is `baseMmH`, swelling to `peakMmH`
  // in a burst in its middle that lasts `burst` of the shower. Moderate rain is about 2.5–7.6
  // mm/h and heavy rain more; a cloudburst is 100 mm/h or more. The cloudburst is a long,
  // stalled downpour, as many flash-flood storms are, so the creek stays in flood for a while.
  storms: [
    { name: 'steady rain', baseMmH: 3, peakMmH: 6, burst: 0.35 },
    { name: 'heavy shower', baseMmH: 6, peakMmH: 25, burst: 0.35 },
    null,
    { name: 'steady rain', baseMmH: 4, peakMmH: 8, burst: 0.35 },
    { name: 'thundery shower', baseMmH: 8, peakMmH: 40, burst: 0.3 },
    null,
    { name: 'drizzle', baseMmH: 1, peakMmH: 2, burst: 0.35 },
    { name: 'cloudburst', baseMmH: 10, peakMmH: 110, burst: 0.9 },
    null,
  ],
  // Where in the shower the burst peaks, as a share of the shower.
  burstCentre: 0.5,
  // The share of rain that runs off (the rational method's C) rises as the ground wets: from
  // `dry` on thin soil over granite after a dry spell to `wet` once `soakMm` has fallen in the
  // last `memoryHours`, when the soil is full and the bare rock sheds nearly everything.
  runoff: { dry: 0.25, wet: 0.75, soakMm: 30, memoryHours: 12 },
  // Kirpich (1940): time of concentration in minutes = 0.0195 L^0.77 S^-0.385, with L the longest
  // flow path in metres and S its fall per metre. Measured on small, steep farm basins of 0.4–45
  // ha, the size of Highwood's.
  kirpich: { coefficient: 0.0195, lengthExponent: 0.77, slopeExponent: -0.385, minSlope: 0.005 },
  // The SCS triangular unit hydrograph: the flow rises for one time of concentration and falls
  // for 1.67 times as long. `stepShare` is the rain-sampling step as a share of the rise.
  hydrograph: { recessionRatio: 1.67, stepShare: 0.125 },
  // Flow between storms, in litres a second per square kilometre: a wet, maritime granite upland.
  baseflowLpsPerKm2: 25,
  // Channel size. Downstream (Leopold and Maddock 1953), a channel's width and depth grow with the
  // flow it is shaped by, the `formingMmH` storm: width = a Q^0.5, depth = c Q^0.4, Q in m³/s.
  // At one place, as a storm rises, width grows as Q^0.26, depth as Q^0.40 and speed as Q^0.34,
  // so depth and speed outrun width (their mean values for American rivers).
  channel: { formingMmH: 25, widthCoefficient: 4, widthExponent: 0.5, depthCoefficient: 0.3, depthExponent: 0.4, station: { width: 0.26, depth: 0.4, velocity: 0.34 } },
  // The UK flood hazard rating for people (HR Wallingford FD2321, 2006; classes from FD2320 as
  // given in the 2008 EA/HR Wallingford note): HR = d (v + 0.5) + DF, with d in metres, v in m/s
  // and a debris factor DF of 0.5 once the water is 0.25 m deep (the guidance's table rises to 1
  // in woodland for deeper, faster water; the game keeps 0.5). Up to
  // 0.75 calls for caution; from there the water is dangerous for some (children, the elderly), from
  // 1.25 for most people and from 2 for all, the emergency services included.
  hazard: { velocityOffset: 0.5, debrisDepthM: 0.25, debrisFactor: 0.5, some: 0.75, most: 1.25, all: 2 },
  // A ford closes to people on foot when its rating reaches `closeAt`; water rated so
  // can knock a person off their feet, which is why crews do not wade floods.
  closeAt: 0.75,
  // A crewmate can't step into such water within `marginM` of its edge. The host works out the
  // streams' water again every `refreshSeconds` of island time.
  wading: { marginM: 0.3, refreshSeconds: 0.5 },
} as const
