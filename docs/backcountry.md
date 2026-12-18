# Highwood backcountry

**In progress. Last tended 2026-12-05.** Highwood is the wild country north of Starter Island's settled south: forest, meadow, ridge and creek, with a fire access road and the Fire Watch on Cairn Summit. It is where the crew watches for smoke and drives out to fight it. The land comes from [the island's deep history](design/island-story.md), and it is generated as described in [island generation](design/island-generation.md).

## Experience goal

> The terrain and basic trees have been very simplistic and blob like. This was mainly due to working out the overall game mechanics. But, after this work, I really hope players would feel a sense of awe and inspiration when looking at our game art, trees, and terrain to get a sense of immersion and connection with the wilderness.
>
> — the project owner

Looking over Highwood should make players feel awe, curiosity and connection with wild country, and want to stop, look and remember the place. Every phase is judged against this goal, as well as correctness and performance.

### Hero views

Capture these at every phase with the same camera, hour, weather and quality. They are also the Art Director's review set and the PR screenshots.

| View | Light | Feeling |
| --- | --- | --- |
| Tower deck looking north | Dawn, mist in the draws | Vastness: layered, fading ridges |
| Fire road entering the forest | Midday, light filtering down | The threshold from open meadow into tall trunks |
| Alder Creek ford (camera moved to the new ford when the west grew; compare from there on) | Overcast after rain | Intimacy: wet stones, moss, alder roots |
| Birch Flats | Evening, low sun | Beauty: pale trunks glowing amber, long shadows |
| Cairn Summit looking back south | Late afternoon | Belonging: Harbor, Seabrook and the farm small in the distance below the mountain |

The five views are `highwood-*` capture presets in [`src/assets/recipes/capture-presets.ts`](../src/assets/recipes/capture-presets.ts), each an eye, a look point, an hour and a sky. A test keeps every view's line of sight clear of terrain and within the Workbench's orbit range.

The fire road view moved when the roads were laid: it stands on the fire road in the last of the meadow, about 95 m from the trailhead, looking up the road to where it enters the pinewood, so earlier phases' captures of it don't compare like for like.

A sixth preset, `highwood-cairn-southwest`, looks at Cairn Summit's crown from the south-west shore at 15:00 in clear weather. It is a landmark check for Cairn's outline, not a hero view, so it isn't held to the experience goal's feelings. **Go to** lists it with the hero views.

Capture the views with the shared [iteration tooling](iteration-tooling.md#captures):

```sh
npm run capture -- --preset highwood-tower-north,highwood-fire-road,highwood-creek-ford,highwood-birch-flats,highwood-summit-home
```

Add `highwood-cairn-southwest` to the list for the landmark check.

The command starts its own host, so no game needs to be running. It writes colour, greyscale and silhouette images for the silhouette test, and `--compare` makes before-and-after sheets between two revisions. [Iteration tooling](iteration-tooling.md) lists every flag.

To stand at a hero view's spot in a live playtest, press **O**, then use **Playtest events → Go to**. It lists the hero views, the Fire Watch deck and Highwood's named places.

### What makes it work

1. **Land shaped with a reason.** Drainage comes first: the creek carves the valleys, side gullies feed it, and slopes steepen toward the water and flatten into benches where the meadows sit. Rock bands run along the ridge crest and summit, with scree fans below and boulders seated in the soil. Bench edges and terraces have sharp breaks in slope. Ridge silhouettes read clearly from the tower: a notch, a lone crest pine, a rocky tooth.
2. **Trees with character, forests as masses.**
   - Each species has its own gesture:
     - sheltered, upright, orange-barked pine;
     - exposed, flat-crowned pine leaning away from the wind;
     - pale, slender birch in clumps;
     - rowan with berries at the edges;
     - low, dark alder along the water.
   - Age structure: a few old giants, mature trees, saplings in the gaps, and snags.
   - Named landmark trees, such as the lone pine in Bracken Meadow and the split birch at the ford.
   - Forests read as shapes with sky gaps from afar. They are denser in the draws, thin toward the ridge, and step down through shrubs into meadow.
   - Wind sway varies by species and exposure.
3. **Light and atmosphere.**
   - Colour layers with distance: saturated near ground, cooler middle distance, flat pale far ridges.
   - Dawn mist pools in the draws, hiding and revealing smoke. Long, warm evening light comes through the trunks.
   - Overcast weather makes the forest close and moody. Rain darkens bark and brightens moss, and haze hangs after fires.
   - From the tower, the sky is part of the composition.
4. **Ground that rewards slowing down.**
   - Needle litter under pines, moss on north faces and rocks, bracken at forest edges, heather and bilberry on dry shoulders, rushes in the wet meadow, gravel and ruts on the fire road.
   - Transitions run over metres, following moisture and shade, with no hard lines.
   - Game trails follow contours, the fire road is direct and worn, and footpaths fade where people spread out.
5. **Sound and stillness.** Building on the island sound from #191:
   - pine wind sounds different from birch wind;
   - the creek grows louder as you approach;
   - birds sing at the forest edges;
   - the tower deck is quieter and windy;
   - some places stay nearly silent, for contrast.
6. **Discovery and connection.**
   - Small finds: a cairn, a burned stump from a past fire, an animal trail, a gap with a view down to the harbor.
   - Wayfinding by landmarks and ridge lines, with the map closed.
   - Burn scars with standing snags are part of the land's story, and their visible recovery shows that the land remembers.

### Acceptance checks

These apply at every phase, beyond the technical tests.

- **Stop test.** Does a playtester pause, turn the camera, or take a screenshot?
- **Landmark test.** With the map closed, can they say where they are and how to get back?
- **Silhouette test.** Do the hero views read clearly as greyscale thumbnails?
- **Memory test.** Which place do players mention unprompted after the session?
- **Comparison test.** Is each hero view clearly better than the previous phase's capture?

## Phases

| Phase | Work |
| --- | --- |
| 0 | Branch, baseline and hero-view captures at their nearest current equivalents. **Not done as planned:** no baseline captures were made before the land changed. In the Art Director's reviews, the hero views passed the silhouette test in 1 of 5 in round 1, and 2 passed, 2 partly passed and 1 failed in round 2. |
| 1 | Design and bake the island: the generated height field, erosion, masks for the settled south, then the world bounds (camera, fog, map, ocean, physics). Review the bare land from the hero views first. |
| 2 | Tree and shrub species, habitats from the baked moisture, slope and exposure layers, forest placement and groundcover. **In progress:** fog is shared by every material ([#219](https://github.com/brylie/mission-island/issues/219)), the [habitat classifier](#habitats) is built, and [the forest](#forest) is planted, drawn and solid to walkers. Graphics detail (Automatic, High, Low) is in Options. Ground cover and litter footsteps are in. Footpaths and the fire road come with Phase 3. |
| 3 | The fire access road, its fallen logs (0.25–0.30 m, rounded, for the Fire and Rescue pickup) and the Alder Creek ford. **In progress:** the Workbench [road designer](workbench.md#design-roads) is built and [the fire road](#fire-road) is laid out, cut into the island and drivable. The west track and its [Alder Creek ford](#streams-and-the-ford) are in, and the creek floods in a cloudburst. Still to come: fallen logs, a washout, a stone-armoured ford bed, a trailhead gate and sign, and tree colliders along the road. |
| 4 | The Fire Watch on Cairn Summit, backcountry fire sites, hidden ground and sightlines, snag burn scars. Highwood's places are 222–520 m from the Fire Watch, against 26–102 m for today's fire sites, so a backcountry callout needs the fire road or a role on the way. See [open questions](open-questions.md#questions-to-answer). |
| 5 | Docs, verification and a two-player playtest |

## Habitats

`highwoodHabitatAt(point)` in `src/worlds/starter/highwood-habitat.ts` reads the baked ground and returns a weight from 0 to 1 for each of Highwood's habitats, summing to 1, so stands blend at their edges. The rules follow the [Highwood habitat cards](field-guide/highwood-habitats.md); their numbers are in `src/worlds/starter/layout/highwood-habitats.ts`. Each habitat claims a share of what the ones before it left, in this order:

1. **Shore.** The first 2–14 m inland, where spray and sand keep trees back.
2. **Wet woodland.** The wettest ground within 6 m, from the baked drainage (flow accumulation), below about 10–18 m. Drainage lines are a cell wide, so a bank reads the creek beside it.
3. **Exposed ridge**, then **heath.** Wind exposure, or bare rock. Exposure mixes height, ground facing into the prevailing Windstone breeze, and how far a point stands above the ground 12 m around it. On Starter Island that breeze blows from the south-east toward the north-west, so exposed trees lean north-west. The baked rock layer covers only the coast, so inland heath and ridge come from exposure alone; an inland outcrop layer is a follow-up. The outcrop meshes don't feed the classifier either.
4. **Bracken.** Gentle, deep-soiled slopes, in soft patches.
5. **Birch.** A grove on Birch Flats and a few patches elsewhere.
6. **Edges and gaps.** Openings in the canopy.
7. **Pinewood** takes what is left: it is the matrix the other habitats sit in.

It works in two steps. `highwoodGroundAt(point)` reads the ground drivers: height, slope, soil water, wind exposure, bare rock, distance from the shore, three patch values and the pull of Birch Flats. `habitatFromGround(ground)` turns those into the weights. Keeping them apart lets the [living habitat](design/living-habitats.md) tools shift one driver, such as soil water, and see what the wood would become. `highwoodSample` in `highwood-habitat-source.ts` does that for a simulation patch.

The test (`test/highwood-habitat.test.mjs`) checks that pinewood covers the most ground, that every patch habitat appears, that Cairn's crown is ridge and that Birch Flats is birch. Today the dominant shares are about 43% pinewood, 12% birch, 10% bracken, about 4–9% wet woodland, depending on sampling, 6% edges, 4% heath, 2% ridge and 14% shore. Show the `highwood-habitat` [debug overlay](iteration-tooling.md) to see the mosaic on the ground. A sample costs about 11 µs, so placing a forest at load stays cheap.

## Forest

Highwood is planted in three layers from the [stand tables](../src/worlds/starter/layout/highwood-planting.ts): a canopy (one candidate per 5 m cell), an understory of shrubs, saplings and bracken (2.5 m) and deadwood (12 m). Each candidate rolls its habitat from the classifier's weights, then the habitat's cover, species and age. Plants keep off sand, steep ground and routes. Where wind exposure passes 0.5, trees and shrubs grow their exposed form and turn their lean downwind.

- **Regeneration.** Scots pine needs light to establish, so young pines and pine saplings grow at edges and in gaps, not under the closed pinewood canopy, whose floor carries bilberry and heather.
- **Clumps and glades.** Native pinewood grows in irregular clumps with open glades between, not in rows. Soft noise patches about 38 m across scale the canopy's cover by up to 85% either way, and 18 m patches do the same for the understory. Canopy trees vary in size by up to a quarter either way, and the pinewood mixes old, mature and young pines.
- **Kept-open views.** Canopy and deadwood keep out of a widening corridor along the summit-home and Cairn south-west sight lines, as gaps on a crest would, so players stopping there see what the capture presets show. A test keeps the corridors and the presets in step.

`npm run island:generate` bakes the road layer and then the planting after the terrain (`scripts/plant-highwood.mjs`): 32,925 plants at 8 bytes each plus the ground raster, 351 KB. The host and every screen decode the same [planting](design/juniper-inventory.md) at load. A source-hash test over every file the planter reads catches a stale bake, and the test re-plants and compares every plant's position, heading and size with the bake.

- **Drawing.** `src/highwood-forest.ts`. Beyond 80 m from a tile's nearest point, its trees are merged far silhouettes, one mesh per 64 m tile and material. Within it they are detailed templates drawn as thin instances, one batch per template, rebuilt only when the set of near tiles changes; a 16 m dead band stops tiles flickering between tiers. Understory draws within 45 m. Far silhouettes use their own copies of the tree materials: sharing a foliage material with the near thin instances made the far crowns vanish.
- **Ground cover.** The planting bake also writes an 8 m ground raster from the habitat weights: needle litter under pine (and half under edges and birch), heather on heath and the exposed ridge, moss in wet woodland, and bracken. The Highwood terrain tiles carry it as a `groundCover` vertex attribute, and the ground shader lays the `pine-duff` texture for litter at true size (48 mm needles in the recipe, 2.6 repeats per metre, mixed with a coarser sample at 0.37 repeats per metre to break up the tiling) and tints for heather, moss and bracken over the turf (`highwoodGroundCover` in `src/assets/geometry/starter-landscape.ts`). Bracken is stored inverted, because a mesh without the attribute reads it as full; the authored south has none. Footsteps sound as litter wherever litter is the strongest cover and passes 0.3, so birch and edge ground (which bake to exactly half litter) don't flicker between litter and grass.
- **Fallen logs.** Each log lies along the contour, either way along it, and tilts to follow the ground from its root to its far end (`logHeading` in `src/worlds/starter/generation/plant-highwood.ts`, with `highwoodLogLie` in the stand tables). A spot is rejected if the ground under a 7 m log bulges or dips more than 0.13 m from that line, so logs rest on the ground. The drawn log and the walking solid read the same tilt (`logRise` in `src/worlds/starter/highwood-planting.ts`). Real windthrow points downwind instead; see the [deadfall log](field-guide/highwood-plants.md#deadfall-log) entry.
- **Wind and crowns.** The [wind model](../src/audio/wind-model.ts) uses the crown grid in `src/highwood-solids.ts` alongside the island’s hand-placed trees to find shelter and the two nearest crowns. Listen for the hush of pine needles and the flutter of broad leaves. Each [rustle](../src/assets/audio/wind.ts) has a 4 m spread radius. As nearer trees take over, the sound glides across the stereo field over about 1.2 seconds. Volume changes and the mix of needles and leaves ease over 0.8 seconds. This keeps the wind from seeming to sweep through your head as you pass a trunk. [Positional effects](../src/audio/spatial.ts) such as a sail rustling still come from a precise point so you can locate them.
- **Walking.** `src/highwood-solids.ts` sizes trunks, snags and logs with the tree catalog's collision, from the same seeds as the drawn trees, and files them in a 4 m grid. A walking check reads the few cells around a walker, about 0.7 µs. Logs can be jumped onto, not stepped onto: a walker is stopped by any prop whose top stands more than 0.055 m above their feet (`propTopLeewayM` in `src/simulation/movement.ts`). Bare ground lets a walker step up 0.27 m, plus a little more for a longer stride, and a jump peaks at about 1.38 m. Shrubs and bracken are soft. Granite outcrops and clitter are solid too: each block is a rectangle on its footprint with its corners rounded by half its half width, its top leaning by up to 6% per metre (11% on a boulder) as the drawn block's does, so feet neither sink into the drawn crown nor float above it on the low side. The drawn block always stays inside it: each block is scaled so its widest bump just meets the rectangle, so its sides usually sit within about 5 cm of where a walker stops, and up to about 0.3 m where a bump dips at one end of a long block. Each block in an outcrop tops the ones below it by at most 1.3 m, under the 1.38 m jump peak, so you can climb an outcrop block by block. Trees add no physics bodies.

## Fire road

Six graded roads, about 2.37 km in all, give the Fire and Rescue crew vehicle access to Highwood. They were laid out with the [road designer](workbench.md#design-roads), starting from Suggest route, and live in [`roads.ts`](../src/worlds/starter/layout/roads.ts). They are graded as one network ([architecture](architecture.md#graded-roads)), so every junction meets without a step or seam.

| Road | Route | Length | Grade limit | Tightest bend |
| --- | --- | --- | --- | --- |
| Highwood fire road | From the harbor road beside the Fire Watch's lookout trail, straight up the valley west of Cairn to the Alder Creek valley | 453 m | 12% | 12.7 m |
| Cairn Summit spur | Leaves the fire road in the valley and climbs Cairn's south-west flank, with one hairpin, to a pad on the ridge about 46 m up | 242 m | 15% | 8.3 m |
| Pine Draw road | From the end of the fire road across Alder Creek's valley to Pine Draw, with one hairpin | 208 m | 12% | 11 m |
| Cairn ridge road | Leaves the Pine Draw road before its hairpin and climbs east onto Cairn's ridge, joining the spur's lower leg and closing a loop | 126 m | 15% | 9.5 m |
| West track | A track (3 m wide) that leaves the fire road in the Alder Creek valley and runs west, dipping through Alder Creek at a [ford](#streams-and-the-ford) just above the creek's mouth. It ends at a sheltered landing on the cove west of the creek, short of the western upland: the valley above is too steep-sided for a track without deep cuts. | 228 m | 16% | 8.4 m |
| Headwaters fire road | From West track, east of the ford, up the tributaries to Westfell lookout and back along the high shoulder to Pine Draw | 1,113 m | 12% | 9.6 m |

**Two ways into the woods.** For the old walk, cross at Alder Ford, leave the vehicle where the track ends and follow the painted posts and worn ground uphill. For the high circuit, turn uphill before the ford. The [fourth lookout](mechanics/fire-watch.md) stands near the furthest bend. The other end joins Pine Draw, so the crew can approach either way from the valley. The two arms share the same approach from the harbor. There is still a long way to go on foot beyond the ridge.

- **Shape.** The roads run straight where a straight road holds the grade, and curve only along contours and in switchbacks ([decision](design/decisions.md)). At the centreline, cuts stay under about 4.2 m and fills under 4 m (a test holds them under 4.5 m and 4 m); the junction landings deepened the two steep branches' cuts by about a metre; the banks beside a hairpin or a deep cut stand taller, up to about 9 m on the Pine Draw road.
- **The summit.** Cairn is an 80 m massif. The spur ends at a pad on the ridge below the crag, and the last 34 m of climb is on foot.
- **Junctions.** Each branch leaves its road at 30° or more, through a rounded mouth, and the road it leaves is as it would be alone, within 2 cm. Its solved profile keeps its first 12 m within 6%, a landing to stop on before it climbs, then eases up to the road's limit over 10 m. As built, the mouth's blend into the host steepens those metres to 6.5–10%, against 16–22% before the landing. At the trailhead the fire road's first 6 m are asphalt, so the village's paving runs into it.
- **Drainage.** Wherever the grading leaves a hollow that would hold water, a culvert takes it to lower ground: 40 in all, 39 with an outlet (the other is a 3 cm puddle by the village end of the fire road), including one where the Pine Draw road leaves the fire road across the head of Alder Creek (two before the junction landings regraded that mouth), found by [`road-culverts.ts`](../src/road-culverts.ts). An inlet beside the road has a stone headwall. An inlet in a cut or on the road has a drop inlet. Its rim stands 4 cm above the finished gravel. Look for an iron grate at the [bend on Headwaters](mechanics/fire-watch.md#the-bend-above-alder-creek). The outlet's headwall stands at the fill's toe with packed stone below it ([`culvert-plan.ts`](../src/assets/culvert-plan.ts)).
- **Alder Creek pool.** At [Lantern Water](mechanics/summer-day.md), a narrow outlet crosses the foot of the jetty ramp. The bed stays below the waterline from inlet to spillway. [The drainage test](../test/road-grading.test.mjs) samples the channel every 10 cm, floods back from the outlet over connected submerged cells and continues downstream across the ford. Two small gutters drain around the mill foundations. These are terrain grades. The game doesn't solve changing water levels or discharge through the grating.
- **Vehicles.** The flatbed, pickup and tractor each climb the spur's steepest straight stretch on full throttle and stay on the 4 m road ([`test/game-fire-road.test.mjs`](../test/game-fire-road.test.mjs)). The pickup's [practice tour](mechanics/learner-driving.md#the-rescue-tour) drives a loop through Highwood on these roads, with stops at the trailhead, a culvert, the Cairn turnoff, Alder Creek, the Pine Draw hairpin, Cairn's ridge, the ridge junction and the summit pad, read from the roads' dots, samples and culverts.
- **Surface.** Every road, paved and graded, is one continuous surface, so the trailhead and every junction meet without a seam. The graded roads are packed earth with two darker wheel ruts, distinct from the pale gravel of footpaths, and a paler verge out to the shoulder's edge. Footsteps crunch on the carriageway, sound like bare ground on the verge, and stop sounding like a road past its end. On the map the roads are drawn with a dark edge so they read on every kind of land.
- **Planting.** Plants keep 3 m from a road's edge, and trees, logs and granite outcrops keep off its cut and fill banks, where only ground cover grows. One test, `plantFits`, decides this for the planting bake, the drawn forest, the trunks walkers bump into and the rocks, so they always agree.
- **Baked.** The roads' cut and fill, culverts and the outline the terrain is cut to are baked (`npm run island:roads`), so the game loads them instead of working them out each time; a road designer preview is still graded live. See [graded roads](architecture.md#graded-roads) for the load times before and after.
- **Known gaps.** There are no ditches or surface cross drains, such as rolling dips, open-top culverts or cross ditches, so the low side of the fire road's cut carries some of Cairn's runoff down to the village plain. The Alder Creek ford's bed is plain ground, not yet armoured with stone, and a flooded ford stops crew on foot but not vehicles.

## Streams and the ford

Highwood's streams are worked out from the terrain and swell with the island's storms. The [watersheds](field-guide/processes/watersheds.md) page explains the real hydrology and what the island simplifies; [baked streams and storm flow](architecture.md#baked-streams-and-storm-flow) and the [craft page](craft/watersheds-and-streams.md) explain how it is built.

- **Land.** Highwood has grown west and north, and the island is now about 56 ha. Westfell, a broad granite upland about 43 m high, fills the new west. Alder Creek rises near its western end at about 30 m, winds east for about 700 m between Westfell and the southern hills, then turns south through a narrow, steep-sided valley to the west cove. Its basin is 13.7 ha, about a quarter of the island. [Island generation](design/island-generation.md#rivers) explains how the valleys were cut.
- **Streams.** A stream begins wherever 2,000 m² drains to one line. Each is drawn in the streams' [own shader](craft/watersheds-and-streams.md#drawing-the-water), as wide and deep as its flow (never thinner than a readable strip), turning silty as it floods. The `watersheds` and `streams` [overlays](iteration-tooling.md#debug-overlays) show the basins, their divides and the network.
- **Storms.** A nine-day storm pattern rides the weather's showers, from drizzle to one cloudburst that peaks at 110 mm/h.
- **The ford.** The west track dips through Alder Creek at a ford 14 m long. On most days the crew wades across. In the cloudburst the water over it reaches a hazard rating of about 1.37, danger for most people, and the ford stays closed for about 5 min 23 s of play at the summer pace (43 s on the quick clock), a little over two island hours. While any stream is in flood the host stops crew on foot from wading in and tells them: "This stream is in flood, too deep and fast to wade. It should drop in a couple of hours." Vehicles aren't stopped yet.
- **Views.** `highwood-creek-ford` now looks across this ford from the east bank; `alder-ford-above` looks down on it in rain. The performance table's Alder Creek row was measured at the old viewpoint.

## Performance

**Targets.** 60 fps on the development machine (an M1 Pro) in the tower, island and forest views, and 30 fps on older computers, such as a laptop with integrated graphics from about 2016, through a low quality tier. Players shouldn't notice the economies:

| Concern | Approach |
| --- | --- |
| Physics | Trees get no rigid bodies. Walking checks nearby trunks through a spatial grid, not every tree. Vehicles don't meet Highwood trunks yet; Phase 3 adds trunk colliders only along the fire road and tracks, merged into one body per tile. Each static body the host adds raises the cost of every physics step (see [#230](https://github.com/brylie/mission-island/pull/230)). |
| Draw calls | Far trees merge into one mesh per 64 m tile and material, culled whole when off screen. Near trees are one thin-instance batch per template across all near tiles, so they are few draw calls but not culled per tile. |
| Detail | The near tree (600–1,500 triangles) switches to the far tree (60–160) by distance to a tile's nearest point, 80 m on High, with a 16 m dead band so trees don't flicker. Understory draws within 45 m; beyond it, the ground cover texture and tints carry the habitat. Exposed crest trees always draw detailed, because a tier switch on a skyline shows. Understory casts no shadows. |
| Culling | Frustum culling per tile, and nothing past the fog's end. Babylon's occlusion queries answer a frame late and cost one query per mesh, so a ridge mask from known viewpoints comes first, and only if the numbers ask for it. |
| Older computers | **Options → Graphics → Detail**: Low renders at two-thirds resolution (about 44% of the pixels), turns off shadows, and pulls the detailed-tree range in from 80 m to 40 m and the understory from 45 m to 20 m. Automatic starts at High and drops to Low once, for the session, when frames average slower than 40 ms for 4 s after a 6 s settle; 40 ms sits clear of a 30 Hz cap. Tiers are in `src/assets/recipes/graphics-quality.ts`. |
| Guard rails | Draw calls, triangles and frame time per hero view, from `npm run capture`'s perf numbers. #198 tracks checking them in CI. |

**With the forest and roads** (development machine, headless capture, `npm run capture`, High, measured 2026-11-24 with the granite outcrops in):

| View | Frame ms | Draw calls | Triangles |
| --- | --- | --- | --- |
| Cairn Summit, north at dawn | 4.9 | 853 | 1.67M |
| Fire road, midday (meadow edge on the road since Phase 3) | 5.1 | 865 | 1.13M |
| Birch Flats, evening | 4.0 | 651 | 0.69M |
| Cairn Summit, looking home (the whole village in view) | 6.8 | 1,396 | 1.52M |
| Alder Creek ford (roads in, Phase 3; the old viewpoint, before the west track) | 4.2 | 715 | 1.33M |
| Cairn from the south-west | 4.5 | 755 | 1.38M |

All hold 60 fps here. Most views draw 0.7–1.7 million triangles, mostly near-tier crowns, their shadows, the always-detailed crest trees and close understory, so older computers rely on the Low tier. Its savings are not yet measured on an older computer; that belongs to the two-player playtest.

Highwood's granite adds about 27,000 triangles in 17 tile meshes, one draw call each: about 155 rocks, 79 of them outcrops. The woolsack blocks' taller stacks pass the face-height rule more often than the old slabs did. The table above was measured before that change.


Baseline on main `7a838c0`, in the `fire-watch` playtest, read with `?dev=1&perf=1` in the game address (see [the dev view URL](iteration-tooling.md#the-dev-view-url)). Compare the frame time and the draw calls; the browser pane's FPS is throttled.

| View | Frame ms | Draw calls | Triangles | Load ms |
| --- | --- | --- | --- | --- |
| Island view | 11.7 | 2,252 | 744k | 352 |
| Ground, Fire Watch stairs | 6.8 | 1,117 | 531k | 352 |

On the host, island start took 36 ms and a tick 2.0 ms before Phase 3. Since the road bake ([#285](https://github.com/brylie/mission-island/issues/285)) the host reads the road raster from `road-layer.ts` instead of building it (about 140 ms), but it still grades the roads' profiles (about 30 ms) the first time a road's clearance is asked, so island start needs re-measuring. A larger island must pad the physics heightfield to at least square: cannon-es clamps both ray-test indices to the heightfield's first dimension, so wheel raycasts would miss the far rows of a field that is longer north–south than east–west.
