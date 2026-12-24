# A walk up Alder Creek

**Juniper Island field and stewardship plan** • Working edition · Last tended 2026-12-20
[Island plan](juniper-island.md) · [Measured inventory](juniper-inventory.md) · [Field guide](../field-guide/README.md) · [Family walk](../playtests/juniper-family.md)

Stand at the ford in the morning. Look for a break in the rushes downstream. Turn around. The light on the higher water gives away a second destination. The shortest route to a swimming spot is also a walk back through the valley's history.

Keep room for that walk. Give the village enough work and pleasure to fill a day, then leave long stretches where the only everyday travellers are animals. A visitor should be able to spend a whole evening at a single bend in the creek.

## Read the ground

[Open the plates at their full size](juniper-field-plates.svg). All four face north. One small division of the underlying sample grid spans four game metres. The ledger contains a searchable alternative to the colours.

![Four maps of Juniper showing steep southern and northern slopes, low wet valleys, broad western pinewood and a patchwork of understory and shelter](juniper-field-plates.svg)

**Measured** means sampled from the current game. **In play** means players can encounter it. **Interpretation** suggests a story or design consequence. **Proposal** reserves an idea without promising an interaction at that place. This fictional survey is for exploring and making a game. Its grades, distances, animal responses and water behaviour are tuning choices.

### Plate 1 • A compact inhabited coast

**Measured.** The village streets occupy the southeast. Headwaters curves around the western high ground. Its 22 drains appear in the [inventory](juniper-inventory.md#roads). Read the hatched area there with the [street plan](juniper-map.svg). A hard edge on these four plates marks the limit of our survey of generated ground. The land continues across it.

**Interpretation.** Look for a shoulder below the crest. That is where a loaded vehicle can round a bend and a second walker can see the next valley. Protect three long views, from the school toward Cairn, from the fire road to the west track and from the upper bridge downstream. Keep the footpath beyond Alder Ford quiet and the remaining unroaded Westfell catchments wild. The [Headwaters circuit](../backcountry.md#fire-road) gives the crew two approaches to the lookout while leaving the low trail to walkers. Retain the option of a small clearing on the northern plateau in the master plan. A route to it should earn its space by connecting people already living on the island.

**How the land got here.** The [terrain recipe](../../src/worlds/starter/layout/island-generation.ts) raises ridges, cuts branching channels and relaxes steep ground. The [ground material](../../src/beach-material.ts) uses rock exposure and local slope to break up steep faces. Road cuts and fills, the low swimming shelf and the level floor of the old mill come later. Read pale ledges as a hint of former surfaces. We do not date the rocks, infer a real soil series or claim an ice history from their shape.

**Measured from the latest terrain bake.** The footprint is still about 0.563 km². Roughly 31% of sampled land rises by more than 60 cm per metre. The [ledger](juniper-inventory.md) records 40 culverts and 32,925 plants in the wider Highwood bake. A local layer follows the broken edges at Lantern Water. Look for pockets of bilberry, heather, birch shoots and low windswept juniper between the cuts. Those small [groups](../../src/bank-sprays.ts) are chosen by a placement rule at the ledges. They carry no new collision or biological simulation. A walker descending from above meets the stone itself. Compare wet and clear days from the mouth of the inlet, then from the deck.

**A limit worth keeping in mind.** The game stores one ground height per horizontal point. A deep tunnel cannot share that surface with the ridge overhead. A shallow recess built against a bank could have a separate interior, collision surfaces and a camera boundary. A traversable cave beneath a road would also need a portal through the terrain, a second walkable floor and tests for water, visibility, vehicles and rejoining below ground. Leave that underground route on paper for now.

### Plate 2 • Three walks along the same road

**Measured.** Follow the road from the cottages to the west track. The ledger measures the full length to each route's end. The track turn comes before the fire road ends. A single road can cross several drainage divides. The stream map records the terrain before the mill, pond and road grades were applied.

| Walk | What to compare in the game | A useful limit for design |
| --- | --- | --- |
| The first 10 m of fire road | A depression near (5, 19) has no lower outlet within the road solver's search. | Do not put an outlet repair there. Compare what the ground does around it with the next cut. |
| West track, 78–88 m along | Three inlet points, around (−345, 287), (−348, 286) and (−354, 282), drain toward two almost coincident outlets near (−352, 267) in basin 5. | A possible shared ditch story. Three dots are not evidence of three separate jobs. |
| Alder Creek | In basin 1, reach 40 runs south under the timber bridge (−432, 283.5), through Lantern Water (−432, 264) and over the ford (−430, 234). Its last reach sample is (−428, 230). The basin outlet is the neighbouring grid point (−428, 228). | Keep the creek, pond, ford and brackish-looking fringe readable as one sequence. The shallow sea beyond the mouth is outside the numbered basin. |
| Last bend, 222–228 m along | The upper outlet at (−472, 230) lands at the next inlet. The second runs out near (−470, 228). The mill and these pockets are in basin 18. | A good two-person survey. A blockage here must not change the swimming hole in basin 1. |

**In play.** At the bridge, compare the moving stream with the broad slower-looking surface under the roost. Go down to the dock. A board sounds hollow. Footfalls give way to a plunge, then spaced strokes. Wade out on the shelf. At the lower crossing a storm can put water over the track. The [storm model](../../src/stream-flow.ts) compresses catchments and elapsed time. The pond uses a local water level. Its reflection follows the banks and sky.

**Interpretation.** The coloured wetness field is a relative planting input. It is neither today's rain nor a sensor reading. The ledger's roadside pockets come from a [depression and outlet search](../../src/road-culverts.ts). They record a drainage need in the grade model. They do not imply that a visible ditch and pipe have been modelled at every bend.

**Proposal.** One person at a muddy runoff scar beside the upper bridge and one at the dock could compare the colour, speed and lag of a plume after a cloudburst. A maintenance action at a reachable shore grate would affect the next pulse. Keep an untreated reference bend and an interval of settling. The water should stay beautiful and the outing worthwhile on a day when no one feels like doing a job. Leave water chemistry to a later model.

### Plate 3 • Habitat walks

| Ground in the game | Stand here, then look a little farther | Stewardship question |
| --- | --- | --- |
| Pinewood and birch openings | At Westfell, study the stems at eye height. A bird may brace against the trunk below the crown. A roe deer can be easiest to see by the light behind its ears. | Can a visitor still see across the gap after saplings arrive? |
| Edge and bracken | Look below the first branch. Follow a narrow opening at the height of a vole, then compare the way a deer threads across it. | Which two patches would a new road separate? |
| Heath and exposed ridge | Compare the low shrubs on a shoulder with the tree forms on the sheltered side. A clear skyline can matter to an observer taking a second bearing. | Keep an exposed view open even where a tree could fit. |
| Wet woodland and rushes | Compare the trees above the Alder ford with the reeds at the outlet. Wait for a frog to settle. Compare a bank in rain with the same bank at dusk. | Where is there a quiet pocket above the moving channel? |
| Shore and shallow sea | At Driftwood, watch for a turn in the silver school. Try the same sightline from the water after borrowing a mask. | Can the two people see different parts of the same event and tell one another what changed? |

The [habitat rules](../../src/worlds/starter/highwood-habitat.ts) blend eight weights. The plate shows only the strongest in a cell. It misses narrow strips and shows ties as hard boundaries. The underlying [field guide](../field-guide/highwood-habitats.md) explains the real landscape references and the choices made for play.

### Where the fresh water ends

**In play.** At the current seed there are four [travelling shoals](living-habitats.md#tidal-shelves) off the creek mouths. One starts near (−434, 211), south of the ford. Approach across the shelf. Look past the reflection and watch the fish on the edge turn first. With two people, try leaving one observer still while the other moves away. Compare this with the stable Driftwood location. These are unnamed silver fish. Their local depth and cover preferences are game rules.

### Plate 4 • The spaces under the trees

**Measured.** Count [planted individuals](../../src/worlds/starter/highwood-planting.ts) in each square, separately from the grass generated near a camera. The two richest patches can have very different cover. A square with bilberry beneath mature trees has different sightlines from one with the same number of saplings on an open slope. The tree and shrub templates vary in age and exposure. Deadwood dots include upright and fallen forms. The seven larger marks locate the two authored listening places and the additional seeded ones in this edition.

**In play.** At the blowdown above the ford, a loose bough can help repair a bench. Leave it and the woodland model credits cover after two days of regrowth. Take it and shelter catches up after five. Look for fungi and the sapling on later visits. A later cloudburst starts a new cycle. [The host](../../src/green-life.ts) records the gathering period. That small piece of information is enough to reconstruct what the crew sees after rest or loading the save.

**Westfell · an old route through the canopy.** The current bake leaves room for an occupied shelf between the end of West Track and the quiet glade. It omits two bilberry plants and one rowan there. The planted stands beyond this footprint retain their coordinates. The [walk](../../src/west-track.ts) thins and shortens the soft ground layer with a variable edge. Its fixed wear and occasional painted timber posts suggest earlier use. The canopy and wildlife retain their own placement rules. The crew can leave a different, [lasting trace](../mechanics/ferry-green.md#a-night-beyond-west-track) at the shelf. Keep this stretch free of vehicle grading when testing new roads. Inspect the trunk and overhang clearance at walking height in both directions.

**In play · six openings.** The [wildfire clearings](../../src/worlds/starter/layout/fire-sites.ts) are authored samples. Each has one small tree and four surrounding patches. Their history is independent of the larger forest planting count above. Read the centres below as (x, z) metres on the map. All 30 hotspot centres pass the [ground and activity checks](../../test/fire-ground.test.mjs).

| Walk | First clearing | Second clearing |
| --- | --- | --- |
| Uphill from home | Pinewoods glade (−30.5, 26.5) | Windstone meadow slope (−18, 34) |
| The high track | Lookout ridge grass (0.5, 44) | Juniper Hollow scrub (−65, 80) |
| The inhabited edge | Long Acre hedgerow (−52.2, 131.3) | Driftwood shore meadow (16.5, −30.5) |

After a fire, look through the opening where the crown was. A standing broken stem gives way to fallen wood, paired buds and leafy shoots. [Moving the fork](../mechanics/fire-watch.md#a-second-visit) changes which flowers get an early start. A small winged visitor finds the open flowers in dry daylight. Try the same sightline from the road after a later, smaller fire. The bare centre and older neighbours make it possible to read two events in the same patch. The timing, flowers and response are invented. The game models a few changing clumps here, leaving the tall forest outside those patches untouched.

**Proposal.** Retain some standing dead pine among trees of different ages. Let one stressed group lose needles over several visits. Let a woodpecker's actual use of a trunk provide the next clue. Keep a second group unchanged so the crew can compare. A separate story might start at disturbed ground where a fictional vigorous scrub crowds a path. Restoring a strip of connected cover should help movement well beyond the work site. Measure the passage of animals and the time it takes for cover to return. Avoid treating every unfamiliar plant as a problem.

## Field register

**Sourced · 15 December 2026.** The names connect each fictional study to its natural-history reference.

These are references for the art and behaviour. The first column identifies the intended subject where one is known. The middle column describes Juniper. The source keys lead to short supporting passages and original links in the [register](../sources.yaml). See the [plant](../field-guide/highwood-plants.md) and [animal](../field-guide/highwood-animals.md) accounts for the distinctions a botanist or wildlife artist would need. A visitor can use ordinary names throughout play.

| Common and scientific name | What to look for here | Source key |
| --- | --- | --- |
| Scots pine · *Pinus sylvestris* | The principal canopy template, also represented by saplings and dead stems. Watch for copper bark when the light reaches under the crown. | woodtrust-scots-pine |
| Silver birch · *Betula pendula* | The pale-trunked birch reference in openings, with a separate sapling model. | woodtrust-silver-birch |
| Rowan · *Sorbus aucuparia* | A small crown against a gap can give a good view of a perched bird. | woodtrust-rowan |
| Aspen · *Populus tremula* | Compare the lifted crowns with nearby conifers. | woodtrust-aspen |
| Alder · *Alnus glutinosa* | Look for a change of tree form along the wet valley floor. | rhs-alnus-glutinosa |
| Grey willow · *Salix cinerea* | The willow reference is used for both canopy and understory. The model does not resolve a subspecies. | woodtrust-grey-willow |
| Common juniper · *Juniperus communis* | A low, dense form among the thickets. | woodtrust-juniper |
| Heather · *Calluna vulgaris* | Low heath colour in exposed openings. | wt-heather |
| Bilberry · *Vaccinium myrtillus* | The most numerous understory placement in this survey. | trusts-bilberry |
| Bracken · *Pteridium aquilinum* | An understory layer that also gives its name to a habitat weight. | rhs-pteridium-aquilinum |
| Great reedmace or bulrush · *Typha latifolia* | A shape reference for brown cattail heads. The bank includes generic reeds too. | rhs-typha-latifolia, trusts-reedmace |
| Common frog · *Rana temporaria* | Bank pockets at the estuary and swimming hole. The answering calls come from opposite sides of the water. | woodtrust-common-frog |
| Roe deer · *Capreolus capreolus* | The animal follows woodland ground as it browses or withdraws. | woodtrust-roe-deer |
| Great spotted woodpecker · *Dendrocopos major* | Look on the trunk where the feet can brace. | woodland-trust-great-spotted |
| Jay · *Garrulus glandarius* | Look along a branch rather than through the centre of the crown. | woodland-trust-jay |
| Tawny owl · *Strix aluco* | A moving hunter in the woodland simulation. Follow the night voice from the pond. | woodtrust-tawny-owl |
| Bank vole · *Myodes glareolus* | Prey within the woodland food web. Look at cover at ground level. | woodtrust-bank-vole |
| Red fox · *Vulpes vulpes* | A separate hare and fox encounter at Juniper Hollow. | woodtrust-fox |
| European herring gull · *Larus argentatus* | A [comparison for the plumage](../field-guide/places/dock-gulls.md) of the dock gulls. Watch from the shore at Mara’s fishing pier by Harbor Depot. | naturescot-gulls |
| Common pipistrelle · *Pipistrellus pipistrellus* | A reference for the time and silhouette of the evening bat flight. | bct-common-pipistrelle |

**Keep the gaps honest.** No species identification is implied for the silver shoal, generic moss, kelp blades, reed stems, mushrooms or the warm-weather grass sounds. A bat shape on its own does not identify a real bat. The roster includes animals whose ranges would be surprising on one real island. The [fauna notes](../field-guide/highwood-animals.md#the-roster) describe that choice.

### Seabrook • buildings as habitat

**Playable.** [Two birds share the roofline](../returns-desk.md). A maintained branch or a gap beside a building affects what a walker can observe. Keep the line from pavement to book return and from there to the eaves clear when changing the gardens. A young gull competes for a rooftop. A busy doorstep can interrupt the jay’s inspection. This is a small authored group with free choices among landing sites. It does not estimate the number of birds a real village would support.

### The old fields

**Playable.** From the boat loft take the gap behind the cottages. Look across the track at Pinewoods and back towards the village. A low branch or a worn hollow can give away a field boundary long before the asphalt comes into view. Ask the other walker to stand still under a tree. Where does the colour change around their boots?

On the current road layout a [repeatable survey](../../src/assets/field-stands.ts) adds 544 flexible plants in the southern fields. The art set includes 105 pine and 44 birch saplings, 220 small junipers, 91 heathers, 72 bracken and 12 bilberry plants. Those are model counts for this layout. The vegetation plate above describes the baked planting separately. The survey looks at the same cover, local relief, exposed rock, sand, distance above water and space around existing plants and paths. A small number of nearby seeds can follow a successful site. Wind, either walker and the viewing distance affect what you see. The saplings stay at their chosen age. Actual changes over days include the [pasture](../two-bells-meadow.md) and [returning light](../mechanics/fire-watch.md#a-second-visit).

**Before adding a track.** Walk it in both directions. Check the old flower patches, a playing field, a doorway and a turn into the woods. Preview the graded road and restore the original layout. A discarded design must leave the same thickets and the same open view across the road. Compare the [three distances](../craft/rendering-and-detail.md#beyond-the-garden) before adding another species or a bigger texture.

### Lantern Water • spring bank

**Playable.** Behind the old meeting house a [pair of wooden channels](../spring-above-the-mill.md) can wet two exposed ledges on a steep shoulder. The two routes drop about 1.60 m and 1.89 m. Stand back across the slope to see how a live pine, a shallow green mat and a hollow in dead wood work together. Keep the two trees when revising access here. The crested tit (*Lophophanes cristatus*) has its own route between them. Heavy rain changes its activity. The game accelerates watering and recovery, keeps plants green after diversion and leaves the larger watershed unchanged. For the natural-history basis, see [Crested tit](../field-guide/highwood-animals.md#crested-tit).

### Island Farm • a low meadow

**Playable.** Three domestic sheep (*Ovis aries*) crop mixed grass in the clearing west of the farm plots. This authored 150 m² patch sits on dry, flat ground beside the forest lane in the farm clearing, away from the stream banks. The grazers stay within it. Watch the path the lamb takes towards the flock as it turns. Follow a short strip back to an old bite. A visit with both bells quiet makes a useful comparison. The [field note](../field-guide/places/two-bells-meadow.md) distinguishes real pasture recovery from [the island’s much faster growth](../two-bells-meadow.md). The boundary shrubs and one wind-shaped rowan are local scenery, outside the count of northern plantings.

**The larger field.** Clover, Bramble and the hens enter a separate pasture east of the lane. Watch how they lower their heads, linger in different patches and walk back to their own bays for care or shelter. If a person blocks a grazing spot or the route to it, look for a change of destination. The sheep change the grass they bite. The dairy herd follows feeding paths and leaves the sward unchanged. Keep those two observations separate when discussing [grazing, shelter and feeding](../field-guide/practices/mixed-farming.md).

## The work of a summer

Use neighbouring places as a pair. The walk in between is a chance to change the plan. Let the person who noticed a sound decide whether to stop. Return by another route where one exists. On a dead-end track, preserve time to turn round.

| Place and time | Something two people can do | What survives the visit |
| --- | --- | --- |
| Seabrook, any morning | One player asks Tove about the missing page. The other tries a shore observation. Return together, then go back in the water. | The journal, relationship, borrowed mask and [shared fins](../mechanics/swimming.md). |
| Island Farm, daylight | Ring one bell while your partner stands beside a tuft on the other side. Trade places and try again. | The chosen side, positions, mouthfuls and returning grass. |
| Fire road, an open sky | Compare a signal from two high decks. Use the third if a shoulder obscures one view. The same person can visit both. | The current incident keeps accepted bearings. |
| West track, after a storm | Decide what to do with the loose bough. A neighbour can contribute material earned elsewhere. | The bough and shelter follow the storm cycle. A repaired seat on the Green lasts. |
| Alder, falling light | Watch the trees beside the water. One person can stay on the boards while the other looks back from the bank. | An observed behaviour can enter the shared journal. A particular flight passes. |
| Old mill, an evening | Follow the sound of strings. Take turns at the throwing line or walk the hillside labyrinth side by side, a turn apart. | No score or clock follows anyone around the walk. |
| Cottage Row and the harbour | Stop for an envelope, deliver along the loop and choose where the proceeds go. | Work on the ferry leaves a permanent change. After it opens, the Green still has reasons to call in. |

**Future seasons.** Leave a place in the record for the first flowering shrub, the last evening flight and a high-water mark. Currently the hour, rain, storm age and moon change. A year of leaf fall, frost, nesting and migration is outside this edition. The clock gives an evening enough time to do very little.

## Keep the plan current

Run `node --experimental-strip-types scripts/survey-juniper.mjs` after regenerating the landscape, changing the woodland survey or moving roads. Review the four plates, the ledger and the family walk together. The plates use the production slope and habitat fields, planting bake, reach lines, road sampling and listening sites. The half-lit relief is a reading aid. Actual shadows change during the day.

Use [Landscape Workbench](../workbench.md) to compare a dry and rainy version of the same view. Use **Woodland listening places** to compare seeded positions or a chosen clearing. Toggle cover by the Alder blowdown. Then check on foot with two cameras. A new thicket can hide an animal from both visitors. An exposed perch can put its feet in the air. A convenient opening can make the rest of the woodland unnecessary. Keep at least one distant place worth walking to with no errand in mind.
