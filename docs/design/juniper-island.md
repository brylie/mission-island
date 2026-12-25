# Juniper Island • from your doorstep to Highwood

**Type: design explanation · Status: master plan · Last tended 2026-12-25**

What happens if I step into the shoal? Can you see where the fish went? A short walk from a familiar street should give one player a question and the other a way to answer it. A useful answer changes something back home. Keep discoveries shared, cottage choices personal and the ferry optional.

## Door and room reserves

Use the [surveyed shells](../../src/worlds/starter/layout/places.ts) as the baseline for siting and access. Keep the existing exterior interaction available even after a room opens. The [wardrobe](../player-guide.md) works on either cottage porch today for its own player, with a second route through Options. The yard and the music room at the mill are shared spaces today. Windows, Inky’s recess, tea service and market stalls give depth at the threshold.

| Frontage and present footprint in metres | Access to protect | Future room behind the threshold |
| --- | --- | --- |
| Amber and Blue, each 4.5 × 3.9 | Door centres at (−52, −6.6) and (−45, −6.6). Keep the centre strip clear between each chest and mirror. Reserve paired exits at centre X ±0.48 and Z −7.15. | Try a 7 × 6 linked room per home for scale, two independent occupants, mirror and lighting on the side wall, two bays for free furniture, one clear route through the middle to the yard. Reuse the garden’s move, turn, store and occupancy rules. |
| Market 6 × 5 and clinic 10 × 8.2 | Market faces north (+Z), centre X 39, edge Z 5.1. Preserve the counter and approach from the green. Keep the clinic side entrance off the service hatch. | Try an 8 × 6 showroom with space to browse and use a dress mirror. Reserve a separate quiet consulting room for the clinic. |
| Hall and post 12 × 9, school 10 × 8.4 | South-facing doors. Keep the atlas opening and the court free. | Reading tables and a sorting desk for the hall, with a separate arrival bay. The [school](../mechanics/school-bell.md) and the tea room are open now. |
| Bram 8 × 5, Mara 6 × 5, Ines 8.4 × 7.6, Wren 4.5 × 3.9 and all loop homes | Follow each lot’s actual heading and stoop. Keep the shared walk continuous. | Link a room by stable household ID. Reserve room for two visitors at a table. |
| Farm and outbuildings, mill, loft, old cabins and shelters, harbour, terminal, highland and future buildings | Keep the current floor for walk-in spaces. Use the existing landing or a side door outside cargo, vehicle, ladder and wildlife routes for additions. | Retain working sheds, loft and open shelters in the landscape. Extend enclosed rooms behind an explicit doorway where headroom, camera or slope prevents walking in. |

Future doorway contract for every lot, including small remote buildings: use local forward (−Z at heading zero) from the surveyed door, rotate with the building, offset outward by the 0.55 m approach and reserve a 2 × 1.5 m common landing, including two distinct standing points. Check the actual side door where present. Keep the first 2 × 2 m inside free and a continuous 1.2 m path past furniture. Validate grade, camera, collision and both exits before enabling any link. An occupied door needs a second clear standing point, never a forced move of the other player. Keep one shared outdoor clock, allow partners to enter separately and restore at a clear exterior landing if a room is unavailable. These are design reserves for rooms that need a link. In Seabrook the outside is as big as the inside, so [Tide Tea](../mechanics/tide-tea.md) has no transition at all, and the next public rooms should follow it.

Tandem soaring, additional transport stories, general mission authoring, shared editing and wider interface work follow the [roadmap](../roadmap.md).

### Interior capacity across the island

Give every permanent building a place for a usable interior in the master plan. Extend the survey beyond the village front doors to halls, shops, houses, farm and harbour buildings, and remote cabins and work shelters. An open shed already has a usable interior if its working space and approach are clear. A private house can reserve a living room with visits governed by the resident’s routine. Shop floors should have room to browse and pass, service buildings should have a reason to enter, and work sheds should have space to bring in gear. Open rooms in order of what players can do in them.

Extend the frontage and move ledger with a stable building ID, public or invited access, measured exterior dimensions, potential room area in square metres, the busiest two-player use, and the clearances needed on both sides of the door. Record the room and growth reserve before placing the next road, garden, or building around it. Flag locations that need a wider shell, a different door or a connected interior reached through the surveyed threshold. Use the same doorway, exit, clock and recovery rules for all three cases. Start the detailed survey with Kit’s workshop and a cottage, then walk the hall, market, clinic and a remote building to test whether the contract travels.

### What fits at Amber and Blue today

The [furnishing trial](../mechanics/ferry-green.md#your-own-patio) keeps the front doors and the walk between the cottages. Count these surfaces once in **each** cottage’s 198 m² lot. The shared walk and shared lawn belong outside both counts.

| Surface per cottage | Size in metres | Area in m² |
| --- | ---: | ---: |
| [Cottage shell](../../src/worlds/starter/layout/places.ts) | 4.5 × 3.9 | 17.55 |
| [Open garden-room floor](../../src/assets/geometry/green-life.ts) | 4.52 × 3 | 13.56 |
| [Open patio](../../src/assets/geometry/yard.ts), including the path | 4.8 × 2.4 | 11.52 |
| Total ground in these three surfaces | | **42.63** |

The shell and garden room together occupy **31.11 m²**. The patio adds no enclosed floor. The [area schedule](#property-area-schedule) sets no fixed share for building or growth on a player plot. The [property survey](../workbench.md#property-survey) counts the shell and garden room as structures, but not the patio, so its open ground includes the patio. The future room has ground beside the cottage. Test its door, camera and roof there before moving the chest and wardrobe.

The [patios](../../src/garden-sites.ts) leave 2.2 m between their edges and end 1.24 m before the lawn. With a chair, tub and lamp on both patios, the middle walk and the 1.2 m lane through each patio stay open. Both players can walk to the paired entrance points and back. When the [movement code](../../src/simulation/movement.ts) searches for a fresh recovery location, its wider 0.4 m probe rejects the left point. The wardrobe is 0.27 m away. Both points passed that check at Z −7.95, 0.8 m toward the street. Recheck both approaches before connecting an interior.

Kit’s [3.2 × 1.05 m counter and separate 4.7 × 3.2 m display shell](../../src/assets/geometry/green-life.ts) stay in use. The shoppe still needs its own ground survey against the 182 m² lot, 72 m² initial building, 54 m² usable inside and 30 m² growth targets. Keep the load square clear.

### Walk the shop before settling its size

A shop should feel like a place where people spend time. Start with a visit through the public door. A player can walk between displays, stop to examine something, try it or talk to the shopkeeper, reach the counter and leave. Give each shop a few distinct things to interact with and a place to pause. Arrange a choice of tables wherever people eat or linger. Leave room for a friend to join, for another customer to pass and for a staff member to work. A menu can help with a purchase while the physical shop remains worth exploring.

| Visit | What to try together |
| --- | --- |
| Tea room | Read the cake board, smell a tea sample, order at the counter and carry a tray to a choice of tables. Try the window table together, then sit separately at a quieter table and the window. Stand up with someone still seated and return the tray. Keep the upstairs home private. |
| Seabrook Market | Compare produce bins, inspect a garment in the mirror and pay while someone else brings a barrow to the hand-in. |
| Kit’s shoppe | Sit in a display chair, switch on a lamp and compare finishes while a second shopper carries a purchase out. |
| Farmers market and cooking court | Walk the stalls, choose ingredients and watch a dish being made. Choose seats at different tables without crossing the cook’s working space. |

**Fit test.** Mock up the furniture, occupied chairs, door swings, counter queue, keeper and delivery approach at game scale. Preserve the doorway and path clearances above. Walk the busiest route with two clients in both directions. Check reticle targets from either side, the camera near walls, the view while seated, standing up, and an independent route out. Repeat solo. A player should be able to point out a second place to sit and actually get there while the first is occupied.

The tea room is the first shop built for this visit. Its public ground floor is about 65 m² inside an 8.4 × 8.4 m shell, with four tables, a self-service counter and the home upstairs kept private. [Tide Tea](../mechanics/tide-tea.md) lists the dimensions and paths. Automated tests with two players cover pouring, sitting at one table and leaving. The busiest route still needs a walk with two people at the keyboard, and the cake board and tea samples are not things you can try yet. Use the same test for future shops.

### Homes with room to grow

Two decisions shape the homes. **Each player keeps their own house**, so each can choose how it looks inside and out. **Every resident gets a home of their own**, with rooms, furniture, a garden and planting that show who lives there. Downtown Seabrook stays mostly shops and public buildings.

Amber and Blue now each have an **18 × 11 m (198 m²)** lot, up from 104 m². They sit either side of the Juniper trail, stop short of the shared lawn, and measure about 140 and 135 m² of open ground in the [property survey](../workbench.md#property-survey). Both have a clear rectangle at least 9 m deep beside the present cottage. A walk-in room the size of [Tide Tea](../mechanics/tide-tea.md) would fit there with garden to spare. The southern 2 m of both lots still overlaps the plan for the freight yard. The open-ground figures leave that strip out. Settle the boundary before building there. The cottages, doors, chests and patios have not moved yet.

**Sandpiper Close** is the street for the residents. It leaves Harbor Road at x 2, runs south for about 30 m and ends in a turning loop near the south shore. The paved circle is about 15.4 m across. The rescue pickup turns in a radius of 8 m, so it has to back up once there: the body of a turning vehicle needs room outside the path of its wheels. The street is straight because the ground is level. Roads here [bend only for contours and switchbacks](decisions.md). The ground is flat and dry, and no lot touches another plan or the volleyball court on the beach.

| Lot | Centre and size in metres | What suits it |
| --- | --- | --- |
| Wren, playable now | −8.5,−12.9 · 13 × 12 | The gate opens south onto the Bench path, a short walk from the mending bench. |
| Shore lot | −10.35,−26 · 11 × 11 | Smallest lot, closest to the ferry and the water. |
| Corner lot | 13,−1.5 · 13 × 12 | First house from Harbor Road. The person who lives here sees everyone come and go. |
| Middle lot | 13,−13 · 13 × 10 | Sheltered on all sides. Shore stones split the ground, so the largest clear rectangle is 8.5 × 4.5 m. Move some before placing a 60 m² house. |
| Circle lot | 19.5,−26.5 · 13 × 12 | Faces the loop, with volleyball and the sea beyond the garden. Keep the back clear of the beach walk. |

The gardener, weaver, baker and keeper houses on the Ferry Green loop have no named resident yet. With the four open lots here, that makes room for eight more people without another street. That is room, not a target. Plan for about 5 to 10 residents besides the players, a group small enough to get to know. Six live here now: Tove, Kit, Mara, Wren, Ines and Bram. Choose who they are first, then draw the house. The homes should differ in what is in the garden, by the door and in the window, not only in paint.

The ground south of the loop stays open to everyone, so the shore is not walled off by private gardens.

### Reserve a shared home plot

**On hold · 2026-12-25.** Work now goes to a separate home for each player. This reserve stays on record in case a crew asks for a joint project later.

Scout a single **40 × 36 m (1,440 m²)** plot near Seabrook. The total is a planning target. Players decide how much land goes to rooms, a workshop, open space, a garden or a patio, including none for any optional use. Keep the whole usable plot available to redesign over time. Do not partition it into prescribed uses or require a particular improvement to progress. Preserve safe access, public routes, neighbours and sensitive habitat. Keep Amber and Blue usable until the crew chooses to move.

Compare at least two sites within a familiar walk or short drive, including a candidate along the settled approach and one on the village edge. Use the [property overlay](../workbench.md#property-survey) to compare gross area, terrain, estimated total open ground and the largest axis-aligned open rectangle. Several pockets of open ground can add up to a generous total while leaving little room for a building. Check slope, drainage, light at dusk, walking to Kit’s and delivery access. Keep wildlife corridors, public walks, work yards, flight approaches and existing destinations clear.

Try opposing layouts on each site. Give one crew a spacious multi-room home with no garden or patio. Give another a modest cottage with lots of room outdoors. Reconfigure one into the other, then add a room where outdoor furniture used to stand. Check that either player can carry a furnishing from the road while the other moves around. Record the footprints, approaches and reproducible views. These trials test flexibility. Neither layout sets a minimum, maximum or unlock condition.

For the home builder, begin with a top-down floor plan that previews the same footprint the crew can walk at full scale. A simple first trial is adding a room off the existing living space, placing its doorway and window, committing it, then walking a furnishing from the yard into the room. Keep construction and home ownership with the home feature and use the interior contract above for access. [Home customization implementation brief](home-customization-agent-brief.md)

## Two promises to a crew

Follow [The Island of Curiosities](../roadmap.md#the-island-of-curiosities) for the agreed development order and the next family outing.

**Depth of Play** is the existing adventure. What happened today that we’ll be telling each other about tomorrow? Who noticed something that changed the other person’s plan? A child can lead on a hunch. A parent can do the fiddly bit or the reverse. Either can leave, come back and find the other’s contribution still there. Give the pair reasons to stay within earshot and a way to make progress alone.

**Living Island** means one continuously inhabited place from the cottage steps to the seabed and the backcountry. Wander out without a job, see who else uses a place and notice what has changed since last summer evening. Let the ground, light, water, sound and the way each creature moves tell a consistent story.

**Current focus • Living Island.** Test the stretches between landmarks. Run `node --test test/canopy-flight.test.mjs test/sea-garden.test.mjs` with the project Node version. Seed 410 draws 96 uniform positions inside the coast bounds, rejecting water only. Check the actual 8 m ground tile and nearby tree birds after seven simulated seconds, then walk in clear weather and rain. At sea, sample 48 bearings beyond the coast. Next, inspect ordinary views for occlusion, distinct layers of plants, travel through gaps and changes over time. Counts alone cannot establish that a crew sees a living landscape. Large mammal encounters still have limited ranges.

| Stage | Depth of Play | Living Island |
| --- | --- | --- |
| Playable on this branch | Follow [Penny Post](../mechanics/ferry-green.md#penny-post) from the cottages to Alder Ford and bring a first crossing home to two old friends. Take the pickup to [look for Nell](../mechanics/learner-driving.md#two-left-boots) and play together at the market the next day. Lead a shore outing for Tove, borrow [a mask and fins](../mechanics/swimming.md), raise the Weather Boat together, earn a kitten’s trust, change a garden room, deliver post, earn signatures from neighbours, fit local parts or haul freight, restore the ferry and make a [song across the bay](../mechanics/ferry-terminal.md#three-bells-home). | Watch [Kit’s inky hand](crew-character-art.md#one-cast-many-walks) while asking about the print. Play opposite hands at Goldfinch. Look for a feeding shoal off Alder, listen to the woodland at Westfell, find the bats at dusk or compare the same swim from the dock under different moons. Part the [grass outside the mill](../craft/procedural-flora.md#between-the-boots-and-the-canopy), watch a fox through the ferns and look for the ends of the old willow around a sheltering hare. |
| In progress | Introductions across jobs and lasting reasons to take a vehicle out after the ferry. | Richer forest layers and recovery across catchments, connected anatomy and weight in motion for wildlife, more personal homes and a varied horizon. |
| Later | More routes through careers, family-authored adventures and optional travel beyond Juniper. | Longer seasonal changes and additional species where a habitat supports them. |

**Family checks.** Start without a guide. Find something to try together near home. Trade who leads part way through, spend an evening away and return the next day. Name one person or place you want to revisit. Try another outing with no mission at all. The [family route](../playtests/juniper-family.md) includes more specific checks. Neither collecting every species nor winning a game on the Green is a condition for going further. Juniper must stand on its own.

**Riding together.** On the first morning, take the yellow flatbed past the school or head for the hills. Watch for your partner’s hand at the open window. The [road vehicles](../mechanics/learner-driving.md#from-the-passenger-seat) share the same sitting and reaching system. The painted sunrise on the rear board belongs to the depot and echoes Amber’s front door. Listen for the change under the wheels from asphalt to the western track.

**The fish that flew.** Once Tove lends the fins, follow [Tove’s memory](../mechanics/swimming.md#two-ends-of-a-story) past the middle umbrella. One person can read the water from above while the other looks back from below. Try coming back by boat to see what the school left the crew. Can the child predict which way the sail will help?

**A corner of your own.** Set up a [shared garden](../mechanics/ferry-green.md#a-place-for-two) before leaving on the first morning. Choose opposite flowers to make a third. Can you arrange a seat where a neighbour might pause to admire it? Let the child redesign the space while their partner is away and watch what changes by evening.

**Finding home.** Try [the walk by the windows](../walking-home.md). Pick out the sunrise and the stars on the two doors, then find the same places in the rain. Who can lead you back by the little signs of life on this street?

**A neighbour at the counter.** [At the returns desk](../returns-desk.md), the crew can notice a visit together, or a resident can see something while they're both away. A blue ribbon stays loose. Leave the counter free for a moment when passing through Seabrook.

**The return walk.** Try [Spring above the mill](../spring-above-the-mill.md). Let your partner at the lower wheel tell you where the trickle stops. Try a different route on the way home, then come back to watch the old snag. Both beds can grow and a visit can leave a trace beyond this day.

**A listening walk.** Follow [Bark and bough](../bark-and-bough.md) in seven working woodland habitats. A partner can tell you where the tapping comes from while you watch the jay. A short approach on foot can change what both birds do. Bring the binoculars or simply listen.

**A short shared stop.** On the way from home to plant your first carrot, try [Two bells meadow](../two-bells-meadow.md) on the gravel lane off Highwood fire road. One person can read the trail through the grass while the other calls the flock. Which way does the lamb turn when the ewe moves?

**Playable · the forked branch.** Return to a clearing after the fire crew has gone home. Stand on opposite sides of the fallen fork. What do you each see? Move it, sleep at the loft and lead each other back to the same spot in sunshine. Look low. A later fire elsewhere leaves your [earlier clearing](../mechanics/fire-watch.md#a-second-visit) growing. The separate storm blowdown and the mill spring still tell their own stories.

**A walk without a job.** Stand on opposite sides of the Juniper Hollow clearing and watch one patch of clover. Can you tell each other where to look without moving closer? Follow the far road on another day and watch the deer on a Westfell slope. The [continuous coats, footprints and feeding poses](../craft/animal-kit.md#forest-contact) belong in ordinary play. More layered ground cover, varied woodland silhouettes and recovery after disturbance are still in progress.

**Production checks.** Compare near, moving, binocular and landscape views. Check grazing, turns, flight and planted feet over a sequence, including slopes. Carry the same test to a pair of distinguishable walkers carrying things, turning to one another and moving between land and water. Keep the models, habitats, recipes and clocks shared with Workbench. A saved study should survive a camera move and a reload.

Read the [field and stewardship plan](juniper-stewardship.md) beside the map. Its four plates show relief, water crossings, habitat and cover between the trunks. The [measured inventory](juniper-inventory.md) gives distances along the tracks, catchments and planting counts.

![Three scales of Juniper, the southern routes and Seabrook frontage](juniper-map.svg)

North is up. Ochre traces the [road designer](../workbench.md#design-roads) alignments through Highwood, slate the paved spine, cream the foot routes, roof colours the actual shells and red dots the fire stations. Labels include **planned uses** of existing lots. Run `node --experimental-strip-types scripts/juniper-map.mjs` after layout changes and review the leaders. The map uses the game coastline, route widths, buildings and sampled designer bends. Minimum ink widths of 2 px for roads and 1.7 px for paths keep the overview legible. Streams and local relief are omitted. Use the designer for grades, culverts and water, and the [site survey](../living-world-qa.md) for close views. It edits tracks and fire roads. The paved village and walks remain authored in [routes](../../src/worlds/starter/layout/routes.ts).

## Our north star

A family should remember **what we tried together**. Picture a child spotting a moving shadow, asking an adult to stop the truck, then showing them the owl. Or a parent easing one rope and discovering that their child's end of the little ferry has risen. Each can change the same situation in front of the other. The ordinary day matters as much as the adventure. Give them somewhere to wake up together, a reason to compare discoveries and somewhere to put them.

Use these tests when adding an outing.

- Could either person notice the answer first, show their partner and try a different idea?
- Can they see or hear what the other is doing, close enough to talk about it? A bank balance alone cannot carry that story.
- Can they swap jobs or pick up the slack when one player has to leave? Keep the crew's progress on the island.
- Is the next visit different because they came? Look for a new sound, a working repair, a familiar neighbour or a sign of what has been there since.

**At home.** Follow the trail between the personal cottage rooms. A little open boat loft sits behind Amber's garden, with two sleeping berths under one roof. The Weather Boat is a moving lantern that a family balances by walking with the two lines. One end rises as the other dips. Line up both ends with the two lights, hold still for a moment and listen for the tune. Each catch changes the challenge. A cleat lets a solo player move between lines without losing height. Keep the rig out of the trail, let the crew choose the two flags and bring discoveries back to the same shelter. The first week should not require special equipment or coins to play here.

## Keep one continuous landscape

[The old fields](juniper-stewardship.md#the-old-fields) carry the woodland edge up to Seabrook. Leave a view of sea between the hills, a clear way behind the cottages and space for two walkers to get alongside each recovering glade. Check from the truck as well as on foot. The [rendering notes](../craft/rendering-and-detail.md#beyond-the-garden) describe how the southern coast shares ground cover and woodland detail with the uplands.

[Coordinates and time](../conventions.md) · [Terrain](island-generation.md) · [Habitat plan](starter-island-biomes.md) · [Roads and streams](../backcountry.md)

**Playable · the longer expedition.** Leave the pickup at the end of West Track. Take turns finding the way northwest, first over a shoulder and then into a wooded dip. Spend a night [beyond the track](../mechanics/ferry-green.md#a-night-beyond-west-track). Return by the same ground in a different light. The old stone, the deer opening and the ferry song retain their own stories.

Westfell now has a quiet glade beyond the track. Cairn has two [lower crests and a pair of saddles](island-generation.md#keeping-the-settled-south) behind Ferry Green. Preserve the opening across the school lawn. The sea cuts into the east face just beyond it. Actual creek mouths, slope and planted branch locations guide encounters. Leave the far headlands roadless. Use the Workbench survey to compare likely woods and deliberate encounters before adding a service route.

The sampled coastline at f529dcf spans x −1208 to 109 and z −55 to 810. The original 134 × 92 island parameters only seed part of that outline. Treat that footprint as provisional. Measure isolation on the west track before extending the bake. The contrast between a short trip across town and the long bends of the fire road makes a trip into Highwood a decision.

- **From above**, find the fork by the two cottage roofs. Follow the open meadow to the red roofs east or enter the pines at the fire road turn (12.5, 11.3). Keep the worn path beyond the end of West track a quiet walk into the Westfell woods. Preserve the Alder ford (−430, 234), stream catchments, Cairn spur, Pine Draw and ridge junctions. Keep Juniper Hollow distinct from the island name.
- **From the cab**, preserve the sightline up the ferry stem (−30, −31), past the freight yard to the bend. The 6 m road meets Depot Lane at z −11 and straightens to High Street at z 12. Leave the last stretch to x 51 clear for deliveries. Keep the apron at x 44 for the tractor. At x 64 turn north. Take either junction (z 34 or 58) to circle Ferry Green via the western return at x 32. The library cut at x 39, the tea room walk at x 57 and the arms of the common connect the two sides. The west side of this loop is reserved for recreation. The east walk serves two doors at x 74. The north row has three homes on a shared footpath. Survey the stables against the separate farmstead, freight and home plot reserves.
- **On foot**, use the two 1.55 m pavements and cross near Ines at x 42 or the beach turn at x 35. The hall door and Driftwood are about 54 m apart, seven seconds of unobstructed walking at 8 m/s. Follow the 2.6 m walk past the market courtyard, through thinning meadow flowers and dune grass to the umbrellas. Keep sand open between the last grass and feeding birds. Shellglass rock pools are east. Put the submerged garden off the sand around (35, −43), about 1.3 m deep at its centre. Check it from the shallows before changing a shore station.
- **Looking back**, the roofs should lead to the hall, with the market awning below them. Use a sea green fascia, cream lettering and a repeated brass circle at the hall and in its keepsake. In the south, vary shelter planting by wind and soil, keeping the ridge launch (39, 128), landing meadow (61, 102), Mirror Pool and Fernfall edges free of new buildings. Review in rain and late light before repainting the wider terrain.

## Frontage and movement

Pittenweem in Fife has a market above a working harbour, connected by Water Wynd, and houses built towards the street side of their plots ([Fife Council, §3.2](https://www.fife.gov.uk/__data/assets/pdf_file/0025/297223/Pittenweem-final.pdf#page=13), sourced, register `fife-pittenweem`). Borrow the two social centres and the contrast of close fronts and an open quay. Seabrook compresses travel and leaves wider vehicle access for two players. Dimensions below are game choices, not measurements of Scottish houses.

| Plot centre and shell | Use and route | What to keep clear |
| --- | --- | --- |
| 20.25,36 · 8.86 × 10.4 | Community basketball. Take the short cut north from High Street, or walk west from the crossing to the spectator bench. | Low end and east rails keep most loose balls away from the street. Open baseline for arrivals. |
| 52.62,52.35 · 7.2 × 2 | Bocce between the workshop and north leg of the loop. | Keep seats, planting and delivery points outside both ends of the lane. |
| 21.5,51.8 · 10 × 8.4 | Schoolhouse, a [classroom you can walk into](../mechanics/school-bell.md), facing its own court. The old corner by High Street was boxed in by the pavement and the short cut. | Court baseline to the south, and the gate path from the west crossing |
| 35,23.9 · 12 × 9 | Village hall, library and post. The door, atlas, hatch and fire stand kept their places. The building grew sideways and back. Tove walks from the tea room to x 35, then north to the hatch. | Door at x 35, station at 32.5,18, bench at 41,17.65, lamp at 34,17.45 |
| −8.5,−12.4 · 4.5 × 3.9 | Wren’s cottage, first on [Sandpiper Close](#homes-with-room-to-grow). | Gate to the south, back door to the north, and the Bench path to the ferry yard |
| 26.4,1.3 · 8.4 × 7.6 | Ines’s coral house, facing north beside the market where she works. | Her porch, the beach walk to the east and the market’s west side |
| 51.5,23.6 · 8.4 × 8.4 | Tide Tea, the first [shop you can walk into](../mechanics/tide-tea.md), with Tove’s home upstairs. | Open door at x 51.5, east walk at x 57 and the garden walk at x 43.6 |
| 39,2.6 · 6 × 5 | Covered market, produce, clothing, general goods and directions to the green. | Counter faces north, preserve runoff and barrow access |
| 52,1 · 10 × 8.2 | Clinic, cupboard and a quiet evening drop for supplies. Moved 4 m east to leave the market room to grow. | Approach from south pavement, ramp on the west wall, Sailmakers’ walk |
| 36.83,−1.19 to 40.41,−1.19 | Green produce stall and red market kitchen behind the covered market. | Keep the west turn open for deliveries and the long table at 36.38,−5.47 accessible from either end. |
| 28,−12 | Former farm frontage, held open for larger premises and a wider village centre. | Keep the beach walk, Seabrook market approaches and final glide to Shellglass clear. |
| −44,120.2 | Six beds in the clearing beyond Juniper Hollow. Pump at −39.25,119.1 and open dairy east of the lane. | Tractor at −25.9,108 and fire stand at −31.4,104.49 |
| 34.5,69.3 · 47,69.8 · 59.5,69.3 | Gardener, weaver and Kit’s loft on Cottage Row, each 8 × 7.6 with 4.5 m between them. | North walk, porch steps and the crossing at x 48 |
| 75.6,38 · 75.6,52 | Baker and keeper overlooking the east walk, each 8.2 × 8.2. Fronts stay on the same line. | Face west with separate stone paths |
| 43.8,50.3 | Bell, damaged bench, oral history. Repeat its brass ferry emblem on stone and at home. | Approach from the south or west. Leave space behind the bench |
| 53.8,49.35 | Kit’s workshop and furniture samples. | Keep the load square at 57,49.35 and the walk from the north clear |
| −54.28,10.05 | Shared boat loft. A low stone wall behind the mobile and side berths under a gable. | Approach from the garden side. Preserve the walking route at x −49. |
| −52,−2.7 · −45,−2.7 | Back walls of the open garden rooms. | Keep both side approaches and the path between homes open |
| −52,1.68 · −45,1.68 | [Personal patios](../mechanics/ferry-green.md#your-own-patio), playable trial · 2026-12-20. | Each 4.8 × 2.4 m. Keep the middle 1.2 m, street fittings, side walk and separate shared lawn clear. |

Every village door has a clear landing two people wide, and a [test](../../test/walk-in-rooms.test.mjs) checks it along with the gaps between buildings. North fronts sit 4.4–4.5 m from the asphalt edge, south fronts 3.9 m. Use recessed doors and overhanging signs. Frame doors with tended plants, leaving the full walks usable. [Services and hours to trial](seabrook-village-services.md) · [Planned week](starter-island-play-plan.md). The table reserves space. Only the [player guide](../player-guide.md) describes live interactions.

On the water side, keep two quite different approaches to the beach. The paved one starts near the clock. [Sailmakers’ walk](../walking-home.md#sailmakers-walk) starts beside the organ and leads to Shellglass. Its single-file entrance opens onto a meadow wide enough for a crew to spread out. The [town plan](juniper-map.svg) and Workbench share the walk’s bends.

### Property area schedule

**Floor first.** The first schedule was drawn before anyone could go inside, and its smallest buildings gave a player less floor than a garden shed. Seabrook’s village buildings now cover between two and five times their first footprint. The size comes from the camera as much as from the furniture. The follow camera sits about 5 m behind a walker outdoors and closes in near a wall, so a room under about 8 m deep keeps bumping into its own player. Allow at least **8 × 8 m** for a new public room, **1.2 m** for each path past furniture, and about **4 m** between a counter and the wall that faces it. The market keeps its first shell until the farm move settles its service side. The harbour cottages keep theirs because story props stand against their walls.

These are **planning targets in square metres**. The ground dimensions are reference rectangles for comparing space, and the final boundaries may follow a lane or slope. The frontage table records addresses. The area schedule records what each property needs to fit. Gross area includes the buildings, amenities, access and expansion ground. For **player plots** keep one flexible total. For **authored places** the building, interior and growth figures are working layout studies. Revisit them when a playtest changes what a place needs. Building measures initial ground coverage. Usable inside can include upper floors or linked rooms where documented. Growth tests whether a future change fits on contiguous ground within the gross area. A crew can use that space differently as plans evolve. The [Workbench property survey](../workbench.md#property-survey) compares the plan with mapped footprints. Its open ground estimate is separate from indoor floor area. Existing measured shell dimensions remain in the layout. [Authored buildings and doors](../../src/worlds/starter/layout/places.ts) · [Living world survey](../living-world-qa.md)

Walk the proposed plot boundary and mark protected public paths, habitat, slopes, shore and service turns separately. Check that the part left for building and the growth area are both usable. Record the measured polygon, building ID, indoor access, and any unverified dimensions before adopting a site. Count shared space once. A site that cannot fit its programme can use an upper floor, a linked room, or a wider standalone site after review. Keep town streets and working approaches clear.

#### Homes and village services

| Property | Gross plot m² | Building m² | Usable inside m² | Growth m² | Space to fit |
| --- | ---: | ---: | ---: | ---: | --- |
| Amber cottage | 198 (18 × 11) | Flexible | Flexible | Flexible | Preserve the entry, chest, mirror and rear access. Keep the shared walk clear. |
| Blue cottage | 198 (18 × 11) | Flexible | Flexible | Flexible | Preserve the cottage entrance and walk to the shared yard. |
| Wren’s cottage | 156 (13 × 12) | 32 | 24 | 24 | Garden, gate swing, side and rear routes, room for a neighbour who visits. |
| Sandpiper Close, shore lot | 121 (11 × 11) | 40 | 34 | 20 | A small home facing the ferry and the water. |
| Sandpiper Close, corner lot | 156 (13 × 12) | 60 | 54 | 24 | Front garden on the corner with Harbor Road. |
| Sandpiper Close, middle lot | 130 (13 × 10) | 60 | 54 | 24 | Sheltered garden, clear of the frontage behind it. |
| Sandpiper Close, circle lot | 156 (13 × 12) | 60 | 54 | 24 | Faces the turning loop, with the beach walk kept clear behind. |
| Bram’s home and depot office | 160 (10 × 16) | 50 | 60 over two floors | 20 | Office and home have separate uses. Preserve the rear door and freight approach. |
| Mara’s cottage | 120 (10 × 12) | 35 | 27 | 18 | Porch parcel drop, net or gear stand, clear fishing-dock walk. |
| Ines’s cottage | 154 (11 × 14) | 64 | 58 | 20 | A usable porch, sheltered garden and direct walk to the market. |
| Gardener’s home | 198 (11 × 18) | 61 | 55 | 24 | Seed bench, greenhouse or productive garden and clear approach to the north walk. |
| Weaver’s home | 198 (11 × 18) | 61 | 55 | 24 | Loom room with daylight and space for two visitors, with room for a rear bay. |
| Kit’s Cottage Row loft | 198 (11 × 18) | 61 | 55 | 24 | Private home and a place to sort supplies. The public workshop has its own lot on the Green. |
| Baker’s home | 196 (14 × 14) | 67 | 61 | 24 | Shared walk and a separate dry delivery threshold. |
| Keeper’s home | 196 (14 × 14) | 67 | 61 | 24 | West-facing path, sheltered garden and an independent extension area. |
| Village hall, library and post | 255 (15 × 17) | 108 | 100 | 24 | Protect the atlas, after-hours hatch and pavement. Put tables and sorting space behind the public door. |
| Schoolhouse and school garden | 324 (18 × 18) | 84 | 78 | 40 | Class learning space and school garden. The community court has its own reserve. |
| Tea room and upstairs home | 198 (11 × 18) | 71 | 65 downstairs | 14 | Four tables, a counter and displays, with the home upstairs. See the [shop walkthrough](#walk-the-shop-before-settling-its-size). |
| Clinic | 240 (15 × 16) | 82 | 76 | 24 | Step-free public entry, waiting, private consulting and supplies drop. |
| Seabrook Market | 126 (9 × 14) | 60 | 46 | 24 | Produce and general goods, a browseable clothing area, stock access and the barrow hand-in. |
| Farmers market and cooking court | 180 (12 × 15) | 48 | 34 covered | 32 | Produce stalls, a kitchen bench and shared table. Keep the market walk and cart turn clear. |
| Kit’s workshop and household shoppe | 182 (13 × 14) | 72 | 54 | 30 | Two-person showroom, catalogue, workbench, stock access and the marked load square. |
| Former farm frontage | 256 (16 × 16) | 100 | 75 | 90 | Town expansion reserve, 8 m narrower since Sandpiper Close took the west end. Verify the walk to Driftwood and market circulation before allocating parcels from it. |
| Shared crew home | 1,440 (40 × 36) | Flexible | Flexible | Flexible | Compare freely chosen layouts on one continuous plot. Leave both players a way in and out. |

#### Working, shared and outlying properties

| Property | Gross plot m² | Building m² | Usable inside m² | Growth m² | Space to fit |
| --- | ---: | ---: | ---: | ---: | --- |
| Shared lawn and Weather Boat loft | 320 (16 × 20) | 32 | 26 covered | 48 | Loft berths, shared furnishings, rig clearance and the through-walk from the cottages. |
| Ferry Green common | 420 (21 × 20) | 16 | 12 covered | 60 | Bell, benches and covered seating. The bocce lane has clear space at both ends within this area. |
| Community court by the school | 180 (12 × 15) | 12 | 8 covered | 36 | Court runout, two benches and possible sheltered storage. Keep it outside the school lot. |
| Harbor Depot freight yard | 520 (26 × 20) | 55 | 42 | 90 | Staging and turning for loaded trucks. Bram’s home and office are counted separately. |
| Small fishing dock and shore service | 144 (12 × 12) on shore | 30 | 22 | 24 | Net storage and a skiff landing. The water and deck approach stay clear of storage. |
| Ferry terminal and road-end yard | 616 (28 × 22) on shore | 72 | 54 | 100 | Passenger cover, freight staging, a clear straight ramp and a turning area off the spine. |
| Wren’s mending shed | 96 (12 × 8) | 28 | 20 covered | 20 | Bench, toolbox return, dry materials, and a waiting spot clear of freight. |
| Island Farm | 2,400 (60 × 40) | 240 | 170 | 420 | Crops, dairy and stock shelter, grazing, compost, wash and loading. See the [farmstead reserve](#the-forest-road-to-island-farm). |
| Possible stables | 560 (28 × 20) | 96 | 72 | 140 | Survey a separate envelope for shelter and a small turnout. Keep clear of the farm’s grazing and traffic. |
| Old mill and music room | 240 (15 × 16) | 76 | 56 | 38 | Working mill, places to sit or play music and room to pass. Keep the watercourse outside any building addition. |
| West Track night shelter | 180 (12 × 15) | 35 | 26 covered | 24 | Rest space and lantern activity with a clear approach and natural margin. |
| Westfell rock shelter | 120 (10 × 12) protected | 0 new | 20 covered target | 0 | Measure the usable natural floor. Keep the path and both beds outside new scatter. |
| Cairn watch | 224 (14 × 16) | 36 | 18 | 30 | Stair landings, two observers and a gear stop. Keep the surveyed view open. |
| West Spur watch | 192 (12 × 16) | 30 | 15 | 24 | An access landing beside the fire-road route and enough space to pass carrying gear. |
| Windstone watch | 144 (12 × 12) | 28 | 14 | 16 | Arrive clear of the ridge school, scope, lichen and flight approach. |
| Westfell watch | 192 (12 × 16) | 32 | 16 | 24 | Stair footprint and service stop with shelter and a clear sightline. |
| Windstone flight school | 180 (12 × 15) on ground | 32 | 24 | 24 | Rack, briefing shelter and space for two to prepare. The launch, approach and landing envelope are protected separately. |

Keep standalone fire stands, wayposts, benches and other fixtures within the clearance of the place they serve. When adding a standalone property, record its total area, intended use and how to test future changes.

### The forest road to Island Farm

Expanding the old farm would have put a dairy beside a swimming beach and used ground needed for the main strip. A second site near Ferry Green would still have put livestock close to homes. The clearing beyond Juniper Hollow gives the crew a real trip from market to farm, room to watch the animals range and a field separated from swimmers and shop fronts. Keep the broad town parcel open for the next round of planning. The move changes where the animals live. There is no smell simulation.

![The former farm plot in the foreground, High Street on the left and the paved beach walk beside the market on the right](../images/seabrook-frontage.png)

From this angle, a larger shop could open onto High Street while a person on the beach walk could still see the sea. Check any proposed footprint from the street, the path and the last part of the Shellglass glide. The [Workbench](../workbench.md) view is `seabrook-frontage`.

The [first frontage check](../playtests/findings.md#the-ground-left-for-seabrook) fitted a 10 × 10 m building and 90 m² of growth west of Beach Trail. That ground is now the corner lot on [Sandpiper Close](#homes-with-room-to-grow), so the result no longer applies. The remaining 16 × 16 m frontage measures about 167 m² open, with a clear 9 × 14.5 m rectangle. Repeat the building, growth, walking and glide checks there before deciding what belongs on it. Leave the way to the beach open.

**Working site.** The current farm occupies roughly **53 × 30 m (1,590 m²)** from **x −66 to −13, z 104 to 134**. The beds sit at **(−44, 120.2)**. The stock field east of the dairy is about **347 m²** (18 × 19 m). The sheep meadow to the west is about **150 m²** (15 × 10 m). The **4.1 m** gravel lane branches from Highwood fire road around **(−86, 66)**. Keep the freight drop near **(−43, 108)** and tractor bay near **(−26, 108)** accessible. The working area includes the six beds and the space between stations.

**Checking the edges at `19f5e5a` with the farm changes.** The 53 × 30 m figure rounds the [working layout](../../src/worlds/starter/layout/sites.ts). The tree at the sheep meadow reaches x −65.77 at its trunk. The east fence reaches x −12.6, about 40 cm east of the rounded rectangle. South of the lane the extinguisher post starts at z 104.02. The northernmost fire point in Long Acre hedge is at z 133.5. Windbreak trees extend to z 137.75 and follow the public approach west of the farm. The [open dairy](../../src/assets/geometry/farm-shelter.ts) has a roughly 3.4 × 10.2 m roof. Its three bays do not provide an indoor workroom.

**Proposed reserve.** Survey **x −70 to −10, z 100 to 140**, or **60 × 40 m (2,400 m²)** gross. Allow 240 m² for covered buildings, 350 m² for crops and margins, 520 m² for stock and turnout, 480 m² for the workyard and circulation, and 420 m² of contiguous expansion ground. The remaining 390 m² accommodates hedges, drainage, and adjustments to fit the terrain. Preserve passing space for someone carrying a basket, a parked barrow and a loaded vehicle turning at the workyard. Survey the shared home elsewhere. Protect Juniper Hollow’s wildlife routes, the Long Acre hedgerow, Mirror Pool, the fire road and the flight approaches. Keep the former farm frontage near **(28, −12)** available for town uses.

**Expansion check still open.** Keep the targets of 240 m² for buildings, 170 m² of usable interior and 420 m² of connected growth. The straight strip north of the working area is only 360 m² before allowing for the slope and windbreak. The [ground survey](../playtests/findings.md#island-farm-growth-study) found a possible connection round the east side of the pasture. At 2.25 m wide it links about 509 m². Widening the passage to 2.5 m splits the ground into pieces. The largest covers about 260 m². Using that width would leave a shortfall of about **160 m²**.

**A boundary to compare.** Sliding the same 60 × 40 m study area 2 m east, to **x −68 to −8**, leaves a 4 m connection and **420.75 m²** in one piece. This takes two metres off the western margin, leaving about 2.2 m to the meadow tree trunk. Keep the original survey boundary for now. Check the crowns, a loaded turn, access to the extinguisher, drainage and the full building programme beside the growth ground before adopting either shape. Both studies leave the playable roads, farm and animals in place.

**Two town properties.** The existing [Seabrook Market shell](../../src/worlds/starter/layout/places.ts) spans x 36 to 42 and z 0.1 to 5.1 (30 m²). Its **126 m²** allocation includes the front counter and barrow approach. Behind it the [court paving](../../src/assets/geometry/market-court.ts) spans x 34.34 to 42.78 and z −6.51 to −0.03 (about 55 m²). Both canopies and the table use that court. The sign stands just north of the paving at (34.93, 0.06), west of the shell. Survey the court's own **180 m²** allowance and keep **32 m²** together for growth. Preserve the west corner, the public beach walk and the space to unload. Neither property has a surveyed expansion boundary yet.

**Public paths and court growth.** The north-west corner of the paved court clears the older paved walk by about 0.42 m. On the east side [Sailmakers’ walk](../../src/assets/geometry/sailmakers-route.ts) crosses the cobbles. Keep those **2.8 m²** of shared surface open and count them once. An 8 × 4 m extension straight south would run into the [old sail-loft wall](../../src/assets/geometry/sailmakers-walk.ts) and the walk. A 6.4 × 5 m study at x 36 to 42.4, z −14.5 to −9.5 gives 32 m² beyond the wall. It enters the shore meadow and leaves only 0.33 m to the nearest path edge before any setback. Keep the growth allowance open for a shape that protects the meadow, the walk and the sightline to the tide staff. [Ground checks](../playtests/findings.md#2026-12-20--island-farm--a-second-pair-of-hands) establish where a player can stand. They do not establish a building plot.

Follow the pumpkins from High Street onto Highwood fire road, then right for the gravel lane before West Spur. The road swings around the hollow and runs past Two bells meadow. Its inside edge stays about 25 m from the centre of Juniper Hollow. Even the nearest corner of the stock field is about 153 m from the Driftwood Beach marker. These are map measurements for the game. The third post turns walkers north into the yard while tractors can park ahead. [Walk the route](../mechanics/farming-and-market.md#finding-island-farm) from the cottages and both market counters. Try a basket on foot, push a loaded barrow to Ines, then drive the flatbed to the freight drop.

The pumpkin on each post repeats the squash in the beds. The green and red stripes on the market pages match the canopies. The last turns in the guide name the **Farmers Market** and the **Market Kitchen** just as they appear on the signs. Players can use either clue.

**Measured trips.** The walking, barrow, freight and tractor measurements use the farm changes based on `1b22aa2`. The paired pickup run uses `19f5e5a` with the same road layout. The signed route covers about **247 m** from the market courtyard to the top of the lane. The [timing run](../playtests/findings.md#2026-12-20--island-farm--a-second-pair-of-hands) followed the moving pin without stopping to sightsee. From the first cottage to the pea bed took about **24 seconds**. The trip between the packing bench and Farmers Market counter took **31 seconds** empty or with a basket. With six carrots in the barrow it took **2 minutes 24 seconds** to reach the first unload prompt at Ines’s front counter. Keep the basket available from the first shift and the heavy delivery an optional order. In the two-seat pickup, a three-point turn outside Fire Supplies and the drive to the farm freight approach took **44 seconds** including braking. A wide U-turn used the south verge. Keep the turning space on High Street in the next frontage study.

**Test the commute.** Play cottages → farm → Seabrook as an ordinary half-shift, then repeat with a short return load. Compare a basket, loaded barrow, pickup and flatbed for suitable jobs. One player can finish work at a bed or shelter while the other brings the load to the market. Swap and try a solo shift. Check the gravel turn, yard gate, public market door and receiving approach in rain or dusk. Record the farm-branch revision, the measured time for each trip, and where travel becomes empty time before shortening the road or moving the farm.

### A shared yard

The [recreation grounds](../mechanics/afternoon-yard.md) follow ordinary trips. Seabrook's community centre is a cluster of destinations. The school, Tove's library and post hatch and the Green share an outdoor half court. The hall is a street counter with a working clock. Players can go inside the school and Tide Tea, and meet in the old mill, with its bench, worktable and evening strings. Try the horseshoes beside the west window (−479.5, 256.8). On a beach walk look for a sand terrace west of the umbrellas (18.55, −37.15).

The first court clipped the loop and the first lane crossed a tree planting. The [route test](../../test/recreation-routes.test.mjs) samples 81 × 81 positions per site, including an extra 10 cm round each edge. The school court is over 3.6 m clear of the road and verge. The Green's raised bocce edging stays over 25 cm clear at the tightest side. Drive the outer curve in the flatbed, pickup and tractor. Check the two paths on foot and run under the volleyball net. Court furniture keeps its own footprint.

## Move ledger and order of work

1. **Keep the anchors** ([#267](https://github.com/brylie/mission-island/issues/267)). Rename the island in the game. Keep internal starter IDs, save paths, subject slots, home order, board (−43.7,−16.1), Amber and Blue, Bram and Mara’s houses, dock, Wren’s cottage and bench, the old supply stop (21,22), Lookout (7,29), the five stations and the existing freight yard. Retain the farm and beach drops, practice stops and repair approaches. Protect the Seabrook timber stack at (20.8,6.6), both 1.2 m crate offsets and the loaded approach to (−21.5,−24). Keep both fishing and growing viable for a crew saving for the wharf.
2. **Reuse the thresholds** (#270, #271). Fit the hall and a street-facing service to existing lots, append residents in network subject order (missing save records start as strangers) and schedule walks on the pavement. Share the production frontage with Workbench. Use the journal to bring an observation back to town. Test the morning commute, dusk return, simultaneous hand-in and restart. Keep a second shore question for a returning crew.
3. **Build outward from the walk** (#268, #272). Seat plants on the existing ground, extend the shoal into the cove, connect residents’ thanks to home and test a ferry-restored morning. Check the recovery route after a missed sighting and after going home midway.
4. **Moving into open land** (#269), compare [places](../../src/worlds/starter/layout/places.ts), [sites](../../src/worlds/starter/layout/sites.ts), [colliders](../../src/worlds/starter/colliders.ts), [schedules](../../src/worlds/starter/residents.ts), [rescue stops](../../src/rescue-tour.ts), [scenarios](../../server/scenarios/catalog.ts) and route, mission, household and save tests. Move walks and art together, then stops, schedules and checkpoints. The lookout at (21,36) moves to Cairn (−100,227) with supporting posts near the fire road at West Spur (−119,98) and above the flight school on Windstone (41,142). Keep the first tread clear of the lichen outcrop and survey scope. The one-time [layout migration](../../server/juniper-save.ts) checks old saves before the crew and physics restore. Move only intersecting bodies to tested clear pads, keeping seat, carried cargo, item IDs, progress and ownership. Replay a pre-change parked truck, loose toolbox and returning crew twice to catch repeated relocation.

## Review questions

Can a child give directions from the market without a marker? Let them lead the return. Can a second player contribute from shore while the first swims? Exchange roles and compare the notes. Mute audio, disconnect the clue giver and retry solo from the shared guide. Does the walk still feel useful after the ferry opens? Try a restored save and check what the neighbours remember. Review the loop by walking the northern edge, driving a loaded truck and checking the designer slope view. Record family answers separately from automated evidence.

## Room to get lost

A first survey uses the [production road sampler](../../src/road-shape.ts) and [flight model](../../src/simulation/ridge-flight.ts) at f529dcf. The fire road reaches the west track around metre 417. The track adds 228 m, or a combined 81 seconds on foot at normal speed and a lower bound of 46 seconds at the pickup’s 14 m/s cap. That excludes the approach, bends, fording and stopping. Another 376 m in a straight line separates the end from Westfell. A neutral launch at Windstone at noon lands on the meadow after 7.43 seconds. The training glider cannot be assumed to provide island transport.

**Measured on the Westfell outing.** In an automated two-browser drive from the cottage pickup, the road sampler counted about 694 m to the stop and the driver took 85 seconds including the village turn, fork and ford. From there the [line of worn ground](../../src/assets/geometry/west-track.ts) measures about 358 m to the approach. The walkers spent about 50 seconds each holding movement keys on the leg beyond the truck, plus pauses and course corrections. There is a second ascent after the wooded dip. Try turning around above the stream. The village drops away well before this point. Keep the existing island extent for this journey. These scripted travel times put a lower bound on an unhurried outing. They say little about how long a family will take to spot the next opening.

**High route, 16 December.** [Headwaters](../backcountry.md) adds a 1,113 m drive between West track and Pine Draw, looping past a lookout above Westfell. Both forks lie on the village side of the ford. The high road lets the crew drive to the lookout and tend the bend from either side. Down by the cove, the vehicle still stops at the landing. Leave the quiet gaps between the painted posts for walkers to find their way.

Reserve the plateau north of Birch Flats and the inland shoulder above West Cove for settlement surveys. Keep the stream corridor, ridge skyline and unroaded Westfell catchments wild. Protect the present coast while testing whether the turn beyond the ford, the loss of the road and the ridge separation give enough isolation. If a family can still navigate by village roofs from every encounter, compare a longer western approach before committing to a rebake. Test getting back in poor light as carefully as getting out. Leave discoveries off the destination map.

## Joining the stages

This is the working order. Treat these as design targets until the verification log records the routes.

1. Connect the green by road and foot. Preserve the old working addresses, put homes on two sides of the common and reserve the farm trail shoulder for possible stables. Give each house a trade, silhouette, season of repair and a reason to stop there. Test saved positions before and after the move.
2. Follow Tove to the shoal, bring the crew’s field notes back, return with a mask and look for the fish regrouping. Take the second page back for fins and follow the light through the deep beds. Keep the low shore of Alder Creek accessible to frogs and people. Give two players different perspectives on a shared discovery.
3. Lift the horizon. Climb real high ground at Cairn, the west road and Windstone. One lookout offers a line of sight. A second crosses it. Keep direct observation useful and let the camera follow a bird overhead.
4. Go beyond the ford as a guest. Reuse the habitat simulation, anchor animals to actual trunks, branches, meadow edges and cover. Read the ground through tracks, changes to grazing, weather, fire and renewal. Keep an unmarked return journey through wild country and a way home.
5. Turn useful salvage into repairs, and discoveries and coins into a place of one’s own. Tie a working village, local services, skills and a longer shared ferry effort to what changes on a later visit. Keep big industry overseas.
6. Build and revisit the same tree, stone and settlement recipes in Workbench. Keep the authoring file editable and local, apart from a family save. Shared editing and presence need a later collaboration pass.
7. Compare views, movement, costs and play at the door, in the cab, in the air and through the lenses. Check untouched legacy progress, reconnects and simultaneous rewards. Record automated results separately from family feedback.

### A day with room to linger

The new [summer day](../mechanics/summer-day.md) lasts an hour on a fresh host. A crew can share a rest at home before sunset. Island time governs dated events, keeping the same units as older saves. The actual work of raising a line, fishing, driving, growing vegetables or walking to a neighbour keeps its familiar pace. The guide invites players to meet, notice and change roles. Trips through the woods, restoring the ferry, medical and fire calls, flying the ridge, improving a home and maintaining friendships can each shape a different visit.
