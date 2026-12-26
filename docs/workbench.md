# Asset Workbench

**Developer guide · Working tool · Last tended 2026-12-26**

Choose **Storylines** in the header to [follow a resident’s work, try a visit and edit dialogue](storylines.md). The [story graph](../workbench.html?view=storylines) opens in its own view. You can also query it from the terminal.

Choose a workspace to narrow the library to one job. Search matches words in subject names, descriptions, groups and workspace names across the whole catalog. Enter opens the first result and Escape clears the search. A subject’s URL works directly, including the original landscape, biome and material bookmarks.

| Workspace | What to inspect or change |
| --- | --- |
| World | Orbit Starter Island, jump to a landmark, place or move draft objects, walk the terrain, compare saved shots, or launch the Saltwind tour. |
| Ecology | [Model and animate animals](#model-and-animate-animals): scrub one behaviour, or let the animal decide while a walker, the hour and the rain change. Compare clover and tussock seeds and growth. Use the Biome Composer for feeding, pursuit, concealment and rain responses. [Run a living habitat](#run-a-living-habitat) on real Highwood ground. |
| Construction | Edit named Starter Island furnishings in place. Review Starter houses and combine Saltwind roof, tower, canopy, width and paint options at their actual addresses. |
| Surfaces | Compare the procedural texture gallery, edit substance-specific finishes, and run [interactive shader studies](shader-studies.md) and [twenty additional studies](more-shader-studies.md) in the studio and on Starter Island. |
| Effects | Audition 52 seeded effects at crew or truck scale. Scrub the burst, adjust the source footprint, or open the Tarnstep and Forest Lookout field setups. Listen to the Starter Island surf, footstep and crate sounds under **Sound**. |
| Characters | [Compare faces and expressions](#compare-crew-portraits). Try a uniform, fabric dye or cap while posing the crew. Rehearse offering, accepting and fulfilling a fish order with a stand-in shopkeeper at Seabrook Market. |
| Vehicles | Inspect exteriors and lights. Compare vehicles on a neutral stage and at their parking or landing sites. |
| Mechanics | Replay a cargo throw, compare fishing strategies, or set the crop stage in the actual field. |

See the [Effects shelf and field checks](effects-workbench.md) for the preview sheet, shared setups, and on/off timing results. To render Workbench views headlessly, draw debug overlays or compare two revisions, see [Iteration tooling](iteration-tooling.md).

## Watch wildlife across Juniper

On the wildlife map, lighter water shows shallows and submerged banks. Darker blue marks deeper channels. The tints describe the floor, independent of whether a school is active.

For a field check, paddle just inside the buoys and note quiet stretches too. At Driftwood, swap beach observer and swimmer. Compare when each of you saw the same shoal scatter and regroup with the track on the map.

Choose **Wildlife map** in the Workbench header or open [the map](../workbench.html?view=wildlife). Drag or use arrow keys to pan. Zoom with the wheel or + and −. Click the land or press Enter to pin the centre. **Fit island** returns to the whole coast. Coordinates are island metres (east, north).

- **Seeded preview** starts with a stationary visitor at Juniper Hollow. Pick a place or use **Random land** to sample the island bounds, rejecting water only. **Random sea** samples ocean inside the skiff boundary, including quiet water. The dotted line follows the playable limit through the 24 coral-coloured buoys. Darker blue shows deeper water. Pinning the sea surveys generated shoal sites within 36 m without waking them. The same seeded tiles occasionally support open-water fish beyond the shallow gardens. Up to two local shoals per visitor are active, shared between nearby visitors. Inspect the pin, then **Move preview walker here** to start a new sample. The camera alone never wakes wildlife. Changing weather or time restarts that sample. The preview runs the game’s animal routines on its short clock, without vehicles in motion, saved events or a second visitor.
- **Live game** reads the current game on the same local host. Open the game separately and start playing. Use localhost or 127.0.0.1 on the host computer. The map uses no crew seat and sends no game controls. It requests a small view about three times a second. Pause freezes this view only. Neither mode edits a save.
- Hollow circles show generated candidates and squares show authored sites. These cover surveyed woodland, possible canopy routes, frog refuges and fixed school origins. The thin gold lines on land show possible mammal runs from shelter to browse. Zoom in to separate these from a moving animal’s trail. An empty path still has worn ground in play. A tree group still needs suitable branch contacts. Roaming coastal schools can appear beyond the marked sites. Out-of-range groups can pause or stop reporting. A gap does not prove absence.
- Solid marks show current reports. Pick a dot or a list row and **Follow** to see a short trail. Numbers group overlapping marks. Each shoal counts once at its centre, with individual fish at close zoom. An arrow on a moving selection shows recent travel. Pale marks remain for up to 15 simulation seconds. **First seen** centres the white marker at the beginning of continuous observation, even after the trail fades. **Home site** centres the known habitat anchor or starting point when available (gold outline). Neither is evidence of a birth. A group returning to range starts a new trail.
- The list and 25 m tally use the nearest fish in each shoal, even if its centre lies beyond the ring. Other reports use the animal’s position. The rings around visitors measure 25 metres. Neither measures line of sight. Try rain near Pinewoods, look at the same place in play and compare what leaves conceal. The view tracks shared woodland, Hollow, pasture, marsh, pier, post and shoal activity. It omits decorative flocks, bats, insects and companions. The static terrain layer shows the shipped landscape. Road and site drafts are outside its scope.

### The high road

The [trail behind Westfell](../workbench.html?view=westfell-slot#landscape) and the [bank above the ford](../workbench.html?view=alder-verge#landscape) show two unoccupied runs at walking height. Find each line on the Wildlife map. Try hiding the lines and following the worn ground with the camera.

In **Pick a place**, choose **Headwaters · storm litter** or **Night watch · the north window**. The link below the picker opens the matching Landscape view. The [night view](../workbench.html?view=westfell-stars#landscape) pauses on the first streak. Press Play to catch its companion or scrub backwards to try the same moment. You can compare the [verge](../workbench.html?view=headwaters-verge#landscape) with the actual bend in the [two live checkpoints](mechanics/fire-watch.md#playtests). The Observatory stays read-only.

### Exploration survey

Open **Exploration survey** in the [wildlife map](../workbench.html?view=wildlife). Use **Fit island** to see all eight numbered pins. Click one or use the arrows. **Sea** visits deeper water inside the buoy line. You can also pin anywhere on the map. In the seeded preview, choose **Move preview walker here** to wake the local groups. Switching pins alone leaves the walker where it was. In **Live game**, the crew decides where to go.

The fan at the field pin points towards the nearest current report in the selected species within 25 m. With **Dive** checked, only fish count for the bearing. With no match it faces north. Pick another direction to see the other side of a bank, then **View from this pin in 3D**. Pause first to compare several headings from one moment. Clear **Dive** to look from above water. During a seeded preview, move the walker to the pin and pause within 96 seconds. Look for **Replays this walker’s visit**. The Landscape tab starts at the same instant, including the response to a swimmer entering the water. A nearby jay can turn the view up into the branches. Try moving the time slider back, then forward. Orbiting leaves the walker still.

When a visit has no deer or shorebirds, pointing the camera at a distant wood or beach keeps it that way. The visitor determines which groups are active. The camera is your listening position, so moving it can bring a bird within earshot. Jumping along the timeline resets the calls and wheel knocks. You won’t hear sounds from the time you skipped. Clear **Replay a survey visit at the focus** to return to the ordinary scenery study.

The status beside the link tells you when you’ll get the light and weather alone. This happens after the replay window, while the walker is elsewhere and in the live view. A new **Move preview walker here** starts a fresh visit. The link carries no live crew positions or history. Next and Previous announce the stop and nearest landmark once. The list of moving animals remains available to read separately.

Each route starts with 48 points from the same seed as the random buttons. Making the routes leaves those buttons’ sequence untouched. The survey skips obstructed land pins and sea points shallower than 1.15 m. It takes the furthest point from a journal landmark, Juniper Hollow, walk or fire lookout, then the next with at least 150 m between pins. Distances are straight across the map. They tell us where to look, never how empty a place is. The numbers can move when the island gains a landmark.

For a fixed comparison, enable **Walks** and select **Wind Runners**. Move the preview walker in morning light. Filter for **Oystercatcher**, pause and face the nearest bird to look down at the [shell strand](field-guide/places/shell-strand.md). Try east to look between the rushes and the first tree trunks. The species filter stays in place as you move the walker or change the light. Choose **All species** to see everything again. Switching between preview and live clears it.

## From the garden to the road

In **Landscape Workbench**, start at x −45, z 16 behind the cottages. Look along the stones, then towards the houses at x −31, z 16. Compare the seed heads, fine grass and flowers at noon and dusk. Compare the near and far sides of the track at Pinewoods around x −30, z 26. The [field survey](design/juniper-stewardship.md#the-old-fields) is part of the production scene.

Open [Flowers close at dusk](http://localhost:5173/workbench.html#closing-flowers) for the larger cups at Windstone. Alternate **Night cups** and **Open meadow**. Look along the tops for the cupped edges, then check from below. The leaves sit below the moving hinges. The game drives the same fold from light and rain.

### From Highwood fire road to Seabrook Market

1. Open [the beds](http://localhost:5173/workbench.html#farm). Change **Crop**, **Growth stage** and **Soil**. Can you tell a young squash from a pea trellis? Compare the dressed and bare soil at the same angle.
2. Compare [odd jobs](http://localhost:5173/workbench.html#farm-jobs) before and after the work. Use **Spot** to see all three places for a job. Then compare each [improvement](http://localhost:5173/workbench.html#farm-works). Can you tell what needs doing without the flag?
3. Select [Clover](http://localhost:5173/workbench.html#farm-clover), [Bramble](http://localhost:5173/workbench.html#farm-bramble), [Poppy](http://localhost:5173/workbench.html#farm-poppy) or [Dot](http://localhost:5173/workbench.html#farm-dot). Change **Activity** through walking, foraging, feeding at the rail and resting. Watch the feet from the side and the feeding height from the front. Each study uses the same model and stride settings as the live field.
4. In [island audio](http://localhost:5173/workbench.html#starter-audio) select **Farm to table** and vary **Farm to table sound**, distance and seed. Compare a feeding call with the pump and the stirring sound. Hold seed **2** while moving the listener from 2 m to 12 m. The readout should keep the same take for that sound. At 19 m it should say **out of earshot**. Confirm the next action is legible with audio muted in the live game.
5. Walk the lane using the [live checkpoints](../CONTRIBUTING.md#run-a-live-playtest-scenario). Start with `farm-hands` for the rail and water pump, `farm-delivery` for the bench and basket or `market-lunch` for the kitchen. Use both seats to check what the second player sees on an already open pantry page.

For repeatable views run `npm run capture -- --preset farm-outbound,farm-turn,farm-arrival,farm-homeward,farm-return-turn,farm-to-town,farm-valley,farm-pasture,farm-lane,farm-flock,farm-shelter,farm-beds,packing-bench,farm-pump,market-court,market-square,seabrook-frontage --mode color`. Use `seabrook-frontage` to check the space between High Street and the beach. Inspect the approaches from the walking camera too. A still study cannot tell you whether the person carrying food can turn the corner.

Try the junction in mist with `npm run capture -- --preset farm-outbound,farm-turn,farm-homeward --hour 18.5 --weather mist --mode color`. Read both destinations when you turn round. For the evening round use `npm run capture -- --preset farm-shelter,packing-bench,market-court --hour 20.5 --weather rain --seed 26 --mode color`. A landscape starts with the animals outside. Seed 26 lets 26 seconds of the [field simulation](../src/simulation/farm-range.ts) elapse so they can walk into the shed. Check the faces at the rail, the mallet at the bench and the pan under the red stripes.

## Returning light

Open [Returning light](http://localhost:5173/workbench.html#returning-light). Compare **Before** with **All five** at zero dawns, then step to the first dawn. Move the brush between **Rose bells** and **Gold cups**. Compare the second dawn with **Leave it**. Watch close to the flowers at 11 in dry weather and turn up rain. The visitor follows the game flower positions. The study has no walkers to startle it.

Set **Middle burns again on day four** and compare dawns two and three. The central stem changes while the outer plants continue growing. Move the focus to any [clearing centre](design/juniper-stewardship.md#plate-4--the-spaces-under-the-trees). The closest site receives the sample history. These controls only change the study. Use the [two-player checkpoint](mechanics/fire-watch.md#playtests) to check movement, reach, shared choices and sound.

## An editing session

Open **Construction → Site furnishings → Seabrook village bench**. Select **On island** and move the bench using east and north offsets in metres. Its inspector, camera controls and geometry check stay available. **Save to landscape draft** applies the edit to Starter Island in this browser’s Workbench. **Inspect this location** returns to the landscape camera at the bench. To undo a published draft placement, reset the subject’s settings and save again. **Export placement JSON** produces coordinates, heading, size and finish suitable for review against the matching entry in `src/worlds/starter/sites.ts`. Collision geometry and the multiplayer map are authored separately.

Changing a setting keeps your orbit and zoom while the subject stays about the same size, as with a new seed. When a setting makes the subject much larger or smaller than the view was framed for, such as another species or a wider comparison, the camera frames the new subject from the same angle. Several small steps in one direction count together. Select **Crew for scale** to stand the game's crew member beside the subject, and read the subject's width × depth × height in metres in the footer beside its triangle count. Landscape and on-island views leave both out. Use **Saved variations** to build a named, browser-local collection for a subject. Each variation restores its controls, viewport and clock. Use **Copy setup link** to share a specific model, context, parameter set, camera, lighting and paused time. Use a LAN address when sharing between computers. Landscape studies and biome recipes retain their specialized formats. The map’s **Save layout** and **Export JSON** manage additional placed objects. Scene drafts and setups run separately from multiplayer saves.

## Place a figure in the landscape

Some views need a person in them: a seat, a cup, a lamp at night. Open [A guest at Tide Tea](../workbench.html?view=tea-room-seated#landscape) for the pose and the room, or [A cup at Tide Tea, up close](../workbench.html?view=tea-room-cup#landscape) to judge how full the cup is. You can also open the [Landscape Workbench](../workbench.html#landscape) and scroll the settings to **Place a figure**. You can check the view without starting a game or finding a second player.

1. Choose **Crew 1** or **Crew 2**, then press **Look at the figure**. A new figure starts in Tide Tea, which may be far from your view.
2. Choose a **height**, short, regular or tall, and a **pose**: standing, walking or seated. **Seated** picks the nearest chair.
3. Choose a **place**. A named chair in Tide Tea or Seabrook School sets the position, facing and seated pose for you. **Map position** uses the X, Z and facing settings. Facing is in degrees clockwise from north, so 90 looks east.
4. In the tea room, choose a **tea** and how much is **left in the cup**. A seated figure has the cup on the table. A standing or walking one carries it on the tray. For a seated figure, **Cup position** set to **At the lips** holds it in the middle of a sip. The steam stops when the cup is empty. Elsewhere the figure has no cup, because in the game a cup never leaves the room.

**Look at the figure** moves the camera in front of it. Beside a wall it goes further round, so it stays in the room. **Stand the figure at the focus** brings it to the point you are looking at, even after you have panned. A setting that would change nothing is greyed out. Change **Island hour** to compare day with lamplight. At dusk a face can be in shadow from the front, so orbit to the lit side. The line at the top of the view names the figure, its place and its cup.

A walking figure steps on the spot. The island clock decides the step, so a paused time and a copied link always show the same one. In bright sun a paused figure squints at once when you turn it. In play this eases in. Someone who changes from sitting to standing appears just behind the chair. Choosing a **Scenic view** clears the figure unless that view has its own. Nothing stops you placing a figure in a wall or in deep water, and it does not swim. A toast, and the movement of a sip, need the game. Props on their own and a second figure are not supported yet.

### The address of a placed figure

**Copy playtest link** and saved shots include the figure. A script can write the same parts by hand after a named view or a full shared view:

| Part | Meaning | Example |
| --- | --- | --- |
| `crew` | Which crew figure, 1 or 2. Always needed. | `crew=1` |
| `height` | `low` (Short), `medium` (Regular, the default) or `tall`. | `height=tall` |
| `seat` | A chair: `tea-1` to `tea-8`, or `school-1` to `school-11`. | `seat=tea-1` |
| `at` | X, Z and an optional facing from 0 to 359 degrees, when there is no `seat`. | `at=49.5,24.4,90` |
| `pose` | `standing` (the default) or `walking`, with `at`. With a `seat` you can leave it out, because the figure always sits. | `pose=walking` |
| `tea` | `heather`, `rosehip`, `mint`, `matcha` or `chai`, and an optional number of sips left, 0 to 3. A new cup has 3. Add `up` for a cup at the lips of a seated figure. Only inside Tide Tea. | `tea=mint,1` or `tea=mint,2,up` |

For example, `workbench.html?view=tea-room-seated&crew=2&seat=tea-1&tea=mint,0#landscape` shows Crew 2 with an empty mint cup. If a part is wrong, nobody is placed and a message over the view says why.

The names after `view=` are the Workbench's own list in [`landscape-views.ts`](../src/workbench/landscape-views.ts). A capture preset opens this way only if it is also in that list. Seat names follow the order of the chairs in each room's plan, so add a new chair at the end or old links will seat people elsewhere.

The parts also work without `view`. The Workbench removes them once it has opened a named view or a saved shot. Code that retires a link must call `clearFigureAddress`, or a reload brings the old figure back.

For pictures, run `npm run capture -- --preset tea-room-seated,tea-room-cup --mode color --hour 22`. A capture preset can place a figure with the same parts, under `placed`. If you write your own script, wait until `#subject-observations` has text and then until the canvas has no `data-land-waiting` attribute. The second check alone passes too early, because the attribute is not there until the page has started. Then check that `<body>` has no `data-figure-error`, which holds the message for a figure that could not be placed. `npm run capture` stops on it, so a mistyped part stops the run.

### Why it matches the game

The [figure preview](../src/workbench/figure-preview.ts) describes one crewmate the way the host would, then hands that to the game's own [crew presentation](../src/crew-presentation.ts). The pose, cup, steam, contact shade and room lamp are the production code, so there is no Workbench copy to fall behind. The game code has two additions. One is a held step, because in play a stride comes from the ground covered and a figure on the spot covers none. The other is a settled face, because squinting eases in over time and a paused view has none. On 25 December 2026 we compared this view with a seated player in the running game, using the same camera at 12:00, 18:30 and 22:00. Pose, cup, lamplight and shade agreed. Small idle movements differ, because they follow the clock.

## Property survey

Open [Landscape Workbench](../workbench.html#landscape) → **Island map → Properties**. Start directly at the [tea room](../workbench.html?property=tea#landscape) or [Island Farm](../workbench.html?property=farm#landscape). Choose a property by name to frame its reference plot and focus the 3D view. Click a nearby plot or use the arrow keys and Enter. Zoom and pan as usual. **Fit plot** returns to the selected site. Switching back to Jump or Place scenery restores the previous map scale. The 3D view stays at the last property. Where plots overlap, click the same spot or press Enter again to step through each one.

- The dashed line compares [master plan dimensions](design/juniper-island.md#property-area-schedule) at the current building or a proposed centre. Thin lines show neighbouring comparisons. Coral marks overlapping claims. Resolve these before committing boundaries. They are study rectangles, not surveyed deeds.
- Cream shows mapped footprints, including the cottages’ open garden floors, the Weather Boat loft deck and the watch stairs. The readout sums footprints clipped to the selected plot. A shop display, unbuilt proposal or separate interior may have no mapped shell here. The footprint cannot measure usable interior floor area. At the tea room, follow the [shop walkthrough](design/juniper-island.md#walk-the-shop-before-settling-its-size) with occupied seats.
- Mint estimates open ground. Disconnected patches all contribute to this estimate. The [survey](../src/workbench/property-survey.ts) samples cell centres at most half a metre apart. It excludes structures, neighbouring claims, entry landings, mapped paths and roads including Wren’s rear detour, solid scenery, water and local grades above a provisional 15%. Dark ground inside the plot is excluded for one of these reasons. It is a result, not missing data. Hatching picks the largest axis-aligned rectangle inside those samples. It is included in the open total. An irregular addition might use other ground. Check seasonal water, vehicle turns, protected habitat, visitors, temporary objects and draft scenery by hand before building.
- **Move trial plot with click or Enter** moves a temporary comparison. For the shared home and possible stables it starts at the last selection because neither site is fixed. Zoom out or pan to another location and click, or move the cursor and press Enter. Clearing the checkbox restores a fixed site or lets you select a neighbour. Compare a home with a large workshop against one with mostly outdoor space. No part of the ground is reserved for mandatory features. At Island Farm, test the working layout and keep room to change it as the farm develops. Survey the game revision that contains the buildings you want to measure.

The map reads [reference sizes](../src/assets/geometry/workbench-properties.ts) and scene geometry. The trial does not edit the island, scene draft or save. Record the revision, X/Z and a screenshot when proposing a site. Update the schedule and size table together when the plan changes. The property survey test checks all rows. The survey runs in a worker so the map stays usable, and quick moves only measure the latest position. It reads each building’s stored width and depth as map directions. That holds for half turns and for square shells. A test fails if a rectangular building is ever turned to face east or west, because its footprint would then need rotating first.

## Design roads

Open **World → Road designer** (`workbench.html#road-designer`) to lay out the island's graded roads. Each road runs through dots on the island map and finds its own height through the terrain: it cuts into rises and fills hollows only where its grade limit needs it. The [forest roads](field-guide/practices/forest-roads.md) entry explains the real-world practice behind it.

**Draw a road.**
- **New road** starts one: click two points on the map. Escape cancels it.
- Click near either end of the selected road to extend it from that end.
- Drag a dot to move it. Drag the small handle in the middle of a stretch to bend that stretch; there are no Bézier handles to manage.
- Double-click a road to add a dot there. **Delete dot** (or Delete with the map focused) removes the selected dot, and Cmd or Ctrl+Z undoes. **Undo** and **Redo** are greyed out when there is nothing to undo or redo.
- Drag empty ground to pan, and scroll to zoom.

**By keyboard.** Choosing roads and dots, suggesting routes, deleting, limits, reordering, undo, panning and zooming all work without a mouse. Placing, moving and bending dots, and New road's two points, still need the pointer, a gap against WCAG 2.1.1 (Keyboard) to be closed ([#283](https://github.com/brylie/mission-island/issues/283)).
- **Road** picks the road, and **Dot** picks one of its dots, listed with how many metres along the road it sits; a zoomed-in map pans to it, and the long section's readout reads the road at that dot. With a dot picked, **Suggest route**, **Delete dot** and **Stretch limit** work. Stretch limit stays greyed out, with a hint beside it, until a dot is picked.
- Tab to the map, then use the arrow keys to pan and + and − to zoom. Delete or Backspace removes the selected dot only while the map has focus, so they never fire from a list or a button.
- The status line at the foot of the panel says what each action did, for example "Deleted dot 14. Ctrl+Z to undo." It stays in view with **Save to source**, however far the panel scrolls.

**Suggest route to next dot** fills in the dots between the selected dot and the next one along a route within the grade limit. It suggests a road a builder would make: straight where a straight road holds the grade, curving only along contours or in switchbacks. Where the slope is too steep to climb across, it turns back on itself in a hairpin of 12 m radius, with at least 24 m of road between hairpins, and never on ground steeper than 50% across. Treat it as a first draft, then drag and bend.

**Read the road.**
- The legend under the map gives the grade colours. Green is easy, under 6%. Yellow is steady. Orange is near the stretch's own limit, in its top fifth, so it starts at 9.6% on a 12% fire road and at 12% on a 15% stretch, so orange always means little room is left on that stretch, whatever the road's kind. Red is over the limit, and is drawn dashed so it reads without colour (WCAG 1.4.1, Use of Color).
- The long section under the map shows natural ground as a brown line and the road as a black one, with cut in orange and fill in blue. The line under it reads the steepest point, or the grade, heights and cut or fill at the spot you hover. That spot shows on the map as a white ring.
- Warnings name what a road builder would query and where: grade over the limit, a bend tighter than the pickup can turn, a crossing of open water, cut or fill deeper than 5 m, and a bank that can't meet the ground even as a rock cut, where the hillside is too steep for the road. Repeats of one kind closer than 25 m count once. The list shows the first 12 along the road, and the summary says "12 shown of 30 problems" when there are more. Activating a warning marks it on the map and the long section, pans the map to it, and says so in the status line.
- **Kind** sets the road's width and limits (fire road or track). **Stretch limit** overrides the grade limit for the stretch after the selected dot, as on the Cairn Summit spur. The last dot sets the stretch before it.

**Junctions and order.** A road whose end dot lies on an earlier road's carriageway joins that road there. A branch must leave at 30° or more: a shallower one slides along inside its host, and a test refuses it, though the designer doesn't warn yet. The roads are graded together, so the branch leaves through a rounded mouth at the other road's height, and the road it joins is left exactly as it was. A branch must come after the road it joins: **Move up** and **Move down** change a road's place in the list. A road that starts on the village's paved roads gets an asphalt apron at its mouth.

**Check it in 3D and save it.**
- **Preview roads in 3D** in the inspector rebuilds the island with the draft's roads cut in. **Hide** folds the designer panel into the top-right corner (the bottom right on a phone), clear of the Island map panel's controls, so you can see the stage.
- The draft is kept in this browser until you save. **Download** saves the layout as JSON. **Discard draft** goes back to the roads in `roads.ts`; it is one more step in the undo history, so Cmd or Ctrl+Z brings the draft back.
- **Save to source** writes the layout to [`src/worlds/starter/layout/roads.ts`](../src/worlds/starter/layout/roads.ts) and nothing else. It works only on the development server, from this computer, and from the Workbench page that server serves.
- The draft remembers which `roads.ts` it started from. If the file has changed since, for example after a pull, the first press of Save says so, and a second press overwrites it. Discard draft starts again from the new roads instead. A draft saved by an older Workbench, before it kept this, warns once on its first save too.
- `roads.ts` feeds the terrain the dev server bakes into its config, so a save restarts the dev server. Crews connected to it drop and can rejoin, because the island is checkpointed. The page reloads, and the status line still shows the save notice.
- Until the roads are baked, the game grades them on load and says so in the console. Run `npm run island:roads`: it bakes the roads' cut and fill, culverts and outline into `src/assets/geometry/road-layer.ts`, then re-plants Highwood clear of them. Commit `roads.ts` with both bakes. You don't need `npm run island:generate`, which also rebuilds the terrain.
- Save checks the draft with the same rules the server uses (`src/road-layout-source.ts`) before it sends it, so a draft the server would refuse says why at once. The server writes `roads.ts` whole or not at all, through a temporary file renamed over it.

## Procedural surfaces

Open **Surfaces → Texture gallery** to compare 54 named materials across **Surface catalog** and **Gameplay surfaces**, or select a family in the Library. Use **Grazing light** to reveal relief, **Overcast** for diffuse light, and **Dusk** to see glow algae emit light. Meadow turf, Path gravel, and Weathered board also have an **On island** view. Both collections include contact sheets and reopenable setups. [Surface catalog](surface-catalog.md) · [Gameplay surfaces](gameplay-surfaces.md)

## Compare an asset with a reference photo

Open **Reference image** beside the subject title. Paste a direct image URL or a Wikimedia Commons **File:** page, add a **Photo description** of the detail you want to compare, then choose **Load image**. The description is optional and supplies the image’s alternative text. **Search Wikimedia Commons** opens a search for the current asset. For a Commons file page, **File & license** opens the original credit and licensing information. You can orbit, animate, or change the model while the photograph stays in place.

Scroll or pinch over the photo to zoom toward a detail, then drag to pan. The **+** and **−** buttons zoom around the center. Use the four **Pan** buttons to explore the enlarged photo one step at a time. You can also Tab to the photo and press **+** or **−** to zoom, the **arrow keys** to pan, and **Home** to fit. The model camera stays in place. Press **Escape** inside the pane to return to the **Reference image** button.

The Workbench remembers the reference and its framing per asset in this browser. Hide it with **Reference image**, or select **Remove** to forget it. **Copy setup link** includes the visible photo crop alongside the camera and asset settings so a teammate can open the comparison on another computer.

For the player model, open **Wardrobe → Crew character → Compare turnaround**, or use the [crew fitting shortcut](http://localhost:5173/workbench.html#crew?fitting=turnaround) on the default development port. **Front**, **Side** and **Back** frame the corresponding figure in the concept sheet and turn the model to match. Each starts with the same bareheaded courier in daylight. You can then orbit, try another outfit or scrub a pose beside the drawing. Under **Zoom and pan**, choose **Fit** to see the full sheet. Use **Copy setup link** after making adjustments to share that exact view.

Choose **In conversation** and use **Look to one side (rad)** to check the eyelids, pupils and chin from both sides. **Haul Goldfinch** rehearses the loaded walk. **Resident routines** has its own **In conversation** switch. Try Kit at 11 in the morning. Pause near 0.93 seconds for a look at the ink. Change to a shop top on the crew mannequin and check the sleeve through a full bend.

In the crew inspector, **Outfit preset** previews a complete uniform. Picking a shirt, swimsuit, hat, trousers, or shoes switches a work uniform to everyday clothes so the piece is visible. The inspector shows **Default** for slots supplied by a uniform and restores your everyday selections when you return to everyday clothes. Picking trousers replaces a swimsuit with the default shirt. **Show cap** controls visibility, and selecting a specific cap turns it back on. Turn off **Use custom shirt and cap dye** to compare the stock colors.

### Prepare a comparison link from the command line

Choose the asset in the Library and use its address or **Copy setup link** to include the model camera and settings. The asset ID follows the first `#` (for example, `clover`). Find a Commons file page showing the feature you want to study and check the credit and license on that page. From the checkout, run the following with the host and port your reviewer can reach.

```sh
npm run --silent workbench:reference -- \
  'http://localhost:5173/workbench.html#clover' \
  'https://commons.wikimedia.org/wiki/File:White_clover.jpg' \
  --crop '2.25,0.31626,0.56572' \
  --description 'White clover flower head with many small florets.'
```

The command writes one URL to standard output and exits nonzero for invalid input. Omit `--crop` to show the whole photo. The three numbers are magnification (above 1 through 8) and the focal point measured from the left and top of the full image (0 through 1). The visible edges depend on the reviewer’s pane size. For a link assembled directly, use `URLSearchParams` in the **fragment** for `ref`, optional `crop`, and optional `refAlt` (up to 300 characters). Keep existing setup and recipe parameters. [Clover reference and license](https://commons.wikimedia.org/wiki/File:White_clover.jpg)

To verify a handoff, open its link in a fresh browser profile. Check the subject title, the photo’s accessible description and magnification, and the source link. Pan the photo and confirm the model camera stays put.

## Walk the approaches

Open [Juniper wildlife](../workbench.html?view=wildlife), then check **Walks**. The map draws nine gold diamonds at the sites and adds a Walks group to the place menu. Select a place to move the observation pin and zoom in. Habitat and Trails still work independently. This layer starts off so you can sample wildlife without the markers.

Choose **See … in 3D** below the pin to open a Landscape view in another tab. The map stays put. Each view is also in the **Scenic view** menu under **Walk ·**. [Singing Stones](../workbench.html?view=walk-stones#landscape) uses the same gusts, strips of sail and sound recipe as the game. Choose **Listen here** and press **Play** to hear the next gust. In the [Moon Garden](../workbench.html?view=walk-garden#landscape), change the hour to see the flowers fold. At [Tide Window](../workbench.html?view=walk-arch#landscape), the readout shows the phase and percentage of the Shellglass cycle. Choose [Tide Window · High water](../workbench.html?view=tide-window-high#landscape) to compare the same light and camera half a cycle later. The preview runs apart from the crew’s journal.

In [Wind Runners](../workbench.html?view=walk-birds#landscape) rewind to 0 s. The two green cords hold the wheels still. Choose **Listen here** and press **Play**. At 2 s the big wheel starts, at 6 s the little one joins in. Compare the flags as the picture opens. Scrub back to see the cords again. In the actual game either hand can go first and a repair lasts.

In a local playtest, choose the matching **Walk ·** entry in Options to stand a few paces away, facing the site. [Field checks and locations](juniper-walks.md) include spoilers.

## Look under the Westfell shelf

Open [Westfell · the night sail](../workbench.html#west-fold) and turn off the grid to see the ground. On **Loose**, move Amber rocker through zero. Leave that one still and move Green rocker. Compare the loose shadow, **Crossing** and **Next morning**. The print state is independent of the hour here. Set an early hour for morning colour, or try the same placement in rain at 22. The study passes a pair of offsets and a sample history to the production renderer. The game uses [foot positions, settling time and the next dawn](mechanics/ferry-green.md#how-the-night-sail-works) to reach those states. Use two game clients to check consent, the sounds heard from either end of the boards, camera clearance and the walk home.

## Audition island sound

Open [Juniper Island sound](../workbench.html#starter-audio) under **Effects → Sound**. Choose a **Sound layer**, then **Play** for one cue or **Repeat** to keep it going at the chosen pace. **Stop** ends playback. The first click in a fresh tab starts audio. Each layer has its own controls:

- **Farm to table** pairs a job or animal call with one of four production takes. Choose **Water pump** and seed **2**. Keep the same seed as you change distance from 2 m to 12 m and 19 m. The take stays fixed through **Play** and **Repeat**. Beyond 18 m the source falls silent. See [Sound from yard to market](craft/farm-sound.md).
- **Surf** has breaker strength and spacing.
- **Footsteps:** surface (gravel, sand, dock boards, pavement, grass, leaf litter, shallow water or bare earth), **Soaked ground**, and walking pace.
- **Crate impact:** drop strength and receiving surface.
- Try **Headwaters · lift leaves**, **roll branch** and **branch landing** at a distance of 3 m. Listen for little ticks from the iron under the leaves, the scuff on the gravel and a lower thud on the bank. Repeat a solo Headwaters sound to hear three variations in turn. At 14 m the close sounds fall silent. The [game](mechanics/fire-watch.md) times the landing to the end of the roll.

**Seed** picks related variations. **Listener distance** places the source ahead and to the right of the listener. Clear **Spatial audition** for an unspatialised baseline at the recipe's own level. Clear **Solo layer** to combine surf and footsteps with the selected farm or Headwaters sound, or with the crate. The observations line shows the audio state, the active layer, the last cue and the voice count, so you can inspect a muted session. **Copy setup link** keeps the seed, distance and recipe settings, and the game uses the same recipes from `src/audio/recipes.ts`.

Open **Effects → Sound → Island sound families** for the continuous and wildlife sounds. Choose a **Sound family**, then **Play**, **Repeat** or **Stop**:

- **Road engines** lets you choose the flatbed, rescue pickup or tractor under **Vehicle**. Try **Wheel contact** on paving, loose track, rain on paving and a stream crossing with some road speed. Compare **Engine running**, **Road speed**, **Engine effort** and **Idle roughness**. Turn on **Override idle roughness** to replace the vehicle’s own setting with the slider value. Press **Play** again to hear the new roughness from the start. Effort is heard as the pull that would produce it, so you can compare a straining engine with plain speed at the same road speed.
- **Wind and canopy:** **Gust strength**, or **Follow island gusts** to hear the same envelope that lifts the windblown leaves, plus **Exposure** and a broadleaf or conifer **Canopy** at the listening distance.
- **Plant and bark contact:** the **Plant** (juniper fern, Mirror Pool rushes, Driftwood marram or tree bark) and **Contact speed**.
- **Island calls and music** plays gull calls and wings, songbird phrases, jay, woodpecker, frog, the clock, the two pianos, the ferry bell and the three loft cues. Compare the rope pitches and the answering phrase. In **Site furnishings → The Weather Boat** set the two line heights independently and try the catches and flag dyes.

Recipe tuning lives in `src/assets/audio/`, one file per family.

## Who is at the wheel?

In **Starter vehicles** choose the flatbed, Fire and Rescue pickup or compact tractor. Change **At the wheel** from **Empty** to **Driving solo**. In the two cabs compare **Riding together** with **Passenger waving**. Turn the steering and orbit down to the fingers. Try the flatbed with a load and check the gesture from behind the repaired board. The front and rear panes stay glazed and the side windows are open. Compare [a real outing](mechanics/learner-driving.md#from-the-passenger-seat) after changing a pose or a sightline.

## Adding a subject

1. Register an `Entry` from `src/workbench/subject.ts` in an appropriate study module. Give it a stable ID, a library group and the path to its source. Group membership determines its workspace.
2. Use the same model factory, shader, recipe, and attachment data that the game uses. Let the study supply its own camera, initial state, and replay timing. Identify any stand-ins for scenery or interactions that the game has yet to implement. Use live controls for pose and placement and commit geometry changes when the control is released.
3. For a timed subject, implement scrubbing and paused frames. For interactive trials, expose actions with their availability and use the observation panel for quantities or outcomes a designer would otherwise have to guess.
4. Supply a field site when the subject has a meaningful setting. Render the subject at its production placement and omit the original instance if the study supplies a controlled version. Check contact points, poses, and clearances in both settings.
5. Exercise a shared setup in a fresh browser tab. Verify that settings, time, camera and site survive, and that the trial leaves live saves untouched.

## Scope of the trials

The cargo trial steps the actual Cannon simulation at the server’s fixed rate. The fishing trial uses the server’s cast validation, bite probability and fight rules. It guarantees a bite after a valid cast so reeling strategies can be compared. The farm preview exposes crop states. The **Resident routines** study reads each resident's real schedule and conversation. Choose a resident and an hour, then set the crew's trust, the resident's standing, the favor's state and the rain to hear what they would say. Change the remark seed to hear other small talk that fits the same moment. On the island, the stage moves to where that resident is at that hour.

Further work can add collision updates for edited scenery and a versioned catalog of approved material and building recipes. Each can use the existing subject, field site and setup-link conventions.

## Compare Highwood tree species

Open **Ecology → Plants → Highwood species** to review the procedural trees, shrubs and deadwood used in the Highwood backcountry. Choose a **Species**, an **Age** (young, mature or old), an **Exposure** and a **Detail tier**. Exposed forms lean and stream toward +x, as though the wind blows from −x. **First seed** and **Seeds side by side** set the seeds the study shows.

**Compare** changes what stands in the row:

- **Several seeds** checks that seeds look like one species without looking like copies.
- **Several seeds, young and mature** shows the same seeds at two ages.
- **Every age, sheltered and exposed** shows one seed at all three ages, each sheltered and exposed.
- **Near beside far** pairs each seed's near model with its distant silhouette.
- **Tier switch by camera distance** stands both tiers on one spot and shows whichever **Tier switch distance** calls for. Zoom out past the switch to judge the change.
- **Every species** shows every species in one row.

Use **Wind in the leaves** to adjust the wind strength on a single study. Run time to see the bent shoots flutter. Set strength to zero for a shape comparison. The unlit silhouette holds the resting shape. In the landscape the island wind sets direction and strength. See [how the plates work](craft/procedural-flora.md#from-branch-to-spray).

**Leaf PNG** and **Bark PNG** save the two 1,024 pixel square texture sheets locally. **Selected tree JSON** describes the single species, age, exposure, seed and tier in the settings, even if a comparison shows several plants. It records the project, source licence, generator, metres, coordinate system, material roles and alpha cutoff. Press Enter to save a file and Tab to move to the next export. Copy the study link separately if you want to recall the camera and lighting.

For a reproducible tree, keep the JSON beside the matching source revision and maps. Pass its `recipe` to `generateTreeGeometry` in `src/assets/trees/tree-geometry.ts` in that revision, for example in a Node script with TypeScript stripping. The result has bark and foliage arrays of positions, normals, UVs, colours and triangle indices. Use the top of the PNG for v=0. Leaf alpha cuts the openings. The fourth vertex channel is a **wind weight**. Treating it as opacity would make the trunk disappear at the ground. The two sheets cover living trees. Shrub stems and deadwood still use the standard bark recipe. Export is local. It omits reference photographs, saves and player information. This recipe requires the generator and does not embed a 3D model.

**Look** switches between colour, a greyscale value check and flat black silhouettes against a pale sky. Use **Front** for silhouettes, and **Overcast** to check that the crowns still read without direct sun. The observations line lists the triangles in each tier against the budget, and the first template's trunk radius and height.

[Highwood species references](highwood-species.md) opens each species beside a licensed reference photograph. The generator lives in `src/assets/trees/`. Its species tables are in `src/assets/geometry/tree-species.ts` and `shrub-species.ts`. `buildTreeTemplate` bakes one species, age, exposure and seed into a trunk mesh and a crown mesh, ready for thin instancing.

## Model and animate animals

In **Ecology → Animals → Roe deer**, choose **Watch, browse and look up**. Watch from the side with **Show joints** off, then on. The **Scripted browse** readout follows the movement. In each six-second loop the buck starts lowering its head at one second and lifts again at four. Look for a steady shoulder width, a head that leads the motion and hooves that stay on their marks. This uses the [same bend and contact solver](craft/animal-kit.md#when-a-fixed-bone-still-looks-longer) on a flat stage. In **Live** the animal chooses its next state.

Use **Props → Home chest** for the cottage badge, letter and lid angle. Try **Starter buildings → Island houses** to compare [the two layers in each sash](walking-home.md#try-changing-it) in daylight and lamplight. Try the same angle in Landscape for a walk home after dusk.

In [A reader at the desk](returns-desk.md#look-again), change street activity before following either bird. Try a quiet visit and a busy counter, then use **Listen here** to compare slate, wood and paper. The simulation owns the choice to call. Jumping in the timeline primes the contact history silently, so skipping a hop does not invent a landing.

In [Spring above the mill](spring-above-the-mill.md#compare-two-returns), compare the dry bank with the return of a crested tit. Use the same channel controls, host flight and two landing surfaces that the crew sees. Choose a bank and a weather setting. Switch to **Follow** and rewind to compare the two routes.

Compare [Bark and bough](bark-and-bough.md) with **Woodland listening places**. Watch a bill reach the wood in isolation, then follow that bird from the base of a real tree to its next perch. See how the white spots and blue bars stay with a wing as it opens. The quick study uses a simple support. The woodland view samples the bark of each planted tree. Its Follow camera uses the rendered body position between simulation updates, including in flight.

In **World → Two bells meadow**, [follow the lamb](two-bells-meadow.md#compare-two-returns) or step back to see the next patch of grass grow in.

**[Harbor gull landing](harbor-gull-landings.md)** lets you compare the same bird in the air and resting on wood. Change **Bird**, then **Circuit** to compare a quiet departure with a footfall two seconds into the scene. The landscape shot **Harbor gulls at the pilings** shows five individual visits at once and positions the sounds at each post or in flight.

Open **Ecology → Animals** and choose **Roe deer**, **Capercaillie**, **Red squirrel**, **Mountain hare**, **Red fox**, **Pine marten**, **Common frog**, **Crested tit**, **Otter**, **Common lizard**, **Meadow pipit**, **Bank vole**, **Whinchat**, **Tawny owl** or **Pearl-bordered fritillary**. Each is built by the [animal kit](craft/animal-kit.md) from a model file and a behaviour file, and its [field guide entry](field-guide/highwood-animals.md) says what the real animal does. The hare and fox are the same bodies that live in Juniper Hollow.

**Behaviour** chooses what the study plays:

- **A named behaviour**, such as *Walking* or *Grazing*, loops that one clip so you can scrub it. With **Keep the animal centred** on, the animal stays in the middle while the ground marks slide under it at its travel speed. Choose **Side** and step frame by frame: a foot that is down should stay on one mark.
- The view leaves room above the animal for its highest clip, so the capercaillie, the crested tit and the meadow pipit stay in the frame when they fly. A small animal that flies well above its own length, the pearl-bordered fritillary, is framed by its flight height instead of its body length.
- **Live: let it decide** runs the animal's own behaviour. It picks what to do next from its seed, and reacts to the three settings below.

| Setting | What it does in Live |
| --- | --- |
| **Walker distance** | Stands a walker that far to the animal's side. At 60 nobody is near. Bring it in to see the animal turn alert, and closer to see it flee. The nearest setting is 1 m, close enough to put up the fritillary. |
| **Time of day** | Dawn, noon, dusk or night. Only day against night matters so far, and dawn and dusk count as day. Day-active animals rest in the dark. The pine marten, the otter, the tawny owl and the common frog are the other way round: choose **Night** to see them up and about, or raise the rain to bring the frog out by day. The bank vole is out at any hour. |
| **Rain** | Above 70%, most animals take shelter. The common lizard hides above 30% and the pearl-bordered fritillary shuts its wings above 20%. The otter and the tawny owl take no notice of rain at all. |
| **Behaviour seed** | A different run of choices. The same seed gives the same run as long as the walker, hour and rain stay as they were from the start. Changing one of them part-way alters the animal's later choices, and a setup link keeps only the final settings and the paused time, so its replay can differ from what you were watching. |
| **Keep the animal centred** | On, the ground and the walker move past the animal. Off, the animal moves across the stage. |

The observations line reads, in order: the behaviour and how long it has lasted, with what set it off; the travel speed; what it may do next; and what it would react to.

For a close movement study, choose **Red fox**, follow it as it trots, then try **Curled up** and look over the shoulder at the tip of the brush. Compare the feeding hare, then orbit the roe deer at the height of its knees. One forefoot should lead while it feeds. Pause at toe-off and compare both sides. The studio floor meets the soles at zero and the animal studies use a smaller shadow bias to keep the feet attached to their shadows. Use a forest visit to check the actual slope. See [the coat and leg recipes](craft/animal-kit.md#one-skin-over-many-joints).

**Show joints** marks every pivot, drawn over the body. Use it with the kit's notes on [which way a leg bends](craft/animal-kit.md#the-model-joints-and-shapes).

**Show side-profile photo** and **Show behaviour photo** open a licensed Wikimedia Commons photograph in the [reference pane](#compare-an-asset-with-a-reference-photo). Choose **Side** and compare proportions first: leg length against body depth, where the leg joints sit, and how the neck and tail are carried. The photos, with licence and author, are in `src/assets/geometry/animal-references.ts`.

**On island** stands the animal at a Highwood spot that the island's habitat model counts as its most typical habitat (heath for the lizard and pipit, wet ground for the otter and frog, bracken for the whinchat, fritillary and vole, birch for the owl), to judge its size and colour among real trees. It stands on a flat patch there and does not follow the ground. **Crew for scale** adds a crew member in the studio.

Scrubbing backward in Live replays the run from the start with the current settings, so a paused frame is always reproducible. To add an animal, follow [the kit's steps](craft/animal-kit.md#add-an-animal).

## Run a living habitat

Open **Ecology → Habitats → Living habitat sandbox**. It runs a 96 m square of real Highwood ground as a [living habitat](design/living-habitats.md): food grows and is eaten, and bank voles, a tawny owl and pearl-bordered fritillaries feed, hide, hunt, arrive and move on. Nothing is placed by hand. The seed puts each animal down where the ground suits it, and after that each one decides for itself. Choose **On island** to see it among the trees, following the terrain; in **Studio** the patch is laid flat as a map and the coloured tiles are the ground.

A day lasts 480 seconds at **Real time**. The sky follows the patch's own clock.

| Setting | What it does |
| --- | --- |
| **Ground** | Which piece of Highwood to run: the bracken slope above Alder Creek, Birch Flats, Pine Draw, the heath on Fallow Ridge, or the wet woodland above West Cove. Restarts the patch. |
| **Seed** | A different start: different animals in different places. The same seed with the same settings gives the same run. Restarts the patch. |
| **Speed** | Paused, real time, or 8, 60 or 240 times faster. Use 60× or more to watch numbers change over days. |
| **Hour** | Follow the day, or hold it at dawn, noon, dusk or night. Hold **night** to watch the owl hunt; hold **noon** to watch butterflies and resting owls. Dawn and dusk count as day, as they do in the animal kit. |
| **Weather** | The island's weather (showers two days in three), always dry, or heavy rain. In heavy rain the voles make for cover and the butterflies shut their wings. The owl takes no notice of rain, as in its own study, but it hears much less through it, so it catches little. |
| **Walker** | Nobody, a walker who circles the patch, or one who stands in the middle. Animals near the walker stop or flee, at the distances their kit studies use. An animal watching a walker who keeps their distance settles after a few seconds and ignores them for a while, so the standing walker soon stops holding them alert. |
| **A hunt ends in** | A catch or an escape, or always an escape. With catches off the owl is taken to feed beyond the patch. The game keeps catches ([decided](design/living-habitats.md#decisions-for-a-person)); this setting stays for comparison. |
| **Colour the ground by** | Habitat; ground cover; canopy; soil water; the seed or nectar left in each cell as a share of what that cell can hold, which changes as you watch; or how well the ground suits each animal. **Nothing** hides the tiles. The readout names the habitat colours; every other view runs from dark (none) to bright (most). |
| **Camera follows** | The whole patch, or the first vole, owl or fritillary, close up. |
| **Pin each animal** | A pin over each animal, so a 10 cm vole can be found. Shape and colour both tell the species: a cyan ball for a vole, a white block for the owl, a pink diamond for a fritillary. Each head has a dark rim, so the white block still shows on pale ground. The head turns red and grows while an animal is hunting or fleeing. Pins draw over the trees and keep the same size on screen at any zoom. |
| **Soil water shift**, **Wind exposure shift**, **Canopy gaps shift** | Edits to the ground. Each shifts one driver across the whole patch before the habitats are worked out, then restarts it. Raise soil water and bracken retreats, and on low ground wet woodland spreads (it never forms above about 18 m, so the bracken slope stays dry woodland); raise exposure and heath takes over; open the canopy and pinewood becomes edge. The animals that are put down change with the habitats. |

The readout gives the day and hour, how many of each animal are on the patch out of how many it could carry, what they are doing, how much food is left, and a tally of catches, near misses, births, arrivals and departures. When the camera follows an animal, a line gives what it is doing and why, its energy, and the habitat and cover where it stands. The last two lines say what the ground colours and the pin shapes mean.

Things to try:

- Hold **night**, follow the owl, and set 8×. It listens, changes perch, flies at a vole it hears, and either catches it or loses it in cover.
- Colour the ground by **seeds** at 60× and watch the cells around the voles darken and recover.
- Set canopy gaps to +0.4 and compare how many fritillaries the patch carries.
- Run two seeds side by side in two tabs. The animals start in different places and the days go differently.

Then use the island overlays `highwood-cover`, `highwood-canopy`, `highwood-soil-water` and `highwood-suits-…` to see the same layers across the whole of Highwood ([iteration tooling](iteration-tooling.md)).

What it does not do yet: it is not in the game, it runs three species, the owl has no perch to sit on, and edits apply to the whole patch and are not saved. See [what the model gets wrong](design/living-habitats.md#what-the-model-gets-wrong).

## Walk the coastal meadow

Open **Ecology → Biome Composer**, select **Coastal meadow** and choose **Apply**. The crew member starts at the edge of a 16 m clearing with 12 foxgloves and five oystercatchers. Click or Tab to the viewport and hold **W/A/S/D** to walk relative to the camera. Drag to orbit and scroll to change distance. Clear **Walk the clearing** to return to the overview.

Move toward the birds and watch the wary count rise as they stop probing and walk away. Change **Foxglove stems** (0–32) and **Oystercatchers** (0–12) separately. The seed keeps plant and bird starting locations comparable across counts. A population edit rebuilds the habitat and keeps the walker's position. **Copy recipe link** and **Export JSON** include both counts.

![Third-person walk between foxglove patches with oystercatchers ahead and the live frame-time readout.](images/coastal-meadow-walk.jpg)

For a laptop performance check, hold the same view for a few seconds each at 0/0, 12/5 and 32/12. **Field observations** shows the observed frame rate, milliseconds per frame and active meshes. Record the viewport size and browser with the readings. Repeat while walking through the densest patch to check for stutter during movement.

## Scout Windstone Ridge

Run `npm run dev` and open [Windstone Ridge glider scout](http://localhost:5173/workbench.html#ridge-glider-scout?stage=island). Choose the landing circle or the willow to see a direct line of blue orbs to that destination. Focus the viewport and press **E** to launch, **A/D** to bank and turn, **W** to lower the nose, and **S** to pull up. Drag to orbit, or press **C** to switch between the close and island views. After touchdown, walk uphill to the windsock with **WASD**. Press **R** to reset the scout.

The current course starts at (39, 128) on the south shoulder, about 34 m from and 13 m above the meadow at (61, 102). The return route bends via (48, 116). The original candidate at (38, 132) clips the lichen rocks once the wing and rock geometry are included. The Workbench trial uses these provisional positions and a fixed wind. The [Starter Island manual checklist](https://github.com/brylie/mission-island/issues/52) covers the future two-player outing.

## Fish schooling trial

In **Ecology → Biome Composer**, choose **Open fish schooling trial**. Six fish cruise in an isolated pool. Watch the default crossing, then choose **Wading player** or **Paddled skiff** and replay the same seed. A click on the water redirects the actor. With the canvas focused, tap **W/A/S/D** to direct it two metres relative to the current view. Press **Space** to pause or resume.

**Randomize school** starts a fresh encounter with a different shoal shape, heading and set of individual speeds. For a controlled comparison, enter seed **125**, select the skiff, and watch the default crossing. Pause at 25 seconds and toggle **Nudge fish 1 east by 5 cm**. Only that initial position changes. Look for differences downstream in who scatters or takes the lead. The setup link retains the nudge as well as the seed.

Each follower sees the leader's recent path with its own short delay. Seeded, mean-reverting Brownian noise gently varies each fish's direction. A fish can bank more sharply while startled. Its body turns with its direction of travel, including when it slows to regroup.

Approach one flank, then move away. Watch which fish turn first, follow their trails, and look for the gold ring around the fish they regroup on. Make a second pass from the opposite side. Rewind to replay your recorded route; steering after a rewind replaces subsequent moves. **Copy setup link** includes the route, actor, seed, view and timeline position. **Reset** restores the default crossing. The [Driftwood field playtest](https://github.com/brylie/mission-island/issues/68) follows this Composer trial.

### Travelling shoals

Open **Ecology → Habitats → Travelling shoals** (`workbench.html#shelf-survey`). Try **Next shelf** twice at the default survey seed 96520. You are over the sea outside the mouth of Alder Creek. Play through the fourth second, then pause and go back. Turn **Swimmer at 4 s** off for the same fish without the encounter. The disturbance is a simulated approach at the centre, with no swimmer model. The six individual responses, local depth checks, regrouping and fish models are the ones used by the game. Turn **Camera follows fish** off to pan freely or watch the group leave a square. The grid doesn't confine them.

**Survey mouths** looks at terminal stream reaches and compares the seabed at several distances and angles. Change **Survey seed** or **Wild site density** to roll different sites. **Next shelf** steps through the accepted sites in order. Density zero leaves none. The readout shows the depth, fraction of wet probes, fraction near shallower water and a combined fit. The latter is a design weight. A flat shelf with turning room and a shallow edge can score well. It is not a prediction of fish numbers. **Place at centre** lets you try a location directly. Land, a pond above sea level and water beyond the offshore boundary give no school.

**Export shoal recipe** downloads JSON in game metres. The file names the project, source licence, axes, version and [placement table](../src/worlds/starter/layout/wildlife.ts). For a source change, copy the authored `recipe` into `placedShoals`, or replace the survey seed and density in `shoalSurvey`. Keep the older radial sites and check the shore in play. The preview section records the motion seed and experiment. The game has its own motion seed for each session. Export does not write into a running island. See [the field survey](design/juniper-stewardship.md) and [living habitats](design/living-habitats.md#tidal-shelves).

### Two-player Driftwood field trial

Open the same Juniper Island game address on both computers. Walk to Driftwood Beach in daylight. One player stands on the sand beside the middle parasol and looks out over the wet sand toward the school. The other approaches one flank through the shallows, pauses, then backs away. Have the observer point out the first fish to turn and where the group reforms before comparing what each person saw.

Repeat with one player paddling the skiff from the small fishing dock along the southern shoreline. Cross the school, carry on past it, and give the fish room to settle. Try approaching from opposite sides on foot, then refreshing one browser while the other keeps watching. Look for fish showing through the hull, disappearing against the sand, or popping above the foam as the camera moves.

The host advances six fish at 30 steps per second and broadcasts their positions, headings, startle states and regroup leader together. A reconnect picks up the current encounter. For a repeatable solo inspection, focus the Landscape Workbench near **X 33.4 m, Z −42.9 m**. It runs an undisturbed school from a fixed seed. Pan a paused view to Alder at **X −434 m, Z 211 m**. The first visible frame catches each nearby school up to that absolute tick, even after a rewind. The live game lets a distant school sleep until someone returns.

### A listening place

Open **Ecology → Habitats → Woodland listening places** (`workbench.html#listening-places`). Move the centre to a real patch of Highwood, choose a seed and enable deer if appropriate. An authored site lets an author place the encounter. The renderer still needs actual mature trees for occupied branches. Scrub in daylight and after dark. Try rain or **Simulate one walker**. Changing the conditions replays from the seed. Compare the log shelter switch at Alder.

**Next wild site** visits a location selected from actual terrain. Change the survey seed or density to test the number, position and suitability of sites. Zero density retains the guaranteed places. **Export site recipe** saves either a centre and site seed or the survey parameters used by [the game survey](../src/woodland-sites.ts). Review the JSON alongside [the island recipe](../src/worlds/starter/layout/wildlife.ts) and give a new authored site a unique ID before adding it. The download leaves the local world and any saved game alone.

### The Weather Boat

In **Construction → Site furnishings → Kit’s workshop** (`workbench.html#print-room`), turn the stall so the daylight falls on the sample boards. Try all three **Print** settings and choose **Front** to look under the hem at the model boat. Toggle **Sailcloth delivered** separately. Getting the canopy is an errand, while getting a print depends on [Penny’s voyage](mechanics/ferry-green.md#penny-post).

Open **Construction → Site furnishings → The Weather Boat** (`workbench.html#boat-loft`). Try all four **Passenger** settings, then move one end of the hull at a time. Check paws on the cabin, the two flag patterns, and the hangers against the brass guides. Compare **Button** under **Island calls and music** with the gull's longer mew. [The shared loft](mechanics/ferry-green.md#the-weather-boat) uses these models, notes and lights.

A Weather Boat's cabin stays lit after its first crossing. The three beam lamps count catches in the current attempt. Moving the catch slider during a passenger visit brings the hull and kitten to that point in the descent. In the building study select the hall and change the clock hour. The same [clock hands](../src/hall-clock.ts) read the host's hour on the street.

The local landscape presets `lantern-water`, `pool-turn`, `walking-circle`, `walking-above`, `mill-door`, `mill-supper` and `copper-pines` compare the Alder valley at water, walking and canopy heights. Use the landscape time and weather controls to see the light cross the clearing.

For a reproducible view of the skyline, run `npm run capture -- --preset green-arrival,ridge-shoulders,school-court,crag-flight --mode color`. Watch where the tower disappears behind a real crown. At the water compare `rain-race` with `lantern-water` and `rose-moon`. Use `--weather rain` with `mill-inside` to look for rain through the window and for stray drops under the roof. Look at a slow pan too. A still can hide drops that follow the camera.

### A return to Lantern Water

In Landscape, change **Night of the almanac** from 1 to 5 to 9 at 20.05 island hours with no rain. Bookmark the camera to repeat the comparison. A link written before the almanac opens on night 1. In the repo, run `npm run capture -- --preset full-moon,new-moon,rose-moon --mode color` for exactly the same framing on each night. The clock is in decimal hours, so 20.05 means 20:03. Turn the rain up to test overcast skies independently of the live weather sequence.

The `vespers` and `last-ferry` shots bracket the first departure over the pool. At a fixed twilight hour the preview timeline plays and repeats the short evening. The live game uses the host clock instead. Rain thins the preview flock. The current summer rain schedule clears before the real fly-out. The `mill-door`, `mill-sash` and `mill-inside` views let you inspect the same window opening, pendant and sill in different light.

In Landscape, view the old mill from `mill-supper` or `sol-strings` at 19.2 hours. The latter looks across the near edge of the bench. While paused set the timeline to 1.12 seconds, then advance by a tenth. A pick should touch and lift from a wire. Play from second 29 with **Listen here** on to hear the next phrase. A long pause follows. The score continues as the camera moves. Sound and gesture use the same elapsed time from the start of the phrase, even at an exact boundary like 149 seconds. Seeking latches the new pulse silently. Resume to hear the next pick. Set the hour to noon to check the empty room.

Use **Listen here** in Landscape or Woodland listening places. Rotate around the dock in the evening, then move toward one shore. The frogs and owl respond to the same simulated animals you are looking at. The preview has its own listening clock. A fixed hour lets you compare the same light while the conversation continues. Try full rain at the old mill, first outside and then with the camera below the roof. **Stop listening** silences that audition. Changing scenes disposes its local audio graph. No microphone or external recordings are involved.

### A throw from either end

The court study advances the same whole 30 Hz ticks as the host. A jump on the timeline reconstructs those ticks from the throw. Feeding arbitrary frame intervals to the contact solver can turn a rim miss into a basket. Stopping an audition forgets the sounds of impacts during the silent interval.

Open **Mechanics → Physics → Summer courts** (`workbench.html#summer-courts`). Choose a **Place**. Each pitch opens at the actual site. Try the community court at 54% and straight ahead. Change **Throw power** or **Aim offset** and compare the shot in slow motion. Look for **Basket**, **Bank shot** or **Ringer** in the readout. Try a nearly full roll at Ferry Green. Rewinding rebuilds one throw from the same marks. A live catch or rally needs the [two-seat playtest](playtests/juniper-family.md).

**Listen here** places the listener at the camera. Orbit the net and try a miss. Compare board, rim, the two pulses of cord and the decaying rebounds. A quiet roll stops making grit sounds when the bowl sleeps. Use **Stop listening** before leaving. The renderer and sound cues use the same [solver](../src/simulation/playground.ts), [sites](../src/assets/geometry/recreation.ts) and [acoustic recipes](../src/assets/audio/countryside.ts) as the game.

## Penny Post

Open **Island → Penny Post** (`#penny-post`). Watch the little repair arrive at the end of Lantern Water. At two seconds the toy leaves the upper slip. Compare a wooden keel and a mended sail using the same launch bank and rain. Rewind, change banks or release the camera to watch the turn beside the dock. The sight line for **On the grate** puts the broken boat at the lower end of the pool. Try a pennant colour on the wooden version. In play it comes from the bow line at the Weather Boat. The scene uses the real banks, water and host drift rule. Use **Listen here** before the slip releases to hear the hollow knock and the splash. The trailing ripple follows the moving keel. Live swimmers can also change the boat’s course. See [the story and save behaviour](mechanics/ferry-green.md#penny-post).

## Three bells home

Open **Island → Ferry · A stone from home** (`#packet-office`). Set **Parts fitted** to zero, two, four and six. Each stage in this study has already raised its coins. Change **Repair supplies** while the landing is complete and look under the counter. Only boards can go in the middle pair because they make the deck. Try an evening hour and compare the last two stages. At six parts, choose **Bell return** and turn to the seaward wall to see the last refrain. The yard side keeps the first one. **No tune yet** leaves both racks empty. The pennants in this study use the starting colours. Uncheck **Grid** to see a clean horizon across the water. The guide lines only appear in the editor. The game and study draw the same [landing](mechanics/ferry-terminal.md#the-old-ticket-window).

In **Island → Three bells home** (`#three-bells`), choose a ringing order. With **Follow Kestrel** on, watch her saloon, flags and wake from close by. Switch it off for the bell field. Turn on **Listen here** before the first crossing and play the first 14 seconds. Repeat with **Someone at the ramp** off to hear which part the caller adds. For the near view, a shore bell can fall out of earshot as the ship passes. Each rewind reconstructs the score from the same crossing times. The control simulates the callers. In the [game](mechanics/ferry-terminal.md#three-bells-home) you make the crossings yourself.

For lighting, try the same passage at noon, dusk, and after dark. Compare the three marks on the last plank with the signs offshore. Check a silhouette against glass, the warm trails under the hull, foam at the shoulders and the wake thinning out behind the boat. These are local light and wave approximations. The ship is a moving landmark outside playable water.

## Underfoot

Open **World → Island → Underfoot** (`#underfoot`). Pause around 2.4 seconds. Orbit down to boot height. Compare **Two walkers**, **One walker** and **Wind only**, then scrub back and forth. The walk is a short straight reference pass with the production gait and sole contacts. Pick open ground when you move it. Walkers in this study don't pathfind around walls or swim.

Change **Grass seed** to redraw just the fine scatter. **3517** restores the game setting. **Ground detail** switches between High, Low and Off without changing the browser's saved graphics preferences. The readout describes the centre sample. Cover chance applies after exclusions and the overlapping plant fields can add up to more than 100%. This is a view of [the production planting rules](craft/procedural-flora.md#between-the-boots-and-the-canopy). No island or save is edited.

## Two Left Boots

Find **Island → Two Left Boots** (`#goldfinch`). **Listen here** for the three-note answer to a call. At four seconds the selected walkers take up slack. Try one rope, both, or double the lines. Pause and compare the distance at the same time. A positive angle pulls the axle to the right. One angle will help at the first root and cost time at the second. Changing a setting replays from the start at the host tick rate. The game lets the walkers change direction during a pull.

Turn off **Follow Goldfinch** to frame the track using Focus X and Z. Select **Market day** to hear how the two cranks fit together. **Market · show players** adds both crew rigs with the game’s hand solver. Pause around two seconds, orbit to see along the spindle, and scrub forward in small steps. Compare the same instant with the switch off. **Market · add high part** lets you see and hear which handle makes which voice. Seek to zero, then try the lower part with and without the high voice. Watch each toy finch bob on the strikes of its own part. Change the hour to see when Nell leaves the instrument to the crew. This study uses the real track, weather, axle, crank, score and listener. The walkers are virtual sources of tension. To see the ropes in hands, use the [live checkpoint](playtests/juniper-family.md#two-left-boots).

## Market day

Choose **Construction → Site furnishings → Market clothing stall** (`workbench.html#site-market`). Turn the rail a little and try an accent colour. Look at the top fold of the short pile. The cases, shelf, rail and clothes move together around the original case position. The jerseys keep the colours from the wardrobe. A furnishing draft moves the artwork in Workbench only. Moving the shop for a release would also mean revisiting the clothing interaction, the wall brackets and the footway.

To see the scales, choose **Starter buildings → Island houses → Market** and switch the lights. Use the landscape for the whole [street](walking-home.md#find-the-market-by-its-sleeves) including the rain chain and the two stops alongside the counter.

### Wind on the walk · 15 December 2026

In Landscape choose **Scenic view → Seabrook · Sailmakers’ walk**. Advance time to follow the crease from mast to fork. The [pennant](../src/assets/old-sail-loft.ts) takes its heading and slack from the island wind, with a separate motion clock for ripples. Use **Listen here** by each of the four trees and then in the open on the dune. The same menu also includes Ferry Green, the reading room, the Alder reed margin and the kelp garden.

### Compare the two patios

**Preview · 2026-12-20.** Open [Cottage patios · A place of your own](../workbench.html#cottage-patio). Switch **Home** between Amber and Blue and compare the picture in the path with **Fresh paint** on and off. Turn **Set for visitors** off to study one piece. Try different **Paint** and **Face** settings. **Listen here** lets you hear the material as you move the piece.

Select **Reading chair**. Set **From boards** to 1 and **Across** to 4. Read the warning about the middle path. Turn **Set for visitors** back on and try **Across** 7, **From boards** 2. That space belongs to the tub. An invalid pose shows the chair alone so you can examine its footprint. The game prevents committing that pose.

Return the chair to **Across** 1, **From boards** 1. Try **Island hour** before and after dusk with the porch light by the chair. The study uses the game’s sites, meshes, layout check and lighting. Sit down or touch up the paint in the [live scenario](playtests/juniper-family.md#make-a-home-on-juniper) to hear those actions and test the bank, deliveries and visits. To keep the result over a host restart, use a named save in the regular game.

### Arrange the garden behind Blue

In [Our garden · Kit’s shelf](../workbench.html#cottage-garden) turn **Set for visitors** off to study one piece. Change **Furniture**, **Paint**, **Across**, **Up the garden** and **Face**. Turn the setting on again to check the scale beside chairs, light and a rug. If a location is occupied, the readout says so and shows the piece alone. Pick **Barrel garden** and change **Barrel flower**. Compare the middle flower at noon and dusk, with a sun shape and then a dusk shape. Try rain and a low orbit along the table. Use **Listen here** to hear the material as you move a piece. The studio and the two in-game catalogues use [the same production models](../src/assets/yard-ware.ts). Only the game changes [your crew’s garden](mechanics/ferry-green.md#a-place-for-two).

For a close look at evening conversation, try [Crew](../workbench.html#crew) in the studio. Compare **Dusk** and **Daylight** on the same talking face. The crew lighting leaves some sky on the shadowed cheek and room for highlights under a pale brim. The garden visitor and her conversation need a running island.

## From the middle umbrella

In **Landscape** choose **Driftwood · through the sunbeams** (`kelp-sun`). It looks west and up towards the morning sky from the slope off Driftwood. Start playback and follow the moving bands. Try a second view through a bed at 14. Change the rain and the sunlight shafts setting. Compare [what happens under the water](craft/rendering-and-detail.md#a-window-through-moving-water) against open sky and against the leaves. **Listen here** follows this camera through the surface.

In **Crew character** compare **Tread water**, **Swim**, **Mask** and **Dive with fins**. The first two share the surface rig. The other poses bring the body forward and keep the mask and fins attached as the knees bend. For sound and contact with a second player use the [Through the kelp checkpoint](mechanics/swimming.md#rehearsal).

### The school weather float

In **Landscape** choose **Driftwood · the wind fish** (`wind-fish`). Move **Wind fish · blue loop (%)** and **Wind fish · gold float (%)** independently. Look for opposite tilts and the pale turn of the winding on each drum. With both at 100, orbit above the waterline. Try **Raise from time zero with both drums full**, rewind and play. **Listen here** follows this camera. Change the sun and rain together to test how easily you can pick out the float from a distance.

Select **Set the school sail on the harbour skiff** and visit the boat at the dock. Check the fleck of paint above the hem. In **Crew character** compare **Pull the blue loop** with **Dive with fins**. The study shows the pose. Try the hand on the line, two different camera positions, the working sail and Tove's response in [the running game](mechanics/swimming.md#two-ends-of-a-story).

### Compare crew portraits

Open **Characters → Wardrobe → [Crew portraits](../workbench.html#portraits)**. **Subject** offers the two starting crew and six Seabrook residents. Choose **Original** on a feature to use that person’s own fitting.

- **Compare → Expressions** puts your chosen expression in the middle. Start with **Curious**. Cover the mouths and see which gaze and raised brow suggest a question.
- **Compare → Game distances** shows one face close up, at conversation size and at walking distance. The numbers show the rendered height of the head in pixels. Change **View** or zoom to check which details remain legible.
- **Compare → Three angles** shows the same face from the front, three-quarter view and profile. Pick **Nose** under **Compare** instead to see the previous, chosen and next noses at one angle. The list wraps at either end. Try **Brows** or **Eyes** the same way.
- Choose **Shy** and scrub the first two and a half seconds. The eyes glance down first. Pause around one second to compare the blush across skin tones, then move to the end of the gesture to see it fade.
- Use **Single portrait** to orbit one person. Choose **Talking** and scrub the timeline to watch the lips open and meet. Turn off **Show headwear** to see a hidden hairline. Compare **Scrunch** and **At rest** to see the short creases beside the nose appear and fade.

In **[Crew character](../workbench.html#crew)**, choose **Side** and scrub **Walk** and **Sprint**. Compare boots and bare feet. Watch the heel land, the toes push off, the knee fold and the foot reach forward for the next step.

In the game, stop on a slope and check both heels and toes against the incline. Near a drop, the [ground check](../src/crew-floor.ts) limits how far a foot reaches down. A toe can hang over the edge.

**3D** returns to the full figure in both **Studio** and **On island**. The camera turns toward the side to reveal the hands behind a crate. At widths of 700 px or less, the **Crew character** readout moves above the stage to leave room for a jump.

For the whole figure, use **[Crew character](../workbench.html#crew) → Animation → In conversation**. Leave **Expression** on **Automatic** for the animated response. Switch to **Idle** and watch the eyes lead a small turn of the head. A named expression isolates that pose, even in a different activity. **Sun squint** previews the shape in any light. Studio lighting alone does not reproduce the [outdoor response](design/crew-character-art.md#reading-a-face). The studies leave your [playable character](player-guide.md#make-a-face) unchanged.

To check a load, choose one of the **Carry** animations in [Crew character](../workbench.html#crew). They use the game’s own mounts and hand solver. Compare **Short**, **Regular** and **Tall**, and look from the front for a gap between the load and the leg. For small rescue gear, orbit close to the hand and check that the fingers touch the piece. Turn on **Wave with a free hand** to add a greeting. Only an odd-job load leaves a hand free for it, as in the game.

Try **Copy setup link** on a portrait or a standing crew pose, then open it in a narrower window. The camera keeps your angle, pan and zoom relative to the space available. Reopening a saved variation or reloading the page uses the same adjustment. Older links keep their original camera distance.

### Make a wearable pair of glasses

In **Crew character**, choose **Frames**, **Finish**, **Lens**, **Rim**, **Width** and **Fit**. Try the wide Bookshop frames down the nose over a high bridge. Compare clear and tinted lenses with **Expression → Wink**. Zoom in, walk or turn the figure and try a different face. **Save glasses** writes a small JSON design to your own device. **Open design** reopens it for editing. In the game choose **Open wardrobe → Glasses → Open design** and then **Apply**. The second player sees the fitted result without installing the file. They can open the same design to wear it too.

The version 1 `mission-island/frames` recipe contains six named settings in the head attachment space. [The reader](../src/frames.ts) accepts up to 4096 bytes and reconstructs just those names from the shared catalogue. The file carries no external model, script, account, personal appearance, ownership or world state. The original source geometry remains part of this project under its existing terms. No publication or changes to a save happen during editing.

### Draw a wrap for your partner

Open **Characters → Crew character → Make a wrap**. The first fold turns the camera to the back. Drag to orbit. Press **Front** to check the clasp. Try a change of **Shape** and **Drop** on the same person in motion. Choose **Body**, **Edge**, **Drawing** or **Light** before choosing a yarn. Choose one of the drawing threads below. Click or drag over the nine rows. With a keyboard, Tab to the drawing, use the arrows and press Space. Undo steps back one stroke. Erase lets the cloth pattern show. **Clear** starts a new picture on the same fabric. **Take off** removes the wrap from this study.

Use **Save wrap** before resetting the study. Reopen the JSON with **Open**, change a thread and save a second version. In the game choose **Open wardrobe → Wrap → Open wrap**. **Apply** puts it on. The other player can see it without opening a file. To wear the same design they can open the same file. Each person can keep a different favourite. **PNG** downloads the flat 256 × 256 cloth print, including the stitched edge. A PNG reader can view it without the game. It carries no fit or movement. Only the JSON can be put on.

The [format](../src/wrap.ts) is version 1 of `mission-island/wrap`. Files include the tool, shoulder attachment and units. The drawing is 81 thread indices, with 0 for unstitched, 1 for the edge thread, 2 for the drawing and 3 for the highlights. A file carries no name, save, code, image URL, shop items or rights transfer. The production [pattern](../src/ink-canvas.ts) and [geometry](../src/assets/geometry/loom.ts) remain under the [project terms](../LICENSE). Keep the JSON with your image if you want to make changes.

### Compare fit and material

In **Flatbed truck** or **Seabrook Fire and Rescue pickup** choose **At the wheel → Short driver and tall passenger**. Look through the windscreen, turn the steering and check both eye lines. The enclosed seats adjust for height before the hands reach for the wheel. The tractor keeps its exposed perch.


Under **Crew character**, try **Height** and **Build** independently. Pick **Windblown bob** and the **Bakery apron**, turn to the bow, then compare **Considering**, **Sitting** and **Sprint**. Try the **Sunflower slicker** and compare **Rain on clothes** at its ends in the same light. Scrub or play for a few seconds so the fabric can respond. The same cut and motion run at the market. The glasses file carries just the frame and lens design. Use the regular Workbench shot to preserve the rest of the study.
