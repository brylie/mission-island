# Island generation: land first, coast emerges

**Technical design · Last tended 2026-12-15.** Highwood and the Cairn ridges are playable. See [the current bake](#the-current-bake) for the implemented terrain. The design targets and possible extensions below describe intent. This is the technical companion to [the island's deep history](island-story.md). That story is the rationale for every parameter here.

## Why the old approach made strange shapes

Starter Island's coast is stored as a radius for each bearing around an ellipse (`src/worlds/starter/coastline.ts`). Growing the island meant pushing some bearings outward. That always looks inflated or squeezed, like a stress toy, because real coasts aren't drawn around a centre. They are where the sea meets land that rock, ice, rivers and waves already shaped. The first Highwood pass made the same mistake: a lobe added as a smooth maximum over northern bearings.

## The principle

**Land first, coast emerges.** Generate one height field for the whole island, then take the coastline as its sea-level contour. The coast is never an input.

## Layers of the height field

Every layer is seeded and deterministic.

1. **Base mass.** A few low-frequency "continent" shapes for the main blocks: the southern block, the Windstone upland, and the Highwood upland. A gentle falloff toward the edge of the map keeps the island surrounded by sea. No ellipse.
2. **Fractal detail.** fBm noise with lacunarity 2. The coastline of an fBm surface with Hurst exponent H has a fractal dimension of about 2 − H, and an octave gain of 2^(−H) sets H (`mandelbrot-1967`, `mandelbrot-1975`, `voss-1988`; recorded unopened, so unsourced). A gain of 0.5 gives H = 1 and a smooth coast near 1; the 1.2–1.3 of real rocky coasts needs a gain of about 0.57–0.62. Highwood's fine roughness uses 0.6, strongest near sea level and on hard rock so the interior stays walkable. The relation assumes a homogeneous field; here the coast is the contour of a broad dome plus noise, so the finest scales still read near 1.
3. **Hard-rock uplands.** Ridged multifractal noise, weighted by an uplift field placed where the story puts granite: Windstone, Cairn Summit and Fallow Ridge. It gives sharp crests and rock bands. Pinned crags and ridges (`pins`, `ridges`) shape the landmarks the story needs; they stand on the land with `max`, after the noise.
4. **Domain warping.** Displace the noise coordinates with another noise field, so ridges and valleys fold and flow instead of lining up on a grid.

## Erosion turns noise into land

Erosion is what makes the land read as shaped, rather than as bumps.

- **Hydraulic.** Simulated raindrops (Beyer's droplet model, `beyer-2015`, unopened) carve the drainage. Each drop speeds up downhill, up to a cap, and picks up sediment where it can carry more. It sets the load down where it slows, as a fan when it dries out, and partly as a delta where it meets the sea. Sediment never builds on the seabed, and cutting stops above the waterline, so coves keep the shape the land gave them. The glacial valleys are carved to gather the drainage.
- <a id="rivers"></a>**Rivers.** Before the rain, the western and northern ground is cut by rivers. Each place wears down at a rate set by how much land drains through it and how steep it is (the stream-power law, E = K A^0.5 S), while soil creeps slowly downhill and the land rises. The two compete: creep sets how far apart the valleys stand. Softer rock, in noisy patches, wears faster, so separate hills remain. Harder patches wear slowly, so Alder Creek keeps a steep lower valley above its cove. That a band of resistant rock can hold a river's steep reach is unsourced. The rivers start on a worn-down plain with low swells, and only Alder Creek's rough course across it is set; the branches are not drawn. They run on a 4 m grid for 230 steps (`fluvial.ts`, `rivers.ts`), and the change is laid back over the 1 m grid. The west coast meets the sea as uneven cliffs, so streams there plunge down to the tide and only three coves let a river down to the tide. Old ground keeps its earlier streams.
- **Thermal.** Slopes steeper than the rock can hold shed material downhill. Soft ground rests near a 35° scree slope (`selby-1993`, unopened; unsourced). Granite holds far steeper, and it weathers in layers 6 m thick, so hard ground breaks into benches and rock bands.
- **Coastal.** Each coastal cell measures the share of directions that run to open sea, starting past its own distance from the shore. Wave energy gathers on headlands and spreads in bays, so a cell that stands out from the shore around it, sits on granite or is steep keeps bare rock. Sand settles only at sheltered bay heads, above the water. This sorts the surface layer. The west's cliffs come from the rivers' pass, above.

## Keeping the settled south

- **Masks.** Protected ground blends from the authored terrain into the generated terrain across a soft band, and the generator never changes it. Protected ground includes:
  - the harbor, the dock and the ferry ramp;
  - Seabrook, the farm, the roads and Fire Supplies;
  - Pinewoods, Juniper Hollow, Fernfall and Mirror Pool;
  - the Windstone launch, landing meadow and flight envelope;
  - the beach and dune shaping from #167.
- **Pinned control points.** These include the summit height, the creek's course, the harbor's depth, and Windstone staying a sea-facing headland. The generator fills in around them. Cairn Summit is a mountain massif, not a lone cone. Its pin is an 80 m crag, steep toward the north-east sea (a 24 m face radius) and 36 m across, standing on a granite ridge that runs north-west toward Fallow Ridge.
  - **The ridge** is raised after the glacial valleys are carved, so its flank fills part of Alder Creek's valley head; the geological story runs the other way (granite first, then ice), and the next whole-island pass should raise it before the valleys. The summit stands 64 m from the north-east sea, an average slope of about 51°, and 170–240 m from the south-west shore. It is a crest through four points, falling from 68 m by the crown to 32 m. Each point sets how far its flanks reach on either side. The south-west flank is 70 m by the crown, clear of the village's protected ground, and broadens to 150–160 m further along. That gives an even face of about a third, which the summit road switches back up. The north-east flank stays steep.
  - **Playable relief.** These figures describe the raw erosion bake. After road grading, each metre of rise above 15 m contributes progressively less, mapping rise r to 35r/(35+r). Cairn reaches about 37.7 m in play. This keeps the shoulders together on the skyline, the lookout routes and the original low shore. On generated hills above 6 m away from graded roads, footsteps interpolate the same three vertices as each near terrain triangle to prevent a mismatch on cuts.
  - **Erosion** gives the crown and the ridge different resistance. The [village-facing ribs](../../src/worlds/starter/layout/island-generation.ts) are a local art pass after the droplets, before thermal settling. Tapered ridges and scoops meet the existing field gradually near the road, sea and lookout. They leave the surrounding drainage calculation intact. Raising these features before the droplets instead rerouted part of the fire road drainage. A vehicle lost contact at Pine Draw in that trial.
  - **A skyline check.** Stand at (48.5, 42) on Ferry Green. For each bearing from north, look up at the highest apparent point over the first 460 m of terrain. The [test](../../test/highwood-terrain.test.mjs) samples the ground every metre at eye height 1.6 m above the green. The visible crown rises about 19° above level, with two shoulders around 16° separated from the crown by dips near 14° and 12°. It checks the ground profile only. In the actual street trees hide different parts on the way round the bell. Check the west shoulder from the crossing, then walk to the court to see both limbs.
  - **Height precision.** The summit sets the upper limit of the 16-bit height range. A taller summit also changes rounding far away. Holding the same 79.89 m ceiling as before limited the habitat differences in a 1,050-point comparison to 27 samples in the affected upland and catchment. Twelve changed their dominant habitat. Check the [survey ledger](juniper-inventory.md) for renumbered reaches and small basins whenever the drainage is baked again.
- **Compatibility.** Existing coordinates, saves, and the glider, landing and coastline tests must still hold. Only tests that pinned the old ellipse formula are rewritten.

## Bake, don't compute live

- **The generator script.** An offline, seeded script writes a heightmap asset, for example 1024 × 1024 cells at 0.5 to 1 m each. It also writes derived layers for the habitat classifier: flow accumulation or moisture, slope, and exposure.
- **One source.** `groundHeight`, the coast helpers, host physics, terrain rendering, the map, the ocean's shore-depth texture and the skiff buoy ring all read the same baked data. This retires the duplicated coast formula in `src/ocean.ts`.
- **Reviewable changes.** The parameters and a preview image are committed beside the asset, so regenerating the island shows up as a diff a person can review.
- **Exception: granite rocks.** Outcrops are computed at load from the baked height ([granite uplands](../field-guide/places/granite-uplands.md#in-the-game)), so they follow each rebake without one of their own.
- **Budget.** Measure the asset size and load time against the [performance baseline](../backcountry.md#performance). Use a compressed format, and a coarser grid outside the playable area if needed.

## Acceptance metrics

Tested automatically where possible:

- **Coastline fractal dimension** by box counting: about 1.2 to 1.3. An ellipse is about 1.0.
- **Shoreline development index**, the coast length relative to a circle of the same area: well above 1.
- **Slope distribution:** most land is walkable, with deliberate steep bands.
- **Drainage:** every valley reaches the sea or a lake, with no stray pits.
- **Dry land:** about 0.56 km² within the agreed extent.
- **Protected sites** unchanged within tolerance.
- **Look test:** the overview reads like a real nautical chart, and the bare land holds up from the [hero views](../backcountry.md#hero-views).

## The current bake

`npm run island:generate` runs the generator in about 15 seconds. It writes `src/assets/geometry/highwood-heightmap.ts`, 1.4 MB and exempt from the repository's 500 KB file limit, and the preview `docs/images/highwood-generated.png`. It then bakes the streams, the road layer and the planting. Its parameters are in `src/worlds/starter/layout/island-generation.ts`, and the code is in `src/worlds/starter/generation/`. The asset stores heights every 2 m and layers every 4 m; the generator works at 1 m.

- **Join.** The bake owns the join: across the old north-west shore, the higher of the authored and generated ground wins, so Highwood's land meets the old island and its sea never drowns old land. At runtime the baked height is the ground beyond protected land, and the exact authored ground takes over only in the last tenth of the join's fade, so the two meet without a step. The land's likelihood fades out well inside the join sector, so its coast is drawn by the noise rather than the sector's edge.
- **Stale bakes.** The asset records a hash of every file it depends on (`bake-sources.ts`): the generator, its parameters and the authored terrain. A test fails until the island is baked again.
- **Shoreline.** `coastPoint(angle)` stays a radius per bearing for bounds and the skiff buoys. On Highwood it gives the farthest shore along the ray, with bays and straits inside it. The real shoreline is traced once at load by marching squares over the ground (`src/shoreline.ts`, about 40 ms), and the surf and the map follow it.
- **Measured.**
  - About 0.56 km² of land in the grid, which now covers the whole island (it was about 0.2 km²).
  - A shoreline development index of 2.1. A box-counting dimension of 1.06, fitted over the noise's scaling range of 8–64 m.
  - About 31% of the raw baked land is steeper than 0.6 since Cairn became an 80 m massif; the check allows under 0.37 (see [decisions](decisions.md)).
  - Cairn Summit's crown, at about 38 m at (−92, 219), is the highest point; Fallow Ridge still hides Pine Draw's ground, but not its smoke, from the tower deck.
- **Stone.** Upland stone renders as granite above about 7–15 m, blending from the coastal sandstone below. The crystal grain is projected from three sides, so steep faces aren't streaked; the joints and grus are drawn from above. The steepest granite is jointed bedrock, and gentler rock is grus gravel, because granite weathers to grit where the slope lets it stay (see [granite uplands](../field-guide/places/granite-uplands.md)). Bare rock breaks into the turf in patches, not along a smooth slope line.
- **Westfell sail walk.** Check the whole fallen log along its packed heading and reserve the reach of granite slabs and loose blocks beside the trail. A root or rock centre can be clear while the far end blocks a shoulder or sail marker. The walk test samples both the route and the markers after generation.
- **Plants on steep ground.** The generator keeps steep bands, so the planting meets slopes up to about 65°. Rather than smoothing the bake, which would move every road, rock and plant, each plant is seated on its slope: trunks stand on the lowest ground under them, and shrubs are sheared to lie on slopes up to about 35°. Past that a shrub's uphill side runs into the hill; heather and bilberry keep their steep banks, and only tall junipers on crags are left out ([standing on a slope](../craft/procedural-flora.md#standing-on-a-slope), [#263](https://github.com/brylie/mission-island/issues/263)).
- **Aspect.** Slopes facing south, toward the midday sun, are tinted drier and straw-coloured; slopes facing north stay cooler and mossier. In the northern hemisphere, south-facing slopes get more direct sun, so they are warmer and drier (unsourced). The tint is a hue shift, so hillsides differ at every hour without baking in a light direction that would disagree with the evening sun.
- **Still to tune.** The coast dimension is below the 1.2–1.3 target: the dome-plus-noise shape reads near 1 at fine scales. Gully density is still even on most slopes, and the old island's smooth hills sit beside the eroded land in a different style.

## Workbench study

- Compare seeds and parameters from above, with map view, hillshade, contours and a coast overlay.
- Walk the bare terrain on the ground.
- The Art Director reviews the bare land from the hero views before any trees go on it. If the bare land isn't compelling, trees won't save it.
