# Watersheds and streams

**Type: explanation (craft). Status: playable. Last tended 2026-12-02.** Model purpose: **illustrate** storm flow and flooding, and **explain** in outline why streams grow downstream. It doesn't predict real floods.

The [watersheds](../field-guide/processes/watersheds.md) field-guide page explains the real-world hydrology. This page explains how the game works it out for Highwood: which ground drains where, where streams run, how much water they carry through a storm, how big and how dangerous that water is, and how it is drawn. The tuning numbers live in the data files linked below, not here.

## Goal

- Streams that follow the ground the player walks on, and watersheds whose divides are the real ridges.
- Streams that swell in a storm, in proportion to their catchments, rise fast in small steep basins, and fall back more slowly.
- A flood that means something in play: a ford the crew can wade on most days, and can't in a cloudburst, with the reason given.
- Every client showing the same water with no extra network traffic.
- Water that reads as water at a glance, at walking height and from the air.

## Technique

The work is split between a bake (done once, when the terrain changes) and live flows (worked out every few frames from the island clock).

### The bake: drainage and the stream network

[`watershed.ts`](../../src/worlds/starter/generation/watershed.ts), run by [`scripts/bake-streams.mjs`](../../scripts/bake-streams.mjs):

1. **Fill the hollows, for routing only.** A priority flood fills every closed hollow to its spill point, with a tiny rise per cell (`highwoodGeneration.drainage.spill`) so flats still drain. This is the priority-flood method of Barnes, Lehman and Mulla (`barnes-2014-priority-flood`), which floods inward from the sea, lowest first. The filled surface is used only to decide where water goes. The ground the player walks on keeps its hollows.
2. **D8 flow directions.** Each cell drains to whichever of its eight neighbours has the steepest fall per metre over the filled surface, counting a diagonal step's longer run. This single-direction rule is the classic D8 scheme usually credited to O'Callaghan and Mark (`ocallaghan-mark-1984-d8`, not opened).
3. **Catchment area.** Cells are visited from highest to lowest, each passing its area (its own 4 m² plus everything above it) to the cell it drains to. Every cell then knows how much ground drains through it.
4. **Streams.** Every cell draining at least `channelAreaM2` (2,000 m²) carries a channel. The network is cut into **reaches**, each from a channel head or a confluence down to the next confluence or the sea, so it forms a tree rooted at the coast. Each reach records its cells, the reach it flows into, and its catchment at its head and its outlet.
5. **Watershed labels.** Each land cell is labelled with the sea cell its water reaches. Watersheds of at least `basinMinAreaM2` are numbered, largest first; the small coastal slopes between them share label 0. The labels are stored on a coarser raster (`basinCellM`, 4 m).

The bake writes [`highwood-streams.ts`](../../src/assets/geometry/highwood-streams.ts): the reaches as rows, their cells packed as base64, the basin list and the basin raster, plus a hash of its sources. [`highwood-streams.ts`](../../src/worlds/starter/highwood-streams.ts) in the world folder decodes it into `streamReaches`, `watershedAt` and `watersheds`.

### Live: rain, runoff and flow

[`stream-flow.ts`](../../src/stream-flow.ts), with its settings in [`storm-flow.ts`](../../src/worlds/starter/layout/storm-flow.ts):

1. **Rain.** `rainRateAt(seconds)` lays a nine-day storm pattern over the weather's three-day shower cycle ([`weather.ts`](../../src/weather.ts), `showerProgress`). Through a shower the rate is the day's base rate, swelling in a raised-cosine burst in its middle to the day's peak. The cloudburst day peaks at 110 mm/h in a burst lasting 90% of its shower.
2. **Runoff share.** `runoffShareAt(seconds)` sums the rain over the last 12 island hours and moves the runoff coefficient from 0.25 (dry) to 0.75 once 30 mm has fallen.
3. **Time of concentration.** For each reach, the longest flow path from its farthest source is built from the headwaters down; a headwater reach adds a hillslope as long as the square root of its head catchment. Kirpich's formula turns the path's length and fall into minutes: *t* = 0.0195 *L*^0.77 *S*^−0.385, with *L* in metres and *S* the fall per metre (`txdot-hdm-kirpich` gives the SI coefficient; the exponents are in an image there and not yet sourced), with a floor on the slope. Minutes are then island minutes.
4. **Hydrograph.** `reachDischarge` convolves the rain with a triangular unit hydrograph that rises over the time of concentration and falls for 1.67 times as long (`nrcs-neh630-ch16-hydrographs`), sampled in eighths of the rise. Each moment's rain counts by the rational method, *Q* = *C i A* (`txdot-hdm-rational-method`), with the current runoff share. A baseflow of 25 L/s per km² is added.
5. **Channel size.** `streamFlow` sizes the channel by the flow that shaped it, the 25 mm/h storm on wet ground: width = 4 *Q*^0.5 and depth = 0.3 *Q*^0.4, in metres, with *Q* in m³/s (downstream hydraulic geometry, after Leopold and Maddock, `usgs-pp252-hydraulic-geometry`). For any other flow it stretches width by (*Q*/*Q*forming)^0.26 and depth by the same ratio to the 0.40. Speed is discharge over width times depth, so it rises as the remaining 0.34. The exponent values are partially sourced (see the field guide).
6. **Hazard.** `hazardRating` is the UK flood hazard rating, HR = *d* (*v* + 0.5) + DF, with DF = 0.5 once the water is 0.25 m deep (`ea-hrw-flood-hazard-rating-note-2008`). `hazardClass` maps it to low, some, most or all at 0.75, 1.25 and 2.
7. **Fords.** [`fords.ts`](../../src/worlds/starter/layout/fords.ts) names each ford's road, point, length and lift. `fordFlowAt` adds the flows of the reaches the ford crosses (leaving out any whose water another already carries) and reports one stream's width, depth, speed, rating and whether it is closed (rating 0.75 or more).

### The ford in the road

[`road-grading.ts`](../../src/road-grading.ts) finds the ford's stretch on its road (`fordHolds`): its length, centred on the road sample nearest the ford's point. [`road-profile.ts`](../../src/road-profile.ts) holds that stretch at the lowest ground in it plus the ford's lift (0.1 m) and fixes it before the grade passes, so the road dips to the bed and climbs out within its grade limit on both sides. Water is meant to run over the road there instead of ponding behind a fill. `fords.ts` is a source of the road and planting bakes.

### On the host: no wading into a flood

[`server/crew-motion.ts`](../../server/crew-motion.ts) gives each walking step a limit while any stream is in flood (`streamsInFlood`): a step into a flooded channel (within half the water's width plus 0.3 m of a reach whose rating is 0.75 or more) is refused. Someone the rising water has caught may take any step that doesn't go farther from the nearer bank (`wadesIntoFlood`), so they can always wade out and never across. The channels follow the same line as the drawn water, mouth and all ([`stream-lines.ts`](../../src/stream-lines.ts)). A crewmate turned back gets a `stream-flood` notice, at most once every 5 seconds. Channel state is worked out again only when island time moves on by half a second, so asking for every step of every crewmate stays cheap. Vehicles aren't limited.

### Drawing the water

[`stream-view.ts`](../../src/stream-view.ts), with its look in [`stream-water.ts`](../../src/assets/recipes/stream-water.ts):

- Each reach becomes a ribbon five vertices wide along its course, rounded by two passes of Chaikin corner cutting. The bed under each point is the ground there, never rising downstream. Under a road's fill it is the natural ground, where the culvert runs.
- Along a reach, the catchment is interpolated from head to outlet, and each point's width and depth come from its share of the reach's flow. Water narrower than 0.25 m isn't drawn; anything wider is drawn at least 0.6 m wide, and at least 4 cm deep, so a trickle still reads as a wet strip.
- Its own shader ([`stream-material.ts`](../../src/stream-material.ts)) draws dark, peaty water (peat-brown streams: unsourced; our colour choice, a dark green) that turns silty grey-green as the flow reaches 1.5 times its channel-forming flow, point by point, so a clear rill stays clear beside a flooded creek. The water thins to a ragged band of wet ground at its edges.
- Over a ford, water stands at least 12 cm above the bed, to clear the road, and its edges come down to the ground, since a ford has no banks. This is a drawing depth only; the host still uses the flow's own depth.
- In the last 0.6 m above the tide, the water drops to sea level; past the tide line it spreads and fades out.
- In the game it follows the island clock. In the Workbench landscape and captures, which have a fixed sky, it shows a steady storm: the rain slider's share of 110 mm/h, on wet ground.

## Why it works

- **Area is what grows a stream.** Rational-method flow is proportional to catchment area, and D8 accumulation gives every cell its area exactly, so streams grow downstream and branch at confluences on their own. Only Alder Creek's rough course is set by hand, in the terrain ([rivers](../design/island-generation.md#rivers)).
- **The terrain already has the right shape.** Highwood is carved by a stream-power erosion pass ([`fluvial.ts`](../../src/worlds/starter/generation/fluvial.ts), after Braun and Willett, `braun-willett-2013-stream-power`, not opened), with soil creep as diffusion. Channels cut faster where more ground drains, so valleys organise themselves along the drainage, and ridges and valleys space themselves out as they do in real landscapes (`perron-2009-ridge-valley-spacing`). The watershed bake then finds streams in valleys that were cut by streams.
- **A hydrograph makes the storm travel.** Kirpich makes long, gentle paths slow and short, steep ones quick, so small headwater reaches peak first and the main stem later, and every stream stays up a while after the rain stops.
- **Hazard depends on depth and speed together.** At-a-station exponents make depth and speed outrun width, so a rising stream's rating climbs faster than its width shows. That is the lesson the ford teaches.

## Decisions

| Decision | Reason | Alternative not taken |
| --- | --- | --- |
| Fill hollows **for routing only**. | Every land cell must drain to the sea, or water vanishes into pits and the network breaks up. But the walked ground keeps its ponds and hollows, which the landscape needs. | Filling the terrain itself, which would flatten real hollows; routing over the raw ground, which strands water in every pit. |
| Bake **from the stored grid**, the heightmap as decoded at runtime. | Streams then follow exactly the ground the player sees, not the generator's float values before storage. | Baking inside the terrain generator, from heights the game never uses. |
| Bake order **generate → streams → roads → plant**. | The road bake reads the ford, and the planting reads the roads; each bake's hash covers its sources, so a terrain rebake makes the others stale. | Streams after roads, which would route them over cuts and fills that the culverts already handle. |
| **Derive flows on every client** from the island clock. | Rain is a pure function of island time, so every screen computes the same flows with no network messages. The host uses the same functions for the wading rule. | Sending flows from the host: more traffic for numbers everyone can work out. |
| Anyone caught in a flood may step only **toward the nearer bank**. | It turns people back without trapping them: from 3,482 flooded points near the ford, none was stuck. | Free movement once in the water, which let a caught crewmate cross; or no movement, which would hold them there. |
| A **hazard rating**. | Real danger depends on depth and speed together; a UK formula exists, with classes worded for the public. At the ford, though, the debris factor makes the 0.25 m depth step decide when it closes, so fast water shallower than that stays open. | A plain depth threshold, which would show nothing of speed. |
| A **stream shader** of its own. | Fresh, peaty water in a wood shouldn't share the sea's bright teal. With the ocean shader, dry streams read as painted blue lines. | The ocean shader, which was the first version. |
| A **long cloudburst**, bursting over 90% of its shower. | A long, stalled downpour, as many flash-flood storms are (unsourced), keeps the creek in flood for a while: the ford stays closed for about two island hours, about 5 min 23 s of play at the summer pace (43 s on the quick clock), so a crew can meet it. The calendar compresses a full day into 60 minutes by default, or eight in the quickest studies. | A higher peak, which overstates real cloudbursts. |
| Close a stream at **0.75**, "danger for some". | Moving water this deep can knock a person off their feet, which is why crews don't wade floods. | Closing at 1.25, "danger for most", which would let a crew into water rated dangerous for children and the elderly. |

## What failed

- **Grid-straight valleys.** Routing each cell to whichever neighbour the flood reached first, and even plain steepest descent, drew valleys along the grid's eight directions. Giving each diagonal step a random length, new every time step (Rho8, `fairfield-leymarie-1991-rho8`, not opened), helped a little. The larger cause was the starting plain, which sloped evenly to a straight, east–west course; bending the course and adding low swells (`hummocks`) to the plain let the side streams wander.
- **Valleys like a comb.** Long parallel gullies came from the rain-droplet pass, and a smooth dome came from strong soil creep. Ground the rivers have graded now gets almost no droplet gullying (`rillCut`), with less creep.
- **A pit in every valley.** The crop that shrinks the bake could start on an odd node, so the stored 2 m nodes were not the ones the generator had drained, and 148 of 1,611 test rain traces stopped in hollows more than 3 cm deep, one of them 0.6 m. The first fix tried was a looser test; the real fix was to line the crop up with the stored nodes and fill along the mesh's own edges. Now no trace stops.
- **A ribbon that broke into dashes.** Averaging the water's height along its course let it sink under the ground at bends. The bed is now the ground itself, never rising downstream, and it runs on over the beach until it is under the tide.
- **A culvert on the ford.** The drainage pass saw a small pond at the ford's upstream edge and gave it a pipe. Fords are now left out, since the water is meant to run over the road.
- **A coast cut short.** The table of how far the shore reaches stopped at 1,200 m from the island's centre, and the new west coast reaches 1,270 m. Boundary buoys, the shoreline trace and the surf all went wrong together, which is how the tests found it.
- **A flood you could walk round.** The host's water stopped at the last baked point while the drawn water ran on to the sea, so crews could cross 8 m below the ford. One shared line fixed it. Letting anyone already in the water move freely also let a crewmate caught at the bank walk across; now a step must not go farther from the nearer bank.
- **A blue line, a dry ford and a slab at the sea.** Teal water with a hard edge looked painted on. Water 4 cm deep vanished under the ford's road. Adding the flood's depth to a bed fixed at sea level left it ending in a step 0.4 m above the sea. The stream shader, the ford's least depth and the drop to the tide fixed them.

## Cost and limits

- **Bake.** One priority flood and one sort over the 2 m grid. It takes about 0.2 s and prints its own numbers (`npm run island:streams`). The asset is 129 KB: 110 reaches and 32 stream mouths. The terrain asset it reads is 1.4 MB (about 450 KB gzipped, up from 138 KB), and the generator takes about 15 s, most of it in the rivers' pass.
- **Live.** A reach's discharge sums about 22 samples of the rain (eight in the rise, about 14 in the fall); the runoff share sums 12 hourly samples. Every reach's flow is worked out at most four times a second for drawing, and twice an island second on the host.
- **Limits.** Water never leaves its channel. Streams follow the natural ground, not the graded roads. Rain is the same everywhere at once. Each ribbon has an even depth across. See the field guide's [divergence table](../field-guide/processes/watersheds.md#where-the-island-differs).

## Where it lives

| What | Where |
| --- | --- |
| Drainage, reaches, watershed labels | [`watershed.ts`](../../src/worlds/starter/generation/watershed.ts) |
| Watershed settings (channel area, basin raster cell, smallest named basin) | [`layout/watershed.ts`](../../src/worlds/starter/layout/watershed.ts) |
| The bake and its asset | [`bake-streams.mjs`](../../scripts/bake-streams.mjs), [`highwood-streams.ts`](../../src/assets/geometry/highwood-streams.ts), sources in `streamSources` in [`bake-sources.ts`](../../src/worlds/starter/generation/bake-sources.ts) |
| Decoding | [`highwood-streams.ts`](../../src/worlds/starter/highwood-streams.ts) |
| Storm pattern, runoff, Kirpich, hydrograph, baseflow, channel size, hazard, wading | [`storm-flow.ts`](../../src/worlds/starter/layout/storm-flow.ts) |
| Flows, hazard, fords, flooded channels | [`stream-flow.ts`](../../src/stream-flow.ts) |
| The line the water follows | [`stream-lines.ts`](../../src/stream-lines.ts) |
| Fords | [`fords.ts`](../../src/worlds/starter/layout/fords.ts), `holds` in [`road-profile.ts`](../../src/road-profile.ts), `fordHolds` in [`road-grading.ts`](../../src/road-grading.ts) |
| No wading into a flood, and the notice | [`server/crew-motion.ts`](../../server/crew-motion.ts), [`starter-notice-feedback.ts`](../../src/starter-notice-feedback.ts) |
| Drawing | [`stream-view.ts`](../../src/stream-view.ts), [`stream-material.ts`](../../src/stream-material.ts), [`stream-water.ts`](../../src/assets/recipes/stream-water.ts) |
| Overlays | `watershedLayer` and `streamLayer` in [`world-layers.ts`](../../src/debug-overlays/world-layers.ts), colours in [`debug-overlays.ts`](../../src/assets/recipes/debug-overlays.ts) |

**Tuning knobs:** the channel area (more or fewer streams), the storm pattern and burst share (when and how hard it floods), the runoff range and soak depth (how fast ground wets), baseflow (dry-day trickle), the channel-forming storm and coefficients (how big channels are), the closing rating (when the crew is turned back), and the water's tints and minimum drawn width.

## How to check it

- [`test/watershed.test.mjs`](../../test/watershed.test.mjs), on a small synthetic valley with a closed hollow, and on Highwood:
  - every land cell drains to the sea, even from the hollow;
  - each cell's area is its own plus everything draining into it;
  - catchment never shrinks downstream, and all the land reaches the coast;
  - a reach below a confluence holds exactly its tributaries plus the ground between, and each tributary ends where it begins;
  - the baked streams are up to date (source hash);
  - Highwood has no land sinks, except along the grid's southern edge, where water runs on into the authored island;
  - the baked network grows downstream, every reach starts at or above the channel area, and every reach below a confluence starts there;
  - each watershed is large enough to name, and points off the grid have none.
- [`test/game-stream-flood.test.mjs`](../../test/game-stream-flood.test.mjs): the storm pattern has one cloudburst, on its eighth day; it closes the ford, and the days checked (0, 1, 2 and 4) leave it open; a crew member wades the ford on a dry day; in the cloudburst the host stops them on the east bank, never inside the flood, and sends one or two notices. Nobody crosses anywhere from the ford to the creek's mouth, even when the rising water catches them, and anyone caught in mid-stream can wade out.
- **See it.** Capture `alder-ford-above` (from above, in rain, for the ribbon and the overlays) and `highwood-creek-ford` (across the ford at walking height). In the Workbench landscape, move the rain slider to swell every stream. Show the `watersheds` and `streams` overlays. See [iteration tooling](../iteration-tooling.md).
