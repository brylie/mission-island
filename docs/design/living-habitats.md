# Living habitats

**Design · Active in the game and Workbench · 16 December 2026**

The island's wildlife should feel like a natural system that players explore, not a set of animals standing at marked spots. This page says how the game models that system, what the first slice builds, and what is still to decide. Try it in the [living habitat sandbox](../workbench.md#run-a-living-habitat).

**Model purpose: illustrate and explain.** It shows that food, cover and hunters shape where animals are and what they do. It does not predict real numbers.

## The idea

The crew can return to a familiar habitat and find different animals there. The ground decides what grows. What grows decides what food and shelter there is. Animals are put down by a seed where the ground suits them, and from then on each one decides what to do from its hunger, the hour, the rain, the cover around it, the other animals and any walker nearby. What a player sees on a given evening follows from all of that, so two evenings on the same slope differ.

The model has four layers. Each reads only the layer below it.

| Layer | What it holds | Changes | Where |
| --- | --- | --- | --- |
| Ground | Height, slope, soil water, bare rock, wind exposure, distance from the shore | Never, unless a tool edits it | `highwoodGroundAt` in [`highwood-habitat.ts`](../../src/worlds/starter/highwood-habitat.ts) |
| Habitat | Shares of pinewood, edge, heath, ridge, wet woodland, bracken, birch and shore that sum to 1 | Only when the ground does | `habitatFromGround` in the same file |
| What the habitat offers | Ground cover, canopy, how much food a cell can hold, how well it suits each species | Food stocks change as animals eat and plants regrow | [`habitat-grid.ts`](../../src/habitat/habitat-grid.ts), tables in [`habitat-ecology.ts`](../../src/assets/recipes/habitat-ecology.ts) |
| Animals | Each animal's place, energy, what it is doing and why | Ten times a second | [`habitat-sim.ts`](../../src/habitat/habitat-sim.ts), [`habitat-animals.ts`](../../src/habitat/habitat-animals.ts) |

This follows how a real pinewood sorts itself: soil, water, slope and wind decide what grows where ([Highwood habitats](../field-guide/highwood-habitats.md)). The older code already classified Highwood this way. The change is that habitat is now a pure function of the ground drivers, so a tool can shift one driver and watch the habitats, the food and the animals respond. The classifier's output did not move: the planting bake that reads it is unchanged apart from its source hash.

## What is real and what is tuning

Who eats what, where each animal lives and when it is active come from the [field guide](../field-guide/highwood-animals.md), which names its sources:

- Bank voles eat mostly plants (seeds, fruit, leaves), keep to dense vegetation such as bracken, and are active day and night (*source: mammalsoc-bank-vole, wikipedia-bank-vole, ptes-bank-vole*).
- Tawny owls eat mainly mice and voles, are nocturnal, roost by day, and hunt by dropping from a perch (*source: woodtrust-tawny-owl, wikipedia-tawny-owl*). The bank vole is among their prey (*source: wikipedia-bank-vole*).
- Pearl-bordered fritillaries use bracken slopes and woodland clearings, and the adults feed on spring flowers (*source: bc-pearl-bordered-fritillary*).
- A vole avoids its hunters by keeping to dense vegetation (*source: woodtrust-bank-vole*). In the model, cover is what saves a vole when the owl strikes.

Every number is game tuning: how many animals a hectare carries, how fast food regrows, how hungry an animal gets in a day, how far an owl hears, how often cover saves a vole. They are chosen so a 96 m patch shows its cycles within a few island days. None is a field measurement, and the tables say so. *Unsourced:* that the owl finds voles by sound and hears a moving one sooner, that rain makes an owl's hunting harder, that hunter numbers follow prey, that food regrows faster with light and soil water, that a butterfly cannot fly when cold (the field guide marks "adults fly only in sunshine" as unsourced), that voles space themselves out, and that animals get used to a walker who keeps their distance.

## How an animal decides

Each step, an animal works down this list and does the first thing that applies:

1. A hunter close by, if it notices, or a walker inside its flight distance: it flees. An animal that hides runs its refuge distance (8 m for the vole) to the best cover on the side away from the threat; others run straight away, or the nearest way that is land.
2. A walker inside its alert distance: it stops and faces the walker. If the walker comes no nearer it settles after four seconds and takes no notice of them for the next thirty.
3. It has no energy left: it walks, cell by cell, the shortest way over land to the edge of the patch, and moves on. One that water shuts in is taken to have flown or swum.
4. It is not its hour (an owl by day, a butterfly in the dark or when the rain is above 20%): it rests, first making for shelter if it wants some.
5. Heavy rain: it shelters the same way. A starving animal does not: it feeds through the rain, and stops minding cover. An animal that is already eating finishes its meal first. The owl does not: it takes no notice of rain, as in its kit study.
6. It is hungry: a hunter listens from a perch and flies at what it hears; a grazer feeds where it stands if the food and cover are good enough, and otherwise travels to the best food in its range.
7. Otherwise it idles, wanders within its range, or rests if it is well fed and under cover.

An animal that is leaving reacts to nothing. One that flees runs until it has covered that ground, about ten seconds for a vole, before it thinks again. A butterfly caught by dark or rain comes down whatever it was doing, even leaving, and stays put whoever comes. Each animal also has a small chance, every ten seconds, of moving on for no reason but time.

The flight and alert distances come from the [animal kit](../craft/animal-kit.md)'s own reactions, so the kit's studies and the simulation agree. The simulation names an activity, and a table maps each activity to one of the animal's kit states, so the kit still does all the posing.

Three things make it a system rather than a set of separate animals:

- **Food is eaten and grows back.** A vole that feeds in one cell lowers its seed stock, and when the stock runs low the vole travels to a richer cell. Stocks regrow with daylight and soil water.
- **Hunting depends on behaviour and cover.** The owl hears a scurrying vole much sooner than a resting one. A vole struck in bracken usually escapes, and one struck in thin cover usually does not. Rain covers the sound.
- **Numbers follow food.** A patch's [carrying capacity](../field-guide/glossary.md) for a species is what its suitable ground and its present food allow. When numbers are below that, newcomers arrive: voles are born beside a well-fed parent, owls come in from the edge at night, butterflies appear on warm days. When food is short nothing comes, and a starving animal leaves. The owl's food is voles: with no voles no owl arrives, a starving owl leaves, and with no owl the voles recover.

Each animal carries a short reason for what it is doing ("hungry", "heavy rain", "a tawny owl close"). The sandbox shows it, and a field journal could quote it later.

## Time

An island day spans 480 calendar units. Those take eight minutes in a quick run and an hour on a new host ([conventions](../conventions.md)). The model works on three time scales.

| Scale | What changes |
| --- | --- |
| Within a day | Who is awake, who shelters from the shower, where the voles feed, when the owl hunts |
| Across days | Food stocks rise and fall, animals arrive and move on, the owl comes and goes with the voles |
| Across seasons | Nothing yet. [Climate and seasons](climate-and-seasons.md) plans four seasons ([#32](https://github.com/brylie/mission-island/issues/32)). When they exist, regrowth rates, which species are present (the whinchat and the fritillary are seasonal) and breeding should read the season. |

## Never the same twice, and still the same for both players

The simulation is deterministic: the same seed and the same surroundings give the same run. That is what makes it testable, lets a save carry on exactly where it stopped, and lets the Workbench replay a moment.

**Finding a listening place.** [The survey](../../src/woodland-sites.ts) visits scattered sample points once when the world opens. It tests slope, woodland cover, exposure, wetness and rock. The island recipe holds the roll fixed when you edit density. Two authored glades ensure that an outing from the ford or the west track always has somewhere worth watching. Neither pins an animal to a coordinate. The current seed admits five other woods. A day number offsets the seed when a patch first wakes.

**Between the glades.** The [canopy survey](../../src/simulation/canopy-flight.ts) groups mature trees that already grew on Juniper, including the coastal stands. Seeded candidates need three spaced trees within 19 m, away from other groups and with room past building footprints. A bird needs usable bark and bough contacts. The host resolves one tree per wildlife step near either player. A jay or woodpecker can fly across search buckets, shift away from footsteps or shelter at night and in heavy rain. These smaller ranges add no deer or food-web patches. The 46 m bird draw limit is shared across quality levels. A transmitted bird may still be hidden by leaves or ground.

**Moving a road.** We once cut a strip through Highwood and lost the orchard fox. The list of surviving trees had changed length. That shifted the random draws for trees well outside the cutting. The canopy now draws rank and bird choice from the centre tree’s position rounded to a metre. Group spacing is 41 m. Centres that survive keep their keys and draws. Local neighbours, routes and feeding openings can still change. Older numbered jay caches remain where they were buried if the spot is still usable.

Two existing walks have first pick of their original trees in the [ground survey](../../src/simulation/browse-runs.ts). At the pear rows and above Alder Ford we retain a starting tree and seed. Both still have to pass the same checks for a usable trail and two escape routes. The [road preview test](../../test/road-layer.test.mjs) drives a draft through a canopy patch and checks distant groups and trails.

**Following a run.** Look for a narrow parting in the grass, sometimes with a few softened, split impressions in a hollow. Stand just northwest of Westfell lookout and look past the prints towards the birches. You can follow the wear either way without seeing its maker.

[Browse runs](../../src/simulation/browse-runs.ts) start in spaced Highwood tree groups. The survey tries short bends, checking the ground every half metre against slope, water, roads and the game's solid obstacles. It scores openings for browse by gaps, moisture, rock and slope. The visible strip runs from a flattened bed to the chosen feeding ground. Soil, litter and old impressions are a seeded interpretation of past use. They persist on empty runs and remain distinct from the sharper prints a passing deer leaves for 65 active seconds. Grass is shorter on the strip even as nearby fire damage heals.

Each run can have one [visitor](../../src/simulation/run-visitor.ts) or stay empty. Deer, hares and foxes move at different speeds, pause, sometimes turn early and can retreat beyond either end along checked escape legs. Rain draws them to shelter. Either walker within 79 m of the nearest route segment wakes the same resident. Time on the run pauses outside that range. The paths are shared between machines, while exact poses and fresh tracks are session state. These small ranges do not simulate migration, hunting or a persistent population. The original Hollow and listening patches retain their own rules.

**A longer walk.** Most runs stop after 27–48 m. A second survey tests space past the feeding opening, keeping only continuations to a different dominant habitat. These bends must clear earlier paths and leave a way out. The Headwaters survey found 41 runs, four of them longer (87, 132, 135 and 141 m). Extending a route never adds a resident. At Westfell a 135 m run ends just behind the tower. Above Alder Ford an 87 m run follows the bend near the road. Both are quiet. Follow it both ways and watch how the old impressions, bent grass and tree cover read on each turn.

**What did it eat?** When an undisturbed roe deer pauses, it checks open ground within reach on either side. It turns towards a promising verge, then [clips a patch](../../src/simulation/nibbles.ts) under its lowered muzzle. A full nibble takes about four seconds and leaves the same minimum grass height fraction as sheep pasture. It can cut a smaller amount and move on. Recently visited spots lose priority at the next stop. The choice uses terrain, rock, shelter from obstacles and moisture as proxies. It does not count individual blades or consume flowers. Sparse or burned ground can show little change.

Both players share up to six recent bites per route deer. Each camera renders its nearest four on the existing grass, even if those tiles reload. The maximum crop grows back over three island hours. A sleeping route catches up on return, including after an overnight rest. The session keeps these temporary changes in memory. Restarting the host or rebuilding the paths resets them. This applies to the roaming roe deer, not the separate listening-patch deer.

**Where to look.** Highwood here means generated land beyond the original authored core, including coast, wet ground and edges. In 1,024 random land draws (seed 9246, reject water only), 278 were within 25 m of a path and 116 within that distance of a roe route. All eight landscape types had some path coverage. Only two of 54 draws in the authored core were near one. Ships, village streets and many open slopes have no such local population. These are distances to habitat, never sightings. The separate canopy, Hollow, village and pasture systems still operate.

**Watching the wood.** Either player within 105 m starts a 64 m sampled patch. The [game adapter](../../src/simulation/forest-life.ts) passes both walkers, hour and rain into the Workbench's existing food web ten times a second. Voles use extra cover near the fallen bough when it has regrown enough shelter. Each owl selects a real branch. The client bends grass near the closest observed deer so two players in different clearings each see a response. Each call starts once per action. Moving in and out of earshot changes what a player hears without restarting the action. The deer chooses between canopy shelter and fresh browse and traces a cloven path. The most disturbing approach wins, so a passenger arriving by truck can change a distant partner's view. The grazing model and its tracks cross 4 m cells freely. They can leave the grid. A crew following a deer or its visible tracks keeps the site awake even past the original radius. A wet or roosting bird can still take flight if disturbed. Voles and the hunting simulation still have a finite home patch and can leave the population through its edge.

**Saving a memory.** Both clients get the same positions, actions and tracks. When nobody is near, the host keeps the patch in memory and pauses it. Reconnecting to that host preserves the encounter. A server restart recreates populations. Notebook discoveries, the island clock and storm-wood choices survive in saves. A bird may have moved when you return.

**At different scales.** The same terrain-driven ground cover supplies the near grass. A moving window keeps up to 49 eight-metre tiles on High and 25 on Low. It adds at most two per frame and bends near feet. Long views and low settings reduce that work. Wildlife has its own visibility range so binoculars can still pick out a deer. Wings and legs animate from a shared action. The phase of an individual wingbeat can differ on two screens.

**The host owns animal state.** Decided on 2026-12-05. In co-op, every screen must show the same animals doing the same things, so two players can point at the same owl and share the discovery. The host steps the simulation and sends each animal's place, heading and activity; each screen poses the kit model from that. This is how Juniper Hollow's hares and fox already work. The alternative, replaying each animal from a seed on every screen, only reproduces while nothing the animal senses has changed, and a walker is always changing it.

## What the birds leave behind

Look north-west from Westfell’s north shoulder in quiet morning light. Watch a jay from several steps away. If it drops from a low branch to work the litter, look for a patch of turned soil after it leaves. Remember the gap between the trees. A jay might come back for its seed, or you might find a small green shoot on another morning. Try looking below a favourite resting branch farther west for a few soft grey, flecked owl pellets.

These are game rules. Some woodland and canopy jays try one cache in a clear landing gap. Nearby walkers, heavy rain and darkness discourage the visit. The ground mark requires an actual gathering pose. A returning jay can clear it at the same spot before growth begins. The pine starts after 0.43 island days and reaches its small final size by 2.4 days. It uses Juniper’s young pine model and stays decorative. No new collision, canopy, seed source or player task is created.

The host keeps up to 96 unrecovered seeds in the optional **seedCaches** save field, one per bird identity, with position and island time. Older saves start empty. A new host checks locations again and leaves surviving seeds to grow even if its birds have changed. Sleep and travel advance growth. Time with the server stopped does not. A paused bird never retrieves a seed offscreen.

An owl must settle on a real roost. Time on that branch accumulates while the patch runs. Feeding shortens the wait. Signs last through a night away, fading by 2.8 island days without renewed use. Pellets and perch attendance reset on host restart. Both walkers receive the same nearby marks. The independent landscape study uses its own temporary history. There are no map pins for these clues.

## Fallen wood after rain

Try the Westfell edge. Walk about nine metres north-east from the playtest arrival and look along the mossy log after the first afternoon shower. Stand back a few steps and give the bark five quiet seconds. Either walker can send a tiny beetle into hiding. Come back the following morning to compare the wood.

Juniper’s honey caps and bronze beetles are fictional. The short growth cycle makes change visible within a family session. The caps are scenery, with no collecting or field identification. A seed, ground wetness and shelter choose some ordinary fallen logs. The story blowdown above Alder ford keeps its own succession. Each cluster follows the calendar from the start of the most recent scheduled shower. A new game starts dry. The delay varies by log, growth takes 3.2 island hours and sheltered, damp sites retain caps longer. All taper away before the next shower. Changing day length changes the wait in real minutes. A Workbench weather override can change beetle activity but cannot create past showers.

The host checks up to three nearby logs per awake player within 21 metres, sharing overlaps. Beetles move in daylight between downpours. Of the 107 eligible logs, 84 have bronze beetles. Seventeen of the remaining logs score at least 0.61 on Juniper’s dampness scale and host a slate woodlouse instead. It uses the same tilted bark and shared retreat clock, moving more slowly in the dim light between 8% and 64% of the daylight curve. Those thresholds and the enlarged figure are for visibility in this game. When everybody leaves, their small movements stop and restart on return. Cap size is reconstructed from island time even after sleep or reload. The same tilted bark triangles support both at close range. Look within 16 metres. In the landscape study a camera can inspect without startling a beetle. The wildlife map has no extra pins for these tiny encounters.

## The old close and two shores

From the mill horseshoe pitch, walk southwest about 70 metres, uphill from Lantern Water. Look back through the low trees toward the water. A missing tree, two short rows, a broken hinge and a few herbs hint at what used to be here. The old pears use a lower, wider version of the island's branching model with their own pruned crown and fruit attached to limb points. The wood and post are solid. Leave the gap clear for walkers and wildlife.

On a fair afternoon look for tiny hoverflies above a bruised pear. These are local visual details following the same island clock. A shared fox already passes the opening on its regular run. From late afternoon into dusk it sometimes stops to nose the fruit. Stay back about eight metres. A close walker, noise or heavy rain can interrupt the visit. The fox can pass without stopping, and the trees never summon a second animal.

From Pine Draw, walk northeast about 125 metres to the trees above the north coast. Look across the slope, then down toward the beach. Juniper’s fictional older shoreline echoes the modern one in the colour and shape of its pebbles and a few fan-shaped shell marks. Each traces the actual terrain near a different elevation, breaking at obstructions and steep steps. Ground cover thins around the exposed stones. Their story leaves the date and the cause of the change open. These places have no collection task or effect on saves.

### Two things to compare on a walk

Look back at the old hinge from inside the pear rows. Two little tags hang from its studs. Try the binoculars (V) from a couple of steps away and pan with WASD. The tags sway with the orchard clock and have no collection state.

Look for a framed crossing on the side of Seabrook Hall facing the narrow lane. Compare the stripe and three bells with the old paint that washes up on the sand just west of Shellglass Tide Pool, between the pool and the parasol. This is a piece of painted timber, with no claim about what happened to Kestrel. Either end can be found first.

[The board](../../src/simulation/storm-board.ts) follows one shared calendar, even when both players are away. The game uses its heavy shower cycle as a proxy for rough water. The timber moves in between 1.1 and 3.4 island hours after the rain starts, rests near the wrack until hour 20, and slips back over four hours. The Shellglass tide shifts the landing a little. Try the first clear afternoon after rain or the following dawn. A fresh dry start leaves the beach empty. There is no separate storm forecast, hydrodynamic drift simulation or save record.

## Tidal shelves

**In play · 14 December 2026.** Driftwood and two older coastal sites keep a reliable encounter. All use the same [individual school simulation](../../src/simulation/fish-school.ts) as the trial. A second source of life is the [shelf survey](../../src/simulation/feeding-grounds.ts). At each terminal reach, the survey tests 60 probes. Eight surrounding depths measure turning room, shelter and the strongest downward slope. A separate random draw orders suitable mouths. At most four win, separated by at least 118 m. A designer can also reserve up to four additional fixed sites. [Try both in the Workbench](../workbench.md#travelling-shoals).

A moving school can cross a survey boundary as it follows a changing feeding centre. Ahead of it the survey chooses one course of up to 16 m with water beneath it, favouring the contour. The steering pulls gently back towards this centre. Each fish still has its own speed, neighbours, turn, alarm and route around a bank. A paddled or occupied skiff is one disturbance. Two people in the water are two. One shared sighting records the school. Its return after a disturbance is something to watch together. The grid is a measuring aid.

**What persists.** The host keeps current positions through a rejoin. A restarted host retains discovery notes and regenerates sites from the same world data. It starts new fish motion. Driftwood keeps running. The others sleep with no connected player inside 115 m of their origin. A camera draws a school inside 75 m of its first fish. The extra space allows for travel and the follow camera. A school has six bodies created on first approach. The foraging route does not model tides, plankton growth or migration. The separate isolated trial can replay a drawn skiff route. The game uses its actual skiff and players. Saltwind retains its earlier fish presentation.

## Scope and order of work

The model is island-wide by design and Highwood-first in practice. A patch is built from any function that says, for a point, whether it is land, its habitat shares and its soil water. Highwood has baked ground to answer that. The southern half of Juniper Island and Saltwind do not yet, so they need their own samplers before they can join.

Built in this slice:

- The ground drivers split from the habitat rules, with the planting bake unchanged.
- The ecology tables, the patch grid and the simulation, for the bank vole, tawny owl and pearl-bordered fritillary.
- The [living habitat sandbox](../workbench.md#run-a-living-habitat) on five pieces of Highwood ground, with ground-driver edits.
- Island overlays for ground cover, canopy, soil water and each species' suitable ground ([iteration tooling](../iteration-tooling.md)).

Later steps, in a likely order:

1. Carry patch state through a full host restart. The same rule should reach the wildlife each screen still makes up for itself today (bats, gulls and sandpipers): what one player sees, the other should see.
2. A far-field layer. Ground the crew is not near keeps only numbers per cell, and animals are made from those numbers as the crew approaches, so an owl seen leaving one glen can be the one that turns up in the next.
3. The other twelve kit animals, and plants as things animals use: violets and bugle for the fritillary, perches for the owl and whinchat, burrows and runways for the vole.
4. Replace the fixed scenes. Juniper Hollow's clearing and the `habitatSites` review list in the animal studies are the old pattern. Juniper Hollow becomes a patch like any other, and the list stays only as a place to open a study.
5. Seasons, once the island has them.
6. Brushes that edit the ground drivers of one area and save the result.

## Decisions for a person

- **Should a hunt end in a catch?** Decided on 2026-12-05: yes. The owl can catch a vole: the vole is gone, with no blood and no animation of the kill, and the owl sits for a while. That is honest about how a wood works, and it is what makes vole numbers respond to the owl. Juniper Hollow counts escapes and close encounters and never shows a catch. The sandbox keeps a setting that turns every strike into a near miss, to compare.
- **Do the tawny owl and the pearl-bordered fritillary belong on a small island?** Still open; see [open questions](../open-questions.md).

On both banks of Lantern Water a frog can wander within its refuge. Compare every position with the local water height. A dry centre can still let the next hop put the head below the surface. The two upper refuges sit far enough up the bank to keep even the outer edges dry.

At the ford, each frog uses a much smaller pocket. The animal kit stops at the wet lip and folds the legs. It can retreat again if a second walker approaches from the other side. The nearest threat is measured from the frog the family sees. Projecting the drawing back onto the bank after the simulation had left it once caused leaps in place and missed approaches.

## What the model gets wrong

- Three species stand in for a food web of hundreds. The owl eats only voles, where a real one also takes birds, amphibians, young rabbits, and insects and worms when food is scarce (*source: woodtrust-tawny-owl*).
- A vole that is caught simply disappears, and young voles appear full-grown. There is no nest, litter or growth.
- The stand-alone sandbox has a flat stage. In Juniper, the owl travels from a low bough. A chase uses distance across the ground, so a catch can resolve before the last wingbeat.
- Owls come and go with the voles, where real pairs probably never leave their territory (*source: rspb-tawny-owl*).
- Voles have no tunnels or burrows to bolt into (*source: woodtrust-bank-vole*); a cell's cover stands in for them.
- Animals that leave go to "the wider island", which does not exist yet as a model. Newcomers arrive whenever the patch has room and food, as if the land beyond were always full.
- Food is two numbers per cell, "seeds" and "nectar", not plants. The fritillary's real need, violets in sparse vegetation with leaf litter (*source: bc-pearl-bordered-fritillary*), is stood in for by how well bracken and edge suit it.
- Animals choose among whole cells and walk straight to them. They do not follow runways, avoid roads or path around trees.

### Walking through tall pasture

Grass streaming and the outer fade share a centre 7.5 metres along the camera's forward vector, projected onto the horizontal plane. With the usual trailing camera that puts the centre just ahead of the walker. Turning around someone keeps the plants at their feet in range. Looking straight down centres the patch under the lens. Close clipping still uses the eye itself.

The [ground layer](../../src/assets/ground-layer.ts) budgets 1.65 ms per frame for planting, yielding between pairs of rows. A single batch or mesh upload can take longer. A tile stays resident when its last grass roots pass beyond the fade, but its grass draw sleeps. On return it picks up the latest grazed heights. Within a visible tile, distant tufts skip wind and contact calculations. Leaf litter and blossoms keep their own geometry.

### Beyond the named coves

[Sea gardens](../../src/sea-garden.ts) use the island coastline seed and integer map coordinates. Each 18 m square tries 19 places. Sea depth, sand, slope, shelter and rocky ground influence where the strand collects shells and where waving fronds grow. The pond, main kelp lane and dry paths keep their own arrangements. Each client builds one batch per frame around the camera, retaining at most 25 cells. Cells are a drawing budget.

[Soundings](../../src/soundings.ts) continue the island below the shelf. Long bent ridges, short ledges and rubble vary over the same world coordinates on both computers. The higher of the original slope and the new bank wins. Banks top out at −2.29 m elevation, leaving land, shallows and the protected lane around the kelp cove alone. The renderer keeps up to 25 patches of 24 m around the camera. Each metre square uses the same triangle diagonal as the swimmer and fish depth queries.

Rock and a seeded measure of exposure favour different neighbours. Look for low tufts and scattered shells across sand, chips and small fans on shale, or taller stands with gaps on sheltered shoulders. Exposure is a fixed proxy for flow. There is no moving tide simulation. The large shapes you swim over are terrain. Small stones and flexible blades are permeable scenery.

[Travelling shoals](../../src/simulation/shoal-walk.ts) try the same pockets. Up to two nearby schools per player join the existing named and estuary groups. Both people receive the same individual swimmers from the host, including their responses to a boat or either swimmer. They can swim past a cell edge. A group that leaves both active neighbourhoods restarts from its seed on return. The journal keeps a single silver fish entry. The Workbench landscape uses the same generator, with a replay clock and without live swimmers.

Where the shallow search fails, the island gives each tile an 18% seeded chance to try one open-water position. It must be inside the skiff boundary, above an original basin at least 3.76 m deep and clear of established sites. This keeps raised banks from automatically filling up with new schools. Fish use the actual raised floor for feeding routes and clearance. This is a placement rule, not the probability of a sighting. The [wildlife map](../workbench.md#watch-wildlife-across-juniper) can inspect these locations independently of a live crew. Its 25 m circle measures proximity only. A first report marks the start of continuous observation, even if the group existed before the map opened.
