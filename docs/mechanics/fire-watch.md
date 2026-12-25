# Fire watch: stations, the tower and wildfires

**Playable · Last tended 2026-12-25.** After the starter shift, wildfires break out now and then somewhere on Juniper Island. The crew finds each one from the Fire Watch tower or on foot, takes extinguishers from the red fire stations and puts it out before it spreads. The loop practices the parts of a search and rescue callout: spot it, fix its position, bring the right equipment and work together. The [creative direction](../design/creative-direction.md#what-we-take-from-our-references) names its references, Firewatch and Stormworks: Build and Rescue.

## Fire stations

Six red stands hold one extinguisher each, beside the routes the crew already uses:

| Station | Where |
| --- | --- |
| Harbor Depot | East of the depot crate stack, at about (−41.7, −15.6) |
| Seabrook | In front of the west house on the square, at about (32.5, 18) |
| Island Farm | South of the pasture beside the turning bay, at about (−31.4, 104.5) |
| Fire Watch | By the former tower approach behind the village, at about (25, 27.4) |
| Pinewoods | By the meadow slope path, at about (−29, 10.5) |
| Fire Supplies | The original two extinguishers, on the ground at (20–22, 22) |

Anyone can pick up an extinguisher at any time. A full one holds 16 seconds of spray at a fire. Spraying where it reaches no flames costs nothing. Near a fire, **Hold to spray · 62% left** in the prompt shows what remains. An empty one reads **Set empty extinguisher down · Refill at any fire station**. Near any station, **E** refills the held extinguisher. Set down by its own stand, it goes back on the stand full. At each dawn, every extinguisher left lying around is returned to its stand and refilled. A crewmate holding one keeps it.

## The Fire Watch tower

Follow the [Juniper map](../design/juniper-island.md) to four cabins. Cairn stands on the summit (−100, 227), West Spur overlooks the fire road (−116.5, 99.5) and Windstone stands uphill from the flight school (41, 143.8). For Westfell (−781, 461), take the [Headwaters circuit](../backcountry.md#fire-road) from West track or Pine Draw. The long bend among the pines takes you close to the stairs.

Enter from the south beside the east rail. Three flights of 24 treads take you 14.4 m up. Each flight has closed risers and a handrail on both sides. At a switchback, the two inner rails follow different slopes. The last landing runs level with the cabin floor. A few nearby pines still break the skyline. The view moves to eye height on the stairs. Look down at the next step or raise your eyes almost vertically to follow a soaring bird.

**Press E at the brass fire finder.** Call the bearing to your partner. A line appears on the map, starting at your tower. Have someone else try from a different ridge, or go there yourself. A second reading across the first locates the smoke. If the lines run nearly parallel, try another ridge or use binoculars. The same cabin can only update its own line. The crew keeps these bearings through a save until this fire ends. On the first load of a save from before the lookout moves, the game keeps only a valid bearing from Cairn because that finder stayed in place. It sets the crew and cargo beside the changed structures.

The [host and sightline overlay](../../src/watch-bearings.ts) sample the terrain once per metre towards a point 9 m above the burning centre. Trees and roof posts are porous to this check. Two bearings qualify once the absolute sine of the angle between them reaches 0.26, about 15° away from parallel. This is a game simplification. The host already knows which smoke both people saw, so it reveals that site when the geometry is good. Rounded lines can miss by several metres. The mission panel uses Cairn as a fixed reference once the location is known.

### The night watch

On a clear night, if there is no smoke report, **E** at the finder calls out a window for the whole crew. Look for its letter on the rail and watch just above the trees. One streak crosses the sky. A second follows back across the same patch. A friend on a different ridge can look the same way. Leave whenever you like. There is no score or entry to collect.

This is Juniper's invented sky. The [night recipe](../../src/assets/recipes/night-watch.ts) sets a pair every 27 seconds, 4.4 seconds apart. The [finder and sky](../../src/night-watch.ts) share the host’s movement clock. A first call skips a pair if there are fewer than four seconds to turn. The time is a rough estimate at the moment of the call. If either player calls again, the finder keeps pointing to the same window until the second streak ends. It only offers a call in the clear from 19:00 until 05:00 when the pair will finish in time. The streaks can also be seen from the ground in darkness. Trees, the roof and the angle you look from matter. A fire takes priority over stargazing.

### The bend above Alder Creek

Start from the harbor, follow **Fire Road** to **West Track**, then turn at **Westfell** before the ford. The other end joins Pine Draw. At the long bend above the tributaries, look on the verge for a split branch and an iron grate. With hands free, **E** moves each piece. One player can leave a half-finished job for another, or do both on a solo walk. Listen for a scrape where the leaves lift and a low thud as the bough rolls onto the bank. Look closely at the concrete when the leaves come off.

The [two actions](../../src/green-life.ts) share the island’s existing storm cycle. Each saves the last storm it tended. A later cloudburst renews the debris, even after skipped nights. The branch and leaves move off the wheel track to the same bank. The drain belongs to the [road solver](../../src/assets/culvert-plan.ts). Moving the litter changes the scene. The simulation keeps using the same drainage and leaves the road passable throughout. Neither action takes over a job or earns money.

Once the crew has tended both pieces, look for [Kit’s bundle on the west track](west-track.md). Earlier storms count, even if a different player cleared each piece. Fresh debris never resets the walk. While the crew is helping Jo, the island holds off on starting new wildfires until Jo reaches shelter or the patrol takes over. The scheduled ignition time stays on the clock. When the walk ends, the [usual weather checks](../../server/wildfire.ts) resume even if that time has passed. Daylight practice leaves the fire schedule running.

## Binoculars and crew marks

Every crewmate carries a pair of 8×42 binoculars with a built-in laser rangefinder and compass. They are personal kit: there is nothing to pick up, and nothing about them is saved. The [spotting and ranging](../field-guide/practices/spotting-and-ranging.md) field-guide page explains how real binoculars, rangefinders and compass bearings work.

- **Raising them.** Press **V** on foot to raise them and **V** or **Esc** to lower them. While swimming, the same control can raise the [loan mask](swimming.md) on a swim. The binoculars will not come up while seated, flying, swimming, asleep, pushing the barrow, with a dialog open, in the island overview or during a shader review, and they come down by themselves if any of those starts. Raising them stops you walking and cancels anything held in your hands. They come up looking at whatever the reticle points at, the ground, the water or a building it meets, so there is no need to find the spot again. Lowering them returns to the follow camera exactly as it was.
- **The view.** You look out from your own eyes, at the crew model’s eye height, at eight times magnification: the field of view narrows from the follow camera's 54° to about 7.3°, close to the true field of a real 8× pair. The mouse turns the view at one eighth of its usual rate, so the island moves across the screen at the same speed it does without them, and the look options' speed and invert settings apply. **W A S D** or the arrow keys pan by one field of view a second, four times faster with **Shift**, and the invert settings apply to them too. The HUD gives way to a twin round field, a fine reticle, the readout and a row of key hints. The twin field is the film convention players recognise; real binoculars set to the eyes show one round field. Crewmates' name tags stay; place labels and the interaction prompt hide, and game notices show under the readout instead. From inside the Fire Watch cab the view starts just past the cab's walls, so its window posts and rails never cover the field. While they are up they take every key, so other controls wait until you lower them.
- **The rangefinder.** Under the reticle the readout gives the straight-line distance to whatever the reticle is on and its compass bearing from you, for example `84 m · 267° west`, ten times a second. Sky, and anything farther than 800 m, reads as a dash with the bearing of the line of sight: `— · 267° west`. The beam stops at the ground, the sea surface, the houses and the Fire Watch cab, each house and the cab taken as a box up to its roof ridge. From inside the cab it ranges past the cab. It passes through trees, crew and vehicles. The readout is not a live region, so a screen reader reads it when asked rather than ten times a second.
- **A subject in view.** While a subject is named under the reticle, the reading and mark use its position. This can put the mark on the ground under a bird or at the last position of a running fox. The range stays with a subject in view after either player records it. A new observation takes priority. With no subject the instrument ranges against the landscape.
- **Marking.** **Left click** or **Enter** ranges again and marks the spot under the reticle. **X** clears your mark, or reads `No mark to clear`. Each crewmate has one mark at a time, and a new mark replaces the old one. The binoculars confirm with `Marked for the crew`, or `Fire marked for the crew` when the mark finds a fire. Everyone else reads `Ana marked a spot · 47 m west`, measured from where they stand, `Ana marked the fire · 47 m west`, and `Ana cleared their mark` when it goes. With no observation offered, a click on the sky or past 800 m reads `Nothing in range to mark`, and a second mark within 1.5 seconds reads `Hold steady, then mark again`.
- **What everyone sees.** A mark stands as a column of light 28 m tall over a ring on the ground, in the placer's crew tag colour (amber for the first crewmate, teal for the second). A blended core keeps it visible against a bright sky and an additive halo makes it glow at dusk. A tag 7 m up, clear of the flames, gives the placer's name and the viewer's distance to it. Through the binoculars a mark closer than about 110 m puts its tag above the narrow field, so the ring and column carry it there. The map shows a diamond pin in the same colour with a dark edge and a pale centre, drawn over the crew dots so it reads apart from them. A mark lasts until its placer marks again, clears it or leaves the game. A restarted host starts with no marks.
- **Finding a fire.** A mark within 8 m of a burning hotspot locates the fire, the same as crossing two bearings or walking up to it. The fire's own notice comes first and the mark's notice last, so the crew's latest word says who marked it and how far it lies from each of them. The mission panel then gives the fire finder's bearing and distance from the tower, and the orange ring shows on the ground and the map. From the deck, a crewmate can raise the binoculars, find the flames under the smoke and mark them, so the partner on the ground has a beacon to walk to. Because the beam passes through trees, a crewmate on the ground can also mark flames they glimpse between trunks; the tower adds the fire finder's place name and a view over most of the canopy, though from the deck the nearest crowns still fill part of the view west.

### How the host checks a mark

The browser sends only the mark's position on the ground, and waits 1.5 seconds between marks itself. The host accepts a mark when both numbers are finite, the crewmate could raise the binoculars, the spot lies within the rangefinder's 800 m reach of them plus 4 m for movement, and their last mark arrived at least 1.25 seconds ago. The quarter-second gap between the two makes it less likely that network jitter drops a mark the browser sent on time, though a large enough delay on one mark can still bring the next inside the host's window, and that mark is ignored. A mark that is too far or comes from someone busy, and a clear when there is no mark, is answered with a note to that crewmate only; one inside the cooldown is ignored. The host sets the mark's height from its own ground, so a beacon always stands on the island. Marks travel in every snapshot but never in the save, and a crewmate's mark is removed when they disconnect, so a later crewmate in the same slot never inherits it.

### Where the binoculars differ from real ones

Two choices change what a player sees. While the binoculars are up the fog starts and ends twice as far away, so far ground stays readable. The beam also ignores trees, so a reading under a tree crown is the ground behind it. The [spotting and ranging](../field-guide/practices/spotting-and-ranging.md#where-the-island-differs) page explains how real binoculars, rangefinders and bearings work, and lists every way the island differs from them.

The binoculars are a first step toward shared map pins ([#7](https://github.com/brylie/mission-island/issues/7)) and toward a lookout scope at the fire finder ([#93](https://github.com/brylie/mission-island/issues/93)).

## Wildfires

The host schedules each fire. The first comes 1 to 3 island days after the starter shift finishes, so a new crew meets one early. Each later fire comes 3 to 11 days after the previous one ends. With [the summer clock](summer-day.md), a crew playing steadily meets roughly one fire per island week and a brush blaze about once a month. A fire starts only between 08:00 and 17:00, at least two hours after the last shower, while at least one crewmate is connected and awake. Otherwise the start is retried every 30 calendar units, or 3 min 45 s at the new default.

| Size | Hotspots | Pay | Chance |
| --- | --- | --- | --- |
| Spot fire | 1 | 3 coins | 55% |
| Grass fire | 3 | up to 6 coins | 33% |
| Brush blaze | 5 | up to 10 coins | 12% |

The site is one of six dry, grassy places: Pinewoods glade, Juniper Hollow scrub on the grove's west edge, Windstone meadow slope, Lookout ridge grass, Long Acre hedgerow and Driftwood shore meadow. Each hotspot has its own peak heat between 0.55 and 1. A fire starts with one hotspot burning. Left alone, a hotspot heats toward its peak, and 20 seconds after any hotspot reaches 70% of its peak another one catches. The wind decides which: the fire jumps to an unburnt hotspot within 5 m that lies downwind of a burning one, with a little seeded chance. From the tower, the smoke column leans the same way the fire will spread. Everyone sees `The fire spread at Windstone meadow slope · 2 hotspots burning`. Rain heavier than 0.35 cools every hotspot and stops the spread. While no crewmate is connected and awake, the fire holds still and its burnout clock waits.

1. **Smoke reported.** Every crewmate sees `Smoke reported · Climb the Fire Watch to find it`. The mission panel shows **Smoke reported** until someone finds the fire. A tall smoke column rises from the fire, so it can be seen from the tower or from high ground.
2. **Located.** The fire is located when the crew crosses bearings, comes within 8 m of a burning hotspot, sprays it, or marks a spot within 8 m of a burning hotspot through the binoculars. Everyone sees where it is. An orange ring marks it on the ground and a ringed dot on the map, and the panel shows the bearing, the distance, the pay and how many hotspots are out. A market order the crew already took keeps the panel; the fire then shows in the notices and on the map.
3. **Put it out.** Holding left click within 5 m of a burning hotspot turns the sprayer toward the nearest one. That 5 m is measured from the player, so the way a character holds the extinguisher never changes its reach. One spray takes a hotspot from full heat to out in 6 seconds, and two crewmates spraying work twice as fast. A brush blaze needs more than one full extinguisher. When the last hotspot is out, the crew bank is paid once: the size's pay, less a coin for each hotspot that caught after the first, and never less than 1. Both screens show, for example, `+6 coins · Grass fire out at Windstone meadow slope · Crew bank`.
4. **Left alone.** A fire still burning after 1.5 island days of crew time burns itself out with no pay. One put out by rain also pays nothing.

A large fire takes more than one extinguisher. In a pair, one crewmate can climb the tower and call the bearing while the other heads for the nearest station. A solo player can do both, then refill at a station between hotspots.

## Wind, dry spells and burnt ground

- **Wind.** The island wind veers up to about 35° either side of the steady Windstone Ridge breeze over a few days, and freshens or eases. It is a pure function of island time, so the host and every screen agree without sending it. The ridge windsock and the glider still use the steady ridge breeze; the smoke column leans downwind of the current island wind. In light air, the nearest hotspot tends to catch; in a fresh wind, the downwind one does.
- **Dry spells.** Grass will not catch until two hours after a shower heavier than 0.35. After more than 12 dry hours, the scheduled fire comes early, by up to a day: 0.75 days earlier for each dry day beyond the first 12 hours.
- **Burnt ground.** Each fire leaves a scar over every hotspot that caught. Like the [Forest Lookout](../forest-lookout-recovery.md) verge, it is ash until the next dawn, shows shoots after the first dawn and grass and flowers after the third. Scars stay off footpaths, and each one grows back in its own pattern. Only the spots that burn again start over. Compare the ash in the middle with older flowers around the edge.
- **Wildlife.** Burning hotspots near Juniper Hollow count as visitors to the grove, so hares bolt from them and foxes keep their distance. Once the flames are out, the animals return to their usual foraging over the burnt ground.

## A second visit

Look for a forked branch beneath the blackened stems. After the first dawn approach either patch of buds with empty hands. A partner on the far side can see a different choice. **E** swings the branch around the rose bells or gold cups. Listen for the scrape and a tap when the wood settles. Either player can change the arrangement after two seconds. “Move shelter” moves the one branch between the beds. The flowers you saw at dawn stay open for the rest of the day, even after several moves. There is no cost, score or deadline.

Return after another dawn. The sheltered side has more flowers and can open a dawn early. Left alone, both sides open by the third dawn. Look above the flower heads from a few steps away on a bright morning. The visitor lifts off if either walker crowds it and stays away during another fire at this site. These are fictional game rules. Two clearings can recover differently even if both fires went out in rain.

## Ownership and restarts

The host owns the schedule, the active fire and each extinguisher's contents. The save keeps the next start time, the seed for the next draws, the burning fire with each hotspot's heat and its spread countdown, the last fire's outcome and which of its hotspots burned, and each extinguisher's remaining contents. Save version 7 adds the station extinguishers after the toolbox, so older item IDs stay the same, and starts the schedule fresh. A seed taken from the save keeps a reloaded island drawing the same next fire.

The [ground history](../../src/fire-ground.ts) keeps `lastFire` for existing readers. Optional `earlier` records own disjoint remaining patches. The six [clearings](../../src/worlds/starter/layout/fire-sites.ts) have five points each, so 30 spots bound the history regardless of play time. Missing footprints in older games stand for the centre. A fire already in progress uses its saved coordinates. Once it ends, the footprint follows the current clearing layout. This keeps later growth off the Driftwood court. Old games cannot reconstruct sites that an earlier version already forgot.

Only the record owning the middle can keep the branch choice. Its optional `refuge` holds which crew member last moved it, to which side, when, whether it crossed from the other side and, if moved, which side had grown at the last dawn. The host checks a request against current reach, event and side. [Save checks](../../server/events-save.ts) validate the choice and reject duplicate ownership. The visible branch movement uses real play seconds at either day length. Regrowth uses crossed island dawns including sleep. The clients derive the visitor from shared motion time, local flower geometry, weather and both players. There is no saved butterfly position or new journal task.

## Playtests

For the optional stops, run one of these from the project root and open two browser profiles. Set the crew size to 1 to try either alone.

```sh
MISSION_ISLAND_CHECKPOINT=headwaters MISSION_ISLAND_CREW_SIZE=2 npm run playtest
MISSION_ISLAND_CHECKPOINT=night-watch MISSION_ISLAND_CREW_SIZE=2 npm run playtest
```

- **Headwaters** starts each walker at a different piece of debris. For the [winch alternative](learner-driving.md#winch-the-fallen-alder), leave the branch in place and walk west to the pickup. Take the wheel and tap **Shift+E**. Press **E** at once to step out. Check that the pull stops and the branch stays put. Take the wheel again, tap **Shift+E** again and stay parked for three seconds. Have your partner clear the grate during the pull. Check that both players see the tracks and grate clear. In a saved game, return before and after the next cloudburst.
- **Night watch** starts both players on Westfell’s deck facing north. Call from the dial, watch the named window, then try the next pair. Start a test fire to check that the finder switches back to smoke bearings.

Start `MISSION_ISLAND_CHECKPOINT=returning-light MISSION_ISLAND_CREW_SIZE=2 npm run playtest` for a dry late afternoon. Try opposite sides in Pinewoods, check the newer burn on Windstone meadow slope and return after sleeping. The [brush](../../test/brush-shelter.test.mjs) and [ground](../../test/fire-ground.test.mjs) tests cover competing choices, later fires and loading the island again.

Run the `fire-watch` checkpoint: a grass fire burns on Windstone meadow slope on a morning that stays dry. The first crewmate stands at the foot of the tower stairs and the second by the Fire Watch station.

```sh
MISSION_ISLAND_CHECKPOINT=fire-watch MISSION_ISLAND_CREW_SIZE=2 npm run playtest
```

- **Ordinary:** climb Cairn, cross a bearing from Windstone, then head towards the marked spot with an extinguisher and put the fire out. Both players should see the same pay once.
- **Spotting:** send one crewmate to the deck with **Go to · Fire Watch deck**, raise the binoculars with **V**, find the flames southeast of Cairn and click to mark them. The fire is located, and the crewmate below sees the beacon and the map pin and can walk to it.
- **Revealing:** wait without acting until a second hotspot catches and the pay drops, run one extinguisher dry, and refill it at the Pinewoods station.
- **Any fire:** press **O** and use **Playtest events** to end the current fire and start another. Choose the size, the site and the heat: a mild fire's hotspots peak in the lower half of the heat range and a fierce fire's in the upper half, so each fierce hotspot takes longer to spray out and burns with taller flames. Ending a fire leaves a burn scar, so the same menu sets up a scar to watch through the dawns.

The [crew mark tests](../../test/game-crew-marks.test.mjs) cover mark validation, replacement, clearing, removal on disconnect and locating a fire, and the [spotting tests](../../test/spotting.test.mjs) cover bearings and the rangefinder over ground, sea and houses. The [wildfire tests](../../test/game-wildfire.test.mjs) cover the schedule, the finder, spraying and pay, burnout, refills, dawn restocking, restarts and the version 6 migration. The [Fire Watch tests](../../test/fire-watch.test.mjs) walk the stairs, check that the rails hold and that a crate set down on the deck rests there. Cargo physics, glider landings and dropped items use the tower's walking surfaces; the wheelbarrow stays off them. The **Fire Watch and wildfire** Workbench study shows the tower with a test fire of each size.

An agent played the **Spotting** route in two browsers on the `fire-watch` checkpoint: marking from the deck located the fire, and the partner saw the beacon, its tag and the map pin. A live playtest with two human players, and a screen-reader check of the status line under the readout, are still pending.
