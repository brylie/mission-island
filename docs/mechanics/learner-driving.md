# Learner driving: practice tours

**Playable. Last tended 2026-12-20.** Two learner vehicles teach the first driving of two Saltwind careers. The red Fire and Rescue pickup waits beside Fire Supplies, and the green Island Farm tractor waits in the turning bay south-east of the farm beds. Each one offers a **practice tour**: a fixed list of stops, visited once each in order. At each stop the driver earns career XP and the crew reads what the stop teaches. After the last stop the tour ends with a summary. It never starts over by itself.

## From the passenger seat

Try the yellow lorry together on the way out of the village. Press **E** by the left door to drive or by the right door to ride as a passenger, even if nobody is driving yet. If that seat is taken, you get the other one. Approaching along the centre line favours the wheel. A passenger can hold the right mouse button to wave out of the open window. Move the camera around to the front to look at your friend. **C** gives the passenger an island view to help pick a turn. In a stopped cab, both can hop out with **E** and swap sides. There is one seat on the farm tractor.

At Fire Supplies, look at the red pickup. **E** takes the indicated gear. **F** boards even when the reticle is on a tool. Take a turn where the old paving gives way to the fire road. The low chatter is a different engine from the tractor’s slower pulse. A friend on foot hears that source follow the right vehicle. Listen for little stones from under the tyres, the wash on wet paving and an occasional heavier splash on the wet strip at Alder ford. Rain can change the width of that strip as the stream rises.

### Sound the horn

At the wheel of the lorry, tractor or pickup, tap **Q** for a short horn. In the rescue pickup, **Z** turns on the roof lights and **Q** becomes a quick chirp. **X** switches the siren on or off and leaves the lights on. Press **Z** again to quiet both. Stepping out or disconnecting also switches them off.

Nearby crew hear each signal follow the vehicle through the effects volume. The host spaces out repeated taps. Both seats get a short message when the host confirms a horn, chirp or switch change. You can read whether the siren is on even with sound muted and reduced motion keeping both lit lenses steady. The shortcuts also work when a game button has keyboard focus, including when you close Options and focus returns to its button.

### Recover a stuck vehicle

If the wheels spin while the belly rests on a rock, release the accelerator, hold **Space** to brake and stay at the wheel. Open **Options** with **O** and choose **Stuck? Recover vehicle nearby**. Only the driver sees this button. **Respawn at home** is a separate action for your character.

The host checks how fast the vehicle body moves, even when it tilts or slides sideways. It looks up to 14 metres away, trying the closest clear road samples first. Away from roads it can right the vehicle in place or try nearby dry ground. It avoids fords, flooded channels, steep ground, obstacles, other crew and the next practice ring. If no spot works, clear the area and try again. Wait two seconds between attempts.

Seated crew, held tools and stowed rescue gear come along. Anyone standing on the flatbed must step off first. The host sets each loaded crate into a bed slot. If more than three crates are stacked aboard, unload the extras first. Your job and tour continue where you left off. Recovery earns no driving credit.

### Winch the fallen alder

At the Headwaters bend, you can roll the branch on foot or bring the rescue pickup. Drive past the branch to the west, turn towards it and stop with the pile between your bumper and the branch. Look for **Shift+E**. Tap it once and stay parked as the hook goes out and the line draws the branch onto the verge. A friend can clear the grate separately. **E** still steps out.

Moving off, stepping out or losing the driver’s connection stops the pull. The host checks the pickup’s angle, distance, speed and the current storm throughout. The three-second pull is temporary. Only a completed clearance is saved, using the same record as rolling the branch by hand. The next cloudburst can bring another branch down.

### How the ride works

The host still owns seats, throttle, brakes, banking, cargo, exit checks and the hand signal. Moving the visible pelvis or the seat cushion does not move a saved player or a collider. [Road crew](../../src/assets/crew-riders.ts) sit on the moving model in the game and Workbench. A [reach calculation](../../src/assets/crew-reach.ts) uses the chest pose to put the palms on opposite sides of the tilted rim. The driver keeps the left hand on the wheel while raising the right. In enclosed cabs the lower legs are out of sight. The tractor exposes the boot pose.

The tyres, spray and sound share a [contact sample](../../src/tyre-surface.ts). Each moving vehicle samples all four wheels. Water takes priority over dust on each side. The leading axle splashes first, even mid-brake. Around Alder, the wheel’s distance to the smoothed stream line is compared with the current width from the island clock. This approximates the ribbon at the crossing. It does not change the vehicle physics. [The mixer](../../src/audio/road-audio.ts) starts one two-layer motor per occupied driver’s seat, with its own position and release. Passengers do not start a second motor. Load, acceleration and inclination affect effort. Surface accents have a minimum interval and stop at rest.

## Driving a stop

Walk up to the left door of a stopped vehicle and press **E** to take the wheel. Use **F** to board or leave even when another action has the **E** prompt. A crewmate can ride in the pickup's passenger seat. The tractor seats only its operator. The opening notice gives the tour name and number of stops.

Follow the gold dots along the road and on the map. Both riders see the next stop and one turn at a time. If you miss a turn, the dots update from the nearest road. Look for the gold ring with orange cones. Pinning West track or following the music hides the practice route.

Pull up within 4 m of the ring's centre and brake to a full stop with **Space**. The driver earns 10 career XP and the next stop comes up for the whole crew, so partners can take turns at the wheel. Open **Details** to read the last stop’s lesson and see your progress.

## Two Left Boots

**On the default route, talk to Ines first.** Find her at Seabrook Market or outside the coral house across the square. Either crewmate can hear why her sister Nell is late with the organ. That conversation opens the search for both players. On the **By exploring** route you can find Nell directly. An earlier save still opens the search if Nell already answered, you found her, a driver earned the pickup credit or the crew freed the cart.

**Something else…** keeps the fish and farm conversations available during the search. Follow the music from the conversation or the crew guide. Each player can put the reminder away independently. This choice hides the practice ring, lesson directions and tour introduction on that screen. The host still counts a practice stop if the driver happens to make one.

Take the Highwood road from Fire Supplies. The first stream passes under the road near the west watch. Try looking for a yellow scarf, then up the bank for scraps of music. Listen for a few false starts from a small wheeled organ. Any of these clues can lead a crew to Nell. Whistle nearby and listen for a three-note answer. Both players get a caption giving the direction of the reply from the caller. Players within earshot can also hear it. A radio can bring back Ines’s clue from farther away. You can walk the whole way.

### A hand each

Nell is fine. Goldfinch’s cart has sunk into the track. Press **E** to ask Nell or take either trace. Pull toward the firm planks so the wheels can roll and Nell can take the organ on to market. The view looks along the track unless you turn it. One crewmate can keep pulling while the other moves sideways to guide a wheel around a root. Try taking turns, dropping a line or swapping sides. A rope goes slack as you move back. Let go with **E** and the chocks hold after a short roll. Both hands help even with uneven timing.

The crew remembers who steered the axle clear, even if someone else did all the forward pulling. When you first take a rope it stays slack until you move. A single player can work either rope and change direction at each root. A straight pull still climbs over, more slowly. A throw bag landed beside the cart lets Nell double the lines. The bag stays where it lands and can be retrieved. Once the search is open, the crew can start by speaking to Nell, taking a rope or landing a throw bag by the wheel. The rescue can be done solo with no purchase or whistle. There is no failure clock. These are invented game rules for a toy cart.

### Another market morning

At the instrument, walk up to the little red or blue end of the wooden footboard. Stand at an end and press **E**. The nearer hand turns that coloured key. Step away and the mechanism finishes its tune. You can play from a little farther away too. A short cord lets you start a part from outside arm’s reach. Walk to the other end to swap parts.

While the search is open and the cart is still stuck, stop the red pickup within 8.6 m of the scarf’s road position. The driver earns 10 emergency driving XP once per crew. **By exploring** lets you earn it before speaking to Ines. The field credit belongs to the individual, independently of the tour summary. It neither claims a stop nor resets a finished run. This and the cart can both be done before or after restoring the ferry.

After freeing the cart, talk to Ines. She remembers the help and offers seven coins and one point of shared trust, once. By default the instrument stands by the market boxes from the following dawn. The two sides play different parts of an original tune. Try coming in late with the high part. On each note one of the toy finches pops up. With both parts playing, the caption says “Low and high together”. Nell keeps market hours there but leaves the instrument out. The crew can play it after dark, too.

In [Storylines](../storylines.md#follow-a-story), authors can let crews find Nell by exploring or move the concert to the moment the crew reports back. Both versions require freeing the cart and telling Ines before playing at the market.

## The rescue tour

The pickup's tour is a circuit of about 1.9 km. It leaves from the pickup's parking spot, takes the branch to Island Farm and returns to the harbour, climbs the Highwood fire road, goes round the loop the Pine Draw road, the Cairn ridge road and the summit spur make, and comes home down the fire road to where it started.

Every stop is read from the island's own data: a fire station's position on Harbor Depot road, the farm's delivery drop, a dot or a measured point on a road laid in the [road designer](../workbench.md#design-roads), the culverts the grading places, or the pickup's own parking spot. A road moved in the designer moves its stops with it, so a road change can't strand a stop in the trees. If a road or place a stop reads from is removed, that stop is left out rather than placed somewhere guessed, and the tour test fails until someone looks at the tour again. The tour lives in [`src/rescue-tour.ts`](../../src/rescue-tour.ts).

| # | Stop | Where it comes from | What it teaches |
| --- | --- | --- | --- |
| 1 | Fire Watch | The point on Harbor Depot road nearest the Fire Watch fire station, 6 m from the parking spot | The former lookout, the [three ridge stations](fire-watch.md) and how two bearings cross |
| 2 | Island Farm | The drop for the farm supplies delivery, beside the turning bay on the gravel lane off Highwood fire road | Dry fields and the Long Acre hedgerow are where [grass fires](fire-watch.md#wildfires) start; the farm has its own station |
| 3 | Harbor Depot | The point on Harbor Depot road nearest the depot's fire station | Any red station refills an extinguisher with **E** |
| 4 | Fire road trailhead | The first dot of the Highwood fire road, where the village paving ends | The [fire road](../backcountry.md#fire-road) is packed earth, one lane, 4 m wide |
| 5 | Fire road culvert | The fire road at the first culvert along it that has an outlet (`roadCulverts`), about 170 m up | How a culvert carries water under a road: a headwall at the inlet, packed stone below the outlet ([forest roads](../field-guide/practices/forest-roads.md#water)) |
| 6 | Cairn turnoff | The first dot of the Cairn Summit spur, on the fire road | Where the spur leaves; the fire road climbs at up to 12%, and the tour comes back down the spur later |
| 7 | Alder Creek | The point on the fire road nearest the west track's first dot, where the track leaves for the Alder Creek ford | The west track fords Alder Creek below; in a cloudburst the creek runs deep and fast over the ford, so don't drive or wade through water running over a road ([fords](../field-guide/practices/forest-roads.md#fords), [watersheds](../field-guide/processes/watersheds.md#if-a-stream-or-road-is-flooded)) |
| 8 | Pine Draw hairpin | The Pine Draw road's tightest bend, measured from its samples (about 11 m radius) | A switchback: why a road turns back on itself to climb ([grade](../field-guide/practices/forest-roads.md#grade)) |
| 9 | Cairn ridge | The middle of the Cairn ridge road | Climbing at up to 15% onto the ridge; fire runs faster uphill ([wildfire](../field-guide/processes/wildfire.md)) |
| 10 | Ridge junction | The last dot of the Cairn ridge road, where it joins the summit spur | A loop lets a crew drive round instead of turning back, and gives a second way out |
| 11 | Summit pad | The last dot of the Cairn Summit spur | A turning area at the end of a dead-end road; the summit is on foot from here |
| 12 | Fire Supplies | The pickup's parking spot | Home: the Fire Supplies stock refills an extinguisher like any station |

### The route

1. **Village.** From the parking spot the pickup rolls 6 m east to the Fire Watch stop, so the first lesson is just stopping in the ring. Turn west for Highwood fire road, then take the gravel lane at the pumpkin to Island Farm. Stop at the freight drop. Follow the same lane back and take Harbor Depot road to the depot. Return to the trailhead to climb into Highwood. The pickup visits Island Farm before climbing past the turn for a second time.
2. **Up the fire road.** The fire road climbs past the culvert to the Cairn turnoff. The tour stays on the fire road, past the west track's turn toward the Alder Creek ford, to its end, where the Pine Draw road begins. It doesn't drive the west track or the ford.
3. **The loop.** The Pine Draw road climbs to its hairpin. The Cairn ridge road leaves the Pine Draw road just before the hairpin, so the pickup turns there and drives about 35 m back to take it. The ridge road climbs to the ridge junction on the summit spur. The spur's top 134 m to the summit pad is a dead end, so the pickup turns on the pad and comes back down.
4. **Home.** Down the whole spur to the Cairn turnoff, which closes the loop, then down the fire road to the trailhead and Fire Supplies.

The fire road is the only road between the village and Highwood, so it is driven up and down. Its stretch from the trailhead to the Cairn turnoff carries three stops on the way up and none on the way down.

### Pacing

Twelve stops at 10 XP pay 120 Emergency driving XP, so one solo tour reaches the 100 XP Saltwind qualification at stop 10, the ridge junction. Two crewmates sharing the wheel each earn what they drove, so a shared tour is a step toward both qualifications, and a second tour finishes them.

### The tractor's tour

The tractor travels about 520 m at walking pace. Stop first at Seabrook Market, then on the meadow slope and finally on the lane back at Island Farm. It is not a circuit. Its stops are listed in the [Starter Island layout](../../src/worlds/starter/layout/places.ts) and teach no lesson of their own yet, so their notice gives the driver's XP instead. It pays 30 XP a tour.

## The end of a tour

The last stop's notice is the summary, shown to the whole crew for 9 seconds. Each viewer reads their own share first, then their crewmates', then who qualified on this tour:

- solo: **Rescue tour complete** `12 stops · you earned 120 Emergency driving XP · You qualified`
- shared: **Rescue tour complete** `12 stops · you earned 60, Ana earned 60 Emergency driving XP`

The ring and the map ring go away. A finished tour pays nothing more: stopping at any of its stops, or waiting at the last one, earns no XP.

## Starting a tour again

The tour repeats only when the crew chooses. While it is finished:

- aboard, the card reads **Rescue tour complete**. Press **E** to exit when parked.
- on foot within 4 m of the stopped vehicle, the same card shows, so the instruction stays in view while you follow it. It gives way to an active delivery, fire, market order or wildfire card, so a crew collecting extinguishers at Fire Supplies still sees its mission;
- at the driver's door, where the driver steps out, **E · Start the pickup practice tour again** is the first thing **E** does, with no aim needed. This works with the keyboard alone. Because the driver steps out there, **E** meant for the bed's gear restarts a finished tour instead; that does no harm, and gear is taken by aiming at it;
- anywhere else beside the vehicle the restart comes last of everything **E** can do, so **E** at the bed still takes gear and **E** at a fire station still refills. Aim the reticle at the cab to pick it there.

Any crewmate can start it, not only the last driver. Everyone sees `Ana started the pickup practice tour again`, and stop 1 comes up for the crew. A tour that has started can't be started again part way: the option shows only once it has finished.

## Ownership and restarts

Authors can use **Edit route** in [Storylines](../storylines.md) to reorder the pickup and tractor stops. Keep each stop exactly once and the final stop fixed. Leave a stop between Fire Watch and Fire Supplies because their rings overlap. The route files list permanent stop IDs. The island still supplies the locations and lessons. The tour described above follows the published order.

The host owns each vehicle's tour. The snapshot's `practice` holds the index of the next stop, shared by the crew, and `practiceTours` holds the tour's key and, for the tour in progress, what each driver has earned on it and who qualified. An index equal to the number of stops means the tour is finished. The save keeps both, and the game saves after each stop and after a restart. A tour finished before a host restart is still finished after it, and a part-run tour resumes at the same stop with its drivers' totals.

The key is the tour's stop names, in order. A save whose key differs, or a save from before tours had keys, starts that vehicle's tour over at stop 1 with nothing earned, so an index from an old list never lands on a different stop of the new one. A saved index beyond the tour loads as finished. Career XP belongs to each crewmate and is saved with their profile; a reset tour never takes it away. The tractor's tour has a key too, so a tractor saved before keys existed also starts over, losing at most two stops of progress.

## Playtests

**Ordinary.** Run the `learner-pickup` checkpoint with two crewmates. Check both players can follow the dots around bends. Swap drivers at the trailhead. Check each stop pays its driver once, its lesson is available under Details and the summary at Fire Supplies gives each of you your own XP. Then have the passenger walk to the driver's door and press **E** to start the tour again.

**Revealing edge case.** Finish the tour, then restart the host before anyone starts it again. Board the pickup: the card still reads `Rescue tour complete`, there is no ring, and stopping at the Fire Watch pays nothing. Step out at the bed and press **E**: you take gear and the tour stays finished. Only **E** at the driver's door, or aimed at the cab, brings stop 1 back.

## Where the island differs

The lessons describe the island's own places. The ones that touch real practice link to their sourced home: forest road widths, grades, switchbacks and culverts on the [forest roads](../field-guide/practices/forest-roads.md) page, flood water at crossings in its [fords](../field-guide/practices/forest-roads.md#fords) section and on the [watersheds](../field-guide/processes/watersheds.md#if-a-stream-or-road-is-flooded) page, whose safety boxes are still pending review, and uphill fire spread on the [wildfire](../field-guide/processes/wildfire.md) page. Whether real dead-end fire roads must end in a turning area, and whether a loop road counts as a second way out for a fire crew, is still unsourced and is not claimed as real practice on screen.

The tour is checked in [`test/game-rescue-tour.test.mjs`](../../test/game-rescue-tour.test.mjs). Its legs set the pickup down at each stop through the save rather than steering between them, then hold the brake for two seconds to check it rests in the ring; the fire road climbs themselves are driven in [`test/game-fire-road.test.mjs`](../../test/game-fire-road.test.mjs).
