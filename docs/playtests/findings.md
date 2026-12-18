# Starter Island playtest findings

**Playtest log · Active on Juniper Island · Last tended 2026-12-18**

Keep observations from actual sessions here. The [first-payday guide](starter-island-first-payout.md) sets up the opening, the [second-shift brief](../design/second-shift.md) tests what brings players back, and the [economy sheet](../design/starter-economy.md) holds timings and bank arithmetic.

## Session log

For each session, copy the block below. Give each distinct observation a short title so an issue can link to it. Record a moment that worked as carefully as one that blocked progress. Use player roles or aliases.

```markdown
### YYYY-MM-DD · Session ID · Short finding title

- Starting point — build, save slot or relevant state, crew size, prior experience, roles.
- Moment — elapsed time, location, what the players tried, and their words if quoted exactly.
- Both screens — what the acting player saw and what the partner saw. For a solo test, say so.
- Outcome — what happened next, hint or workaround used, and time to recover.
- Interpretation — what the crew expected. Mark a possible cause as a hypothesis.
- Decision — keep, change, investigate, or observe again. Record why and link the milestone issue if opened.
- Retest — setup, observable pass condition, owner if assigned, and result/build when repeated.
```

### 2026-12-18 · West track · How do we finish?

Two players on a home LAN tried `33f047e` with **Crew guide** closed. One machine ran Safari. Preview lacked **M** for [playtest marks](../iteration-tooling.md#playtest-marks). Use a dev or playtest server for the repeat.

- **Jo at the shelter.** Jo looked tethered to the leader, sometimes glided and disappeared on arrival. Neither player knew how to finish. In a follow-up with two test sockets on the 106 m route after changes, Jo stayed within 3.51 m while the crew walked together. Both got **E · See Jo’s print**. Repeat on both screens with the guide closed. Watch Jo’s feet, leave one player at the doorway and ask each how they know the walk is over.
- **Land and wind.** On Safari a player could see through land. Woodland wind alternated rapidly. Repeat the walk on Safari and compare the same view and sound on the other machine.
- **Jitter with two players.** Both felt jitter even far apart or in the truck. The host briefly ran graphics checks too. A separate local host check measured about 29 Hz solo, together and far apart. That leaves the cause open. Repeat all three cases and the drive without other checks running.
- **How do we dive?** After borrowing Tove’s mask, the crew couldn’t see how to descend. Later they discovered the **Space** toggle and asked for **Shift** down and **Space** up. Retest whether they can find the kelp from the surface, earn fins and then dive, hover and rise without coaching.
- **Basketball.** Basketball was fun, though neither player had scored yet. **G** felt too far from **WASD**. The [court](../mechanics/afternoon-yard.md) now uses **E** for pickup and the next throw, with left click and **G** still available. Try a set shot, moving layup, jump shot, dunk, alley-oop or three. Check whether both players can make a first basket and tell why it scored.
- **Details to revisit.** Check the missing stair and rail, flickering sign faces, short wave in the grass and straight grid on a curved path. Inspect the ankle gap and puffy swimsuit up close. Capture marks on the repeat.

### 2026-12-17 · Crew movement review · Losing sight of the player at the schoolyard

- **Starting point.** Two connected players at the `schoolyard` checkpoint. Crew 1 kept the initial heading and held **S** to back toward the extinguisher post by the brick building.
- **Observation.** Near x = 21.32, z = 20.45, Crew 1’s regular follow view showed the court, Crew 2 and **Pick up extinguisher**. Crew 1’s own figure was out of view, including during a jump. Only Crew 1’s screen was checked on this first run. Walking away restored the view.
- **Two-player repeat.** At x = 21.05, z = 20.38, the birch between the two extinguishers filled Crew 1’s view. Part of their face appeared at the bottom of the screen. Crew 2’s view stayed on the court. Walking forward toward the court to z = 28.65 brought Crew 1’s full figure back into view.
- **Investigate.** The follow camera may retract too far near the obstacle. Repeat the approach and jump with one player and with two. Check that the local figure stays visible throughout.

### 2026-12-16 · Storylines review · One conversation opens the clearing

- **Starting point.** Automated review of `9f40c0f` with two Chromium sessions at 1280 × 800 on a fresh **Goldfinch** checkpoint. No family participants.
- **Both screens.** Crew 1 chose **Go to → First culvert · Fire Road**, walked forward for 2.4 seconds and stopped facing an empty clearing. Crew 2 pressed **E** to talk to Ines at Seabrook Market. Nell, the cart, planks and loose music appeared for Crew 1.
- **Alternate opening.** In a disposable project, choose **By exploring** and **On report** in [Edit scene](../storylines.md#follow-a-story). Applying the draft left files unchanged. Saving changed only `goldfinch.json`. On a fresh run, Crew 1 saw Nell while Crew 2 stayed at the talk prompt.
- **Node probe.** Browser play stopped at the clearing. With `told = 0` and `free = 60`, neither version showed the cart at market at island time 80. Adding `home = 80` opened only **On report**. Both opened by the following dawn.
- **Concert retest.** The rescue tune could carry into the market. In the passing [two-player host test](../../test/goldfinch-rules.test.mjs), one player freed the cart and the other reported to Ines one second later. With **On report**, the host cleared the tune and crank timers immediately. Both handle prompts were available. Listening in the browser remains open.
- **Phone retest.** At 390 × 844, all three dialogue fields showed their full text, including the route cue. Cancel and Apply remained visible.

### 2026-12-16 · Storylines review · What survives an edit

- **Browser check.** Rename an order and swap the first tractor stops. A grouped save previously restarted the server twice and briefly failed to load a module. After revision, only the board and tour files changed, with one restart. Fresh game imports and the CLI agreed.
- **Agreed pay.** Repricing accepted work could change the payout. Host tests cover acceptance and settlement for [orders](../../test/game-orders.test.mjs) and [ordinary favors](../../test/game-residents.test.mjs). In a separate Chromium check using supplied snapshots, the fish order and its accessible label both showed agreed prices of 19 and 0, and the installed price of 6 for an older record or a reopened board after completion.
- **Study order.** Moving the marsh study ahead of the shoal exposed advice tied to a fixed order. The [study checks](../../test/storyline-resident-gates.test.mjs) put the marsh first and last. Tove should discuss the latest study while both players keep any loans already earned.

### 2026-12-16 · Two ways up from Alder Creek

- **Starting point.** Automated walk, no family participants. Two browser clients joined the summer checkpoint with no save, near dawn at Alder Ford. The guide stayed closed. Each screen led a short leg. A separate two-client host replay followed the known route from east of the ford to the Westfell shelf, switching leaders in the woods.
- **Both screens.** The opening in the rushes pointed out to sea. Facing west, the far bend hid the next destination. At walking height in the afternoon, a striped piece of sail was visible beyond the wheel marks, then a second at the uphill turn. The host replay reached the shelf without jumping in 58 seconds, with at most 2.36 m between the walkers. This checks passage. It cannot tell us whether two people find their own way.
- **Afterwards.** At 18 pins we compared the Observatory’s local samples at dawn, in the afternoon and in rain. Near the ford, the closest tracks included a frog 6 m away and a vole 8 m away. At the quiet turn (−503, 237 to −523, 252) the nearest jay in the new survey went from 18 m to 38 m away, with a woodpecker 33 m from the last pin. Foliage can hide them both. Leave the gap quiet and keep the path and its cloth marks.
- **Driver check.** A separate steering replay drove the pickup and flatbed in each direction from the foot of the fire road around Headwaters and back. Aiming directly at each joining centreline at speed put the flatbed on the shoulder. Rounding the turns and taking them at about 5 m/s kept both vehicle centres within the road for the 2 km circuit. All four climbs and descents worked on foot. The new high road remained above water at the worst sampled flood on day seven.
- **Roadside cleanup.** In two separate browser contexts at the Headwaters checkpoint, each player got a different prompt. We tried simultaneous inputs, then cleared the grate first in a fresh run. The first run exposed a buried grate. Its rim used bare ground while the visible road added 7 cm of gravel. The next run showed the bars and small tracks above the gravel on both screens. Both players saw the same change. A separate host test resumed an unfinished visit solo.
- **Night watch.** Standing in a row let one watcher block the other’s side view. The Westfell checkpoint and Go To deck stops now stagger the crew, and the compass plates sit higher on the rail. In three automated runs we set the starting time and direction for north, west and east. One press of E gave both screens a brief call. Both showed the matching letter and two streaks crossing in opposite directions at 1092 × 660. A separate host test checked that calling again kept the same pair. We haven’t tested whether people can turn to the right window in time.
- **Retest with people.** At the fork let the other player pick which way to go. What did each person call their partner over to see? Could they give directions back without the guide? Try at dusk as well as by day.

### 2026-12-16 · The grassy point between two bays

- **Survey.** In a clear morning preview, sampled 48 land and 48 sea points before placing the rail. One isolated point at −493, 785 had an open grassy bank. Looked at the ground, the water and the view back to the woods. In a separate dive the nearest fish were behind the viewer. Kept the compass control so a quiet frame can be checked in the other direction.
- **Daylight shore survey.** At `d1ecec5`, we used the [whole-coast search](../../test/shell-strand.test.mjs) and grouped the 61 distinct banks by `strandFlock`. For each bank we compared that count with the birds actually present at 10:00, with the simulation clock at 80 seconds and no walkers. All 61 counts matched. We counted 28 empty banks, 13 singles and 20 pairs. Each bank was sampled separately. The game activates only the groups near a visitor.
- **Two screens.** Two automated browsers shared a local summer checkpoint with 60-minute days and saves off. Placed the crew at opposite ends and used the normal controls. One read the rail and freed the little wheel. The other saw the unfinished repair in Walks, freed the big wheel and took the news to Bram. His answer arrived in the shared book. The harbour delivery stayed active.
- **Decision.** Stems hid the picture when the doors slid open. Clear an oval under people’s feet and keep the tall grass round the edges. At the ends of the rail both visitors have a view. A solo visitor can free both wings from the middle and hide the boat behind their own shoulders. The journal now suggests looking in from either end. Give every repair a striped flag. Keep the two voices quiet once the extra push runs down.
- **Retest.** The solo in-app browser walk from the review approach opened both wings and the journal at dawn. A movement replay found a dry route from Lantern Water to that approach in about 541 m at 30 and 60 steps per second. Across the shore, replaying an approaching visitor revealed a pair crossing rocks elsewhere. [The bank and gait checks](../../test/shell-strand.test.mjs) now cover solid props and a fast visitor.
- **Second look.** Eight land views and eight dives exposed a clock mismatch. At one pin the map had just seen a swimmer arrive. The 3D school had already moved for another 80 seconds. The nearest fish was 14.6 m away instead of 1.8 m. [Replaying the visitor](../workbench.md#exploration-survey) brought both groups back into view without changing the number of fish. At other stops a tree can still hide a bird, and the sand shelf can be quiet.
- **Review.** Jumping beside a pair made a bird slide back. The gait replay at 15, 30 and 60 Hz now covers a jump as well as a sprint. With Bram’s first two clues open, the other browser found the rail. The original lines stayed visible with an invitation to ask again. The two wheels had distinct visible labels and screen-reader text. Keyboard navigation updated the survey announcement once at each stop. A person using a screen reader still needs to try it.
- **Next outing.** Try finding the point from the painting and the conversation with the guide closed. We verified the interaction and a local walk in and out. Following the clue across the island still needs a fresh pair of human players.

### 2026-12-16 · Juniper walks · Reading a place together

- **Starting point.** Juniper summer checkpoint. Two separate browser contexts on one machine with saves off, 60-minute days. Automated placement and time changes between stops. Normal interactions within each stop. [Walks for two](../juniper-walks.md#a-walk-someone-remembers) has the route and spoilers.
- **At the shore.** A close view showed a sea star. At normal interaction distance a player could stand in front of it. Earlier art also allowed a skiff to pass through the old posts. Moved the pool, the ledge and the action together. Tested the [hull and both clear passages](../../test/walk-physics.test.mjs). The star now clears the walker’s silhouette. The [paired views](../workbench.md#walk-the-approaches) show the ledge exposed and submerged.
- **Both screens.** The first reader found the watch. The other could see a sketch but could miss what Wren said on the way back. Save the [answer actually heard](../mechanics/field-journal.md#walks) and allow the second reader to open it. Only the visitor gets the brief prompt. Both can add a ribbon. One can hide their job while the other keeps it on screen.
- **At the shelter.** Aiming at the book from beside a bed sometimes offered rest. Reading and resting now have separate targets. [The test](../../test/game-walks.test.mjs) aims from both sides. The first player saw a pending vote. When the second player agreed, both woke to the same sunrise.
- **Retest.** Both browsers finished the route on the game at `445d33c`. With two return conversations open, the fixed header stayed clear of the last lines. Home and End reached both ends with no horizontal scrolling at 320, 360 and 810 px. The separate save tests cover a disk reload. A first visit by a family, spoken feedback with a screen reader and two physical machines remain to be tried.
- **Wayfinding check.** A separate movement replay steered around obstacles at 30 and 60 steps per second. It reached both wooded sites from the upper footbridge and the other six approaches from the fishing dock, Cairn Summit, Juniper Hollow, Fallow Ridge, West Spur and the old Westfell shelter. At West Spur the route followed all three flights down from the deck. Getting to Mountain Camp took about 115 metres on the ground. This checked that a path exists. We still need to see which way a new player goes without help.
- **Tooling.** The handbook checker treated Workbench query parameters as part of the filename and missed an explicit river anchor. Check the path alone and recognise a named HTML anchor outside a fenced example. A negative fixture still rejected a missing file, a missing heading and an example-only anchor.

### 2026-11-24 · Highwood fire road · Trees in the road, sinking feet and torn road edges

- Starting point — The Highwood fire road branch ([PR #291](https://github.com/brylie/mission-island/pull/291)), before the fixes below. A solo playtest of the fire road and its surroundings.
- Both screens — Solo.
- Trees in the road — Trees grew in the fire road near Juniper Hollow. The region scatter never asked the roads where they were. Fixed in PR #291: the northern regions' trees and rocks keep 5.2 m from a formation edge ([graded roads: what failed](../craft/graded-roads.md#what-failed), *Trees in the road*).
- Feet sinking — Feet sank into the ground, sometimes up to the waist. The terrain mesh sampled the ground off the height bake's grid and drew it up to 0.83 m above where players stand. Fixed in PR #291 by drawing Highwood's ground on the bake's own grid ([rendering and detail: what failed](../craft/rendering-and-detail.md#what-failed), *Terrain off the data's grid*).
- Road edges — The trailhead looked torn, the road texture visibly repeated, the junctions didn't look connected, and from the slope below a fill you could see under the road. Fixed in PR #291 by one mesh over every road, a second texture sample and tone noise against the repeat, and cutting the terrain to the road's outline ([graded roads: what failed](../craft/graded-roads.md#what-failed), *Separate pieces* and *Seeing under the road*).
- Rock — The granite's texture showed stitched seams, and outcrop rocks looked boxy. The seams were fixed in [PR #292](https://github.com/brylie/mission-island/pull/292), now merged. Rounder, woolsack-shaped granite is on a branch still to come.
- Culverts — No culverts were visible. They are now drawn in PR #291: headwalls, drop inlets and outlets with riprap ([graded roads: drainage](../craft/graded-roads.md#drainage)).
- Feet on slopes — The player's feet cut into slopes. Foot placement (inverse kinematics) was dropped in favour of the terrain fix above, which puts the drawn ground where the feet stand.
- Decision — Change, as above. Rounder granite is still open.
- Retest — Walk the fire road from the trailhead to Juniper Hollow and back, and look along each junction and from below a fill. Pass: no tree or rock on a road, feet on the ground, no visible seam, gap or underside, and a culvert visible at each hollow. Unverified with other players.

### 2026-11-23 · Highwood review · Labels, the Crew guide and Go to in the backcountry

- Starting point — Agent reviewers checked the Highwood backcountry branch ([PR #197](https://github.com/brylie/mission-island/pull/197)) in the `fire-watch` playtest, solo, using Playtest events. This was a review, not a session with players.
- Island view — The island view framed about 303 m either side of the centre, and the crew tags overlapped the place labels.
- Crew guide — The guide pointed players to the wrong "north end" of the minimap.
- Go to — Go to didn't clear its status after a move, and didn't turn the crewmate toward a hero view's target.
- Decision — Change. Crew tags now stack above place labels and Highwood has region labels. The Crew guide no longer points at the minimap's north end. Go to clears its status when it succeeds, faces a hero view toward its target, shares the respawn reset, and refuses while the crewmate is pushing the barrow. Whether the wider island view frames well at 303 m is still to observe.
- Retest — In `fire-watch`, open the island view and check that no label hides another. Use **Go to** for each hero view and check the facing and that the status clears. Ask a new player to follow the Crew guide's directions. Unverified with players.

### 2026-11-21 · shared journal · Mara’s outing through a host restart

- Starting point — Two isolated Brave sessions joined a disposable disk-backed island save at Mara’s dock. The scripted walkers followed the two routes using normal host movement input. Both read Mara’s clues in the same journal, and her carrot offer stayed available.
- Split visit — Crew 1 reached Shellglass and read the tide staff from the dry rim. Crew 2 read the Juniper cairn and recorded grazing in daylight. On arrival, each landmark received one general journal entry. Inspecting it added a confirmation to the same entry. Both browsers showed seven of eight outing observations and nine global XP before the rain.
- Return — Crew 1 returned to Mara for her acknowledgement and rain clue. Crew 2 walked down to the cairn, returned to the lookout in heavy rain, and recorded a sheltering hare. The rain reading on the saved observation was about 0.875.
- Recovery — Crew 2 reloaded the page. Both journals matched at eight of eight outing observations and ten global XP. The host process then stopped and restarted from the same save file. Both browsers rejoined with the same entries, clue state, observation details, and totals. The global tally includes the Pine forest discovery and the brown hare species entry.
- Capture — Crew 2’s journal after the host restart shows the full outing tally, global XP, and both crew slots connected. [Updated journal screenshot](../images/shared-journal-after-restart.png)
- Retest — Use the two-seat `field-outing` checkpoint to walk the route again. Use a disposable disk-backed save for a process restart. Clue-only navigation by first-time players remains unverified.

### 2026-11-21 · field-outing · A shared journal from the shore to Juniper

- Starting point — Two isolated Brave sessions joined the fresh `field-outing` checkpoint at 07:30. The walkthrough used scripted waypoints with normal host movement input, keyboard **E**, and the live journal buttons. Mara’s written clues contained landmarks and directions.
- Split route — Crew 1 followed the road through Seabrook and entered Shellglass along the Driftwood spur. The foxgloves stood on turf, and the dirt tread faded at the sand beside the wrack. Crew 1 stood on the dry rim to read the staff and record a limpet. Separating the limpet cluster from the staff let each prompt read clearly on approach.
- Juniper — Crew 2 walked the worn track between the cottages, passed the cairn and reached the clover lookout on foot. The approach went around the tree just uphill from the cairn. Crew 2 recorded a grazing hare around 08:44. In an earlier pass, the grazing prompt disappeared before the key press. Slower consumption and faster regrowth gave the final run time to read and record the behavior.
- Both screens — The first visit showed the same seven entries and seven observation XP. Crew 1 returned to Mara, who recognized the first record at Juniper and offered the rain clue. Crew 2 walked back down to the cairn and returned to the lookout during the shower. A sheltering hare earned the eighth record around 10:42, with both journals showing eight records and eight XP after Crew 2 reloaded.
- Capture — Crew 2’s journal after reconnect shows the eight-record tally alongside the two connected crew slots. [Journal screenshot](../images/field-outing-journal.png)
- Retest — Start `field-outing` with two seats. Give two new players only Mara’s clues and observe where they turn or stop. Navigation by first-time players remains unverified. The host test covers duplicate credit, stale observations, older saves and disk restart. [Field outing #51](https://github.com/brylie/mission-island/issues/51)

### 2026-11-21 · ridge-checkout · Pilot swap on Windstone Ridge

- Starting point: the `ridge-checkout` live checkpoint on an in-memory playtest host, two seats, an unqualified crew. A coding agent played both roles. Crew 1 ran in the in-app browser. Crew 2 started in a second browser tab, and a script on the same host took the seat over for the swap. Nobody new to the game took part.
- Moment: Crew 2 pressed **E** at the landing sign. Crew 1 borrowed the wing and flew with no input, then landed in the circle. The roles were then swapped: Crew 2 walked back up, borrowed the returned wing and flew the survey with a left bank followed by a right bank. Crew 2 then took a practice flight and disconnected 2.5 s after launch, 9.6 m up.
- Both screens: the teal meadow mark appeared for both crews and cleared on landing. Crew 1 saw the qualification receipt with "Wing returned to Windstone Ridge". The survey flight recorded the willow 3.5 s after launch and landed at (56.6, 105.4). The rack offered Crew 2 the survey without a checkout, and afterwards a practice flight. When Crew 2 disconnected, Crew 1 saw "Flight interrupted… Wing returned to Windstone Ridge."
- Outcome: Crew 2 rejoined standing at the launch (39.0, 128.0), with no flight in progress. The crew held one qualification and one survey, and the crew bank had not changed.
- Interpretation: the checkout, the shared qualification, the role swap and recovery from a mid-flight disconnect behave the same live as in the host tests. One quirk of the test setup: a browser tab that navigated away kept its seat until the tab was closed, so the takeover script was turned away as a duplicate. This looks like the page staying alive in the browser's back-forward cache. The game wasn't checked further for it.
- Decision: keep. Still untested: the uncoached preflight question with a new pilot, and a walk back after a short landing on purpose. A host restart wasn't tried live because the checkpoint host keeps no save; the disk-restart host test covers it. These stay on the [#52 checklist](https://github.com/brylie/mission-island/issues/52).
- Retest: two people on two devices. Ask the preflight question before the first launch, then swap roles as above.

### 2026-11-21 · ridge-soaring · Thermal chain to Juniper Hollow

- Starting point: the `ridge-soaring` live checkpoint, solo, with the crew qualified and the Mirror Pool survey done, on a dry day at 10:30. A coding agent flew it with a small in-page autopilot that read the game's own snapshots and held the real **A/D/S** keys. Nobody new to the game took part.
- Moment: the pilot launched and circled the Windstone shoulder, climbing from 11 m to 30 m. It then glided to the Fernfall ledges thermal (22 → 27 m), on to the Juniper slope ridge lift (13 → 24 m), and passed over Juniper Hollow.
- Both screens: solo. The HUD showed height, the nearest lift with its bearing and distance, and the next unsurveyed place. It flashed "Mirror Pool spotted from the air" on the way out.
- Outcome: the pilot landed safely at (−45, 72). The receipt read "Aerial survey recorded: Mirror Pool, Fernfall, Juniper Hollow · 3/6 for the crew. Wing returned to Windstone Ridge."
- Interpretation: the lift chain works at play speed and the survey loop reads clearly. While airborne, the "n/6" count includes places spotted on the current flight but not yet recorded. The sighting message says a safe landing is still needed, but a player may read the count as already saved. Hypothesis to check with a person.
- Decision: keep, and observe again with a person. Next questions: can a new pilot find the rising air from the motes and the HUD bearing alone? Does circling with **S** held feel natural? Is a single afternoon long enough to reach Shellglass?
- Retest: on the `ridge-soaring` checkpoint, ask a pilot to survey Juniper Hollow without directions. Record where they first climbed and how long it took.

### 2026-11-21 · village-favors · Bram hidden behind the job board

- Starting point — `village-favors` checkpoint, solo agent session in the browser. 09:30 after the starter shift, carrying two fish and two carrots.
- Moment — Bram's first tally spot was 1.5 m from the job board, on the yard side. From the default camera behind the crew, Bram stood in front of the board, and the board's larger aim target took the reticle every time it crossed him. His label also overlapped the board's.
- Both screens — Solo. A bare **E** opened the board as intended, but there was no way to aim at Bram.
- Outcome — Moved the tally spot 2.5 m east of the board. Both labels now read in full, and a crewmate standing at the board is out of Bram's talking range, so the two never compete.
- Interpretation — A resident's spot needs its own line of sight from where players approach, not just walkable ground.
- Decision — Keep the new spot. The agreement button, the bay and the hand-in all worked from real clicks and **E** presses: staging the crate paid `+5 coins · Stage a load for Bram · Crew bank · Bram trust +1`, and handing Mara two carrots changed her greeting to the tide-pool clue. Aiming was skipped by sending the talk choice over the page's own socket after the camera swung into a wall.
- Retest — Two people at the depot: one aims at Bram from the road while the other stands at the board. Pass: each gets their own prompt without moving.

### 2026-11-21 · materials-checkout · Ferry Approach Edging

- Two isolated Chromium contexts joined the `materials-checkout` checkpoint. The scripted walk followed Meadow Slope Path to the windfall and Beach Trail past Driftwood Beach and Shellglass Tide Pool to the stone. The small branch and loose stone each had a diamond-shaped marker, a name and an **E** prompt. Each crewmate returned one sample and both earned the qualification.
- In both runs, the players split gathering. After the first delivery, the returning crewmate still carried one unit and the Crew guide showed one remaining. Both browsers sent a final **E** command. Each saw one 5-coin award, and only one pocket lost a unit. On the return to the site, the timber rail or the row of stones was visible against the gravel and the label read **Repaired**.
- The host tests cover both timber and stone solo, co-op reconnect after the first section, simultaneous final delivery, and reload from a disk save with the completed edging, one award and both sources still available. The browser walk used scripted directions. Human landmark recognition remains on the [#52 checklist](https://github.com/brylie/mission-island/issues/52).

### 2026-11-21 · wren-swell · Telling Wren the gate swings clear

- Starting point — `wren-swell` checkpoint, a solo agent session in the browser. Wren trusts the crew once, the swollen-gate job is under way, and the toolbox is beside the gate.
- Moment — The crewmate pressed **E** at the gate and saw `The gate catches on its swollen edge`. The mission card switched to the finding. They walked to Wren at the bench and talked; the agent sent the talk choice over the page's socket. The conversation showed a greeting, a remark, advice, Wren's question with the finding in bold, and **Tell Wren it swings clear** beside **Tell Wren it still catches**. Clicked the first.
- Both screens — Solo. Trust went 1 → 0, the job stayed open, the report buttons disappeared until the next swing, and Wren's next greeting named the false report.
- Outcome — Found and fixed three things. The mission card said the toolbox was on the bench while it lay by the gate. Wren's greeting still said the gate "swings like new" while it was swollen. Wren's breach line and the neighbors' gossip both said "this morning" a few minutes after the report.
- Interpretation — The finding beside both answers makes the stakes plain. Hypothesis: a player who didn't do the swing still understands from the bold line what they would be claiming.
- Decision — Keep. Next, test with two people: one swings, the other reports without talking to the first.
- Retest — Two people. Pass: the reporting player can say, before choosing, what the last swing showed, and afterward the swinger can explain what happened from Wren's greeting alone.

### 2026-11-21 · Starter Island crew feedback

The crew reported traversal, flight, fishing, collectable readability, and world art concerns on the `79faeda` build. See the [provisional findings and backlog cross-check](starter-island-follow-up-2026-11-21.md) for the full record and suggested retests.

### 2026-12-15 · Westfell · Two lines through the same gap

- **Start.** Two scripted Chromium profiles in the first morning at home, High and Low graphics, 60-minute day and saving off. A driver and a passenger shared the pickup. No location shortcut on the outward journey.
- **Travel.** About 694 m in 85 s at the wheel, then 358 m on foot with roughly 48 m of climbing and 14 m of descent. Each walker spent about 50 s actually moving along the bends. The script knew the route and stopped to turn, look back and wait for the other walker. These times exclude exploration. Short frame samples by the dip and on the upper trail were about 60 and 58 fps on High and 60 and 60 on Low. They are local spot checks.
- **What got in the way.** The original return view near the water filled with a tree trunk. Checking both the trunk and the finite height of overhanging crowns against the camera arm restored the view of a waiting partner. Identical scripted destinations had also made the crew look like one character. Stagger the legs through the same opening, and use separate starting points for the quick review. Shorten shrubby growth where walkers have worn down the aisle.
- **What changed overnight.** The host credited different people for the two moving pieces. Each could wait for the other on a separate blanket. Two agreements brought evening and then dawn. The picture changed and the pickup bearing worked. Use [the quiet route](../mechanics/ferry-green.md#a-night-beyond-west-track) to repeat this. The return test used **Respawn at home** and walked to Cottage Row. Kit led with Penny. Choosing **Something else…** revealed the two-person memory and the story of the morning birds. It did not retrace the route at night. A fresh family and separate machines remain untested.

- **Camera and sound retest.** The overhang clipped the top of the joined picture at both balance points. Easing the follow camera down sooner kept the mast and pennant clear even with one player close to the forward edge. Two simultaneous game audio captures each contained the final chime and the same five-note answer. At dawn the first scrap of sail was visible along the track, roughly east. Through binoculars the pickup lay further south, at 119° from the review site with the vehicle still in town. Use the line of cloth to find the turns.

## Triage after the session

Give joining failures, lost progress and incorrect bank entries first attention. If a passenger misses a payment, record the two displayed balances before filing. Different balances call for a synchronization or save test. Matching balances and a surprised passenger call for a feedback test. Hear each player’s explanation before sharing the other person’s answer.

Link to an existing issue where its acceptance playtest covers the finding. File a regression against the earlier change if an accepted behavior has broken. For something new, use the [playable change template](../../.github/ISSUE_TEMPLATE/playable-change.md) and the [Starter Island milestone](https://github.com/brylie/mission-island/milestone/4). Use [#49](https://github.com/brylie/mission-island/issues/49) for first-day orientation history, [#50](https://github.com/brylie/mission-island/issues/50) for payout clarity and hauling, and [#52](https://github.com/brylie/mission-island/issues/52) for repair pacing and persistence. Close the loop by recording what the next crew did on the changed build.

### 2026-12-15 · Two bells · program warning on a cold jump

- Two automated Chromium profiles at Lantern Water on a Rose Moon. While moving the first player directly to Library steps with Playtest events, two fresh runs logged 12 WebGL `glGetProgramiv: Program object expected` warnings on a context before arrival. The normal approach on foot from home did not show them.
- Both screens stayed live. Each player called the flock, switched sides and read the resting and release confirmations. The second player eventually crossed by the same shortcut with no further warning.
- Retest the first jump immediately after the second client joins. Four diagnostic runs recording program disposal and polling timing failed to reproduce the warnings. A timing issue while the previous landscape’s programs are compiling is only a hypothesis. Leave this open for a cold transition test on another browser and GPU.
- At the mill the same warning occurred during a direct two-client jump from the cottages to the spring, with 12 messages on one run. A later repeat reached both wheels and used both lenses without these warnings. The jump and concurrent loading remain worth isolating. No loss of the shared sighting or control was observed.
- A cold Chromium launch on the way to **Two Left Boots** produced 24 of the same messages in one context before the first cottage prompt. The two clients went on to play the duet, buy the jersey, jump at the rail and accept an order. Repeating the cold launch and route produced zero such messages. Both passes used the same two 1250 × 810 profiles on one machine. In the repeat, 60 consecutive animation intervals at the stalls averaged 46.3 fps at High and 60.0 at Low. These short foreground samples do not measure worst-case frame times. The intermittent warning still needs a reliable reproduction.

## Through the kelp

**Where the note came from.** Two Chromium profiles on a local save-free host left the cottages and walked to Seabrook and Driftwood. In the first run the hall was empty before Tove came to work. A visit to the teal tea room reached her. One person stayed near Tove while the other found the silver fish off the middle umbrella. Both saw the new page. One came back with kelp, the other showed it to Tove and both gained the fins. They met for a swim. The second pass used an 18-minute day. Aiming at the space between the fish must leave a fresh lens quiet. A genuine glimpse now gives another 570 ms to respond while the same school is in reach. No behaviour box or second copy of the page.

**Changing perspective.** At the separate `kelp` checkpoint two swimmers descended from shore on high and low settings. One watched the other drop between the shafts, swim by and surface. The initial even dither made a net of small dots. Projected filtering removed it. A tag above the surface, contact marks under floating shoes and the sharp sound of repeated kicks prompted separate changes. See [the rendering notes](../craft/rendering-and-detail.md#a-window-through-moving-water). At 1250 × 810 on this machine with both profiles running, 60-frame browser samples were about 42–51 fps on high and 60 on low. These were different views on one system under varying load. They cannot establish a budget for another machine.

**The same crossing from below.** The wave line used to hide a treading swimmer’s entire head. An opening centred on their position brought back the head but lost the ends of the sleeves. The next pass followed the animated face, shoulders and grips. We checked both directions just under the surface, then looked up through the kelp from the next ledge and swam toward the skiff. The partner still becomes difficult to see through the brightest leaves at a distance. In an open patch you can make out the hand movement. Use the high and low settings on different clients for this comparison.

**Controls.** A buoy in hand means a swim back to shore. Both the lens and the host check for free hands. The surface reticle used to suggest a note that the normal swim action could never take. Now it waits for the mask. Movement changes send on the key edges as well as on the heartbeat. The mask names the arrow keys to distinguish looking from swimming.

**Returning.** One profile refreshed with a 3.045 m dive offset while the other stayed connected. Both saw the returning swimmer at the surface at the same horizontal position. The returning player dived again with the same equipment. This was an automated local playthrough. Family comprehension and a two-machine LAN session still need a separate check.

### 2026-12-15 · Two ends of Tove’s story

**Fresh morning.** Automated Chromium with two profiles, a 31-minute game day and the normal cottage start. No position changes by the test menu. Crew 1 went to Seabrook Hall. Crew 2 followed the path to the middle umbrella at Driftwood, used the binoculars on a swimming school and put on the mask in the shallows. Both loans arrived across the island as Crew 1 showed the two pages. This lets separated players help each other. The real reason to meet up came afterwards.

**Different views.** Crew 1 swam out to meet Crew 2. One took gold on top and the other blue from below. Both backed away. Going the wrong way briefly slackened one rope. The other player could finish a drum and the first player kept the progress already made. Both clients’ views of the lifted fish agreed. Crew 1 walked back to the library. Tove named both crew members and each role. The shared bank went from nine to fourteen coins, trust reached three and a second conversation paid nothing. The walker returned to the starting chest at about 10:33 island time. This was a route with pauses to capture and compare views.

**What changed on replay.** On a 60-minute day at **Through the kelp** the players traded roles. The post used to vanish for the diver near the edge of the garden. A longer clear-day sightline keeps the mechanism legible as the line runs out. The gold loop prompt now leaves **Space** and **V** visible, even while holding it. A breaking wave masked the bell on one side of the waterline. The rising float now gives the local surf time to ease. Two Web Audio recordings caught the two taps from above and below. While one person talked to Tove, the other could take the skiff and watch the sail appear on it.

**Skiff alternative.** Crew 2 stopped within two metres of gold and used **E**. The loop sat on the stern cleat, tracking the hull while Crew 1 took blue under the water. By the time the boat coasted to a stop one drum was full and one was just short. One more stroke finished the job. At the stopped boat both players took turns leaving, diving and climbing back aboard. Crew 1 returned to Tove and swam back out. On the way home Crew 2 paddled while Crew 1 held Shift, then they traded roles. Both clients agreed the sail was up on each leg. Both could see the middle umbrella ahead over the bow.

**Limits.** A short two-profile sample after a lift gave 38 and 60 frames per second on High and Low respectively, with different cameras. Another short Low sample in the skiff gave 60. These measure this local browser session, including capture overhead. They do not predict frame rate on a second machine. Routes were driven with knowledge of the approaches. Have a family try finding the float from Tove’s words alone, and tell each other how they decided which way to pull.

### 2026-12-15 · Two faces through the windscreen

- Two automated Chromium profiles on one machine. Fresh **Juniper · First morning at home**, one High, one Low. Keyboard and mouse plus a road-sample steering aid in the test harness. No changes to the players’ saved island. These are engineering checks. A family still needs to judge the fun and wayfinding.
- Tried the flatbed both ways round. Both screens showed the right-hand signal appear and release. In profile it read well. In chase view it first disappeared behind the pillar. Moving the passenger’s weight and reaching through the side opening let the driver see it. Compare again with **At the wheel** in Workbench.
- The crew drove about 694 m from the cottages to the end of the western road in 92 and 89 seconds, with a passenger free to look around. The first run exposed a buried shadow on the higher road and late spray at Alder. The second showed a splash under the entering front wheel and again at the rear. A short 60-frame sample after parking gave 47.6 and 57.3 frames per second on High and Low respectively. It is not a benchmark of the entire journey.
- At Fire Supplies the pickup’s stowed gear hid the boarding hint. The second run showed **E** for a ring buoy on one side, **E** for a throw bag on the other and **F** to board on both. At the tractor one screen showed **F** directly, the other could see both the extinguisher and **F**. Switching a checkpoint can close Options while the test tries to click Done. Wait for the new checkpoint and use the fresh screen.
- Listen near the cab at rest and over the wet strip. In the first mix the loose road sounded like repeated paper taps. Rounded the attacks and brought the clusters closer together. Compare a quieter track to the creek wash. Try the same corner at different speeds with the other player driving. Can the passenger identify the change with the map folded?
- With the cottage tools, walk around the depot on the jetty side. The crates and office block a straight line. The two profiles boarded, stopped offshore and both held **G**. Each reacted to its own line and landed one Channel mackerel. The next two casts cleared together when the crew started rowing.
- The sound study’s road speed starts at zero. Change it before comparing tyres. At 8 m/s and 20% effort the pickup crossed the ford, the flatbed rattled on loose track and the tractor rolled over rain-wet paving. The speed control rounded 7.8 to 8 m/s.
