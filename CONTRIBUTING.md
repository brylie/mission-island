# Contributing to Mission Island

Start with the [design handbook](docs/README.md) to see which parts of the game are playable and what the team wants to learn next. A two-player observation, a repeatable Workbench scene, and a small change to a mechanic are all ways to contribute.

## Set up a development host

Install Node.js 22.13 or newer and Mise. From the project root, run the following to install dependencies and the Git hooks, then start the LAN host.

```sh
mise trust
mise run setup
npm run dev
```

Open the printed Local URL. Follow the [LAN instructions](README.md#play-on-your-local-network) for the second browser. To test a fresh crew alongside an existing host, choose an unused save name and port. Reusing a name resumes that save.

```sh
MISSION_ISLAND_SAVE=second-shift-trial npm run dev -- --port 5176 --strictPort
```

Run one host per save. The [player guide](docs/player-guide.md#saves-and-reconnecting) covers save files and browser identity.

## Run a live playtest scenario

Run `npm run playtest` and open the printed **Network** URL on both computers. **Options → Copy LAN link** shares the address. The in-memory host defaults to port 5194 and ignores `MISSION_ISLAND_SAVE`. To use another free port, run `npm run playtest -- --port 5195`.

Press **O → Live playtest** or open **Live checkpoints** in the Workbench on the same host. Select a scenario and crew size. **Start checkpoint** sets up the world, places each player and waits for the requested crew. **Restart checkpoint** restores that scenario’s baseline for everyone. Refreshing a browser rejoins the current run. To change to solo, leave one browser connected.

Choose **Market · Try on work clothes** (`fitting-room`) to compare both players’ mirrors at the same counter on a rainy morning. See [Meet me by the mirror](docs/playtests/juniper-family.md#meet-me-by-the-mirror) for the controls, budget and checks.

**Playtest events** in the same menu start an island event without waiting for the host's schedule. **Start wildfire** lights a fire of the chosen size, site and heat, or a random one for each choice left on **Random**. **Start it already located** skips the search. **End wildfire** ends the current fire as a burnout, with no pay and a burn scar. Events start only after the checkpoint has started and the starter shift is complete. The host refuses them in a regular game. **Go to** moves you to a named place, such as the Fire Watch deck, Cairn Summit or a [Highwood hero view](docs/backcountry.md#hero-views). To use it, leave your seat, land or set down the barrow or market basket first.

To show a code agent what you see, put the reticle on it and press **M** (the **,** key on AZERTY). Add what is wrong and what you expected, then press **Enter**. The host saves a screenshot and what the reticle was on into `playtest-notes/`. See [Playtest marks](docs/iteration-tooling.md#playtest-marks).

| Scenario ID | Starting condition |
| --- | --- |
| `farm-hands` | Start at a tilled bed with a hoe and watering can. The second player faces Clover's rail. Call the cow home and have a partner work the pump. Compare picking, tending, water and feed. |
| `farm-delivery` | Mend the packing bench. Pack peas and milk. Park the basket, lift it, then follow the guide through the woods to the green awning. Seat two starts at that counter. |
| `market-lunch` | At the red kitchen choose one of four dishes. The other player can watch the same ingredients leave the green counter, finish the recipe and clear the long table. |
| `farm-week` | The ninth morning, with 150 coins and a week of care behind the crew. Player one reads the yard slate. Player two stands at the Farmers Market. Try an odd job, buy an improvement and fill a hamper. This checkpoint runs eight-minute days. Add `MISSION_ISLAND_DAY_MINUTES=60` to try it at the pace of a normal new game. |
| `dock-fishing` | Each angler stands at the end of the fishing dock, facing open water with a rod equipped. Cast immediately to test the current fishing mechanic. |
| `ferry-bells` | At dusk on the restored ramp. Light the Kite and swim out or have the second person beside the skiff press F to board and paddle. |
| `ferry-charter` | Three friends and the post office have signed. Fit parts at the pallet, read the tally or order freight. |
| `ferry-approach` | The ferry repair is open and the crew stands by the flatbed on the return road from Seabrook. Drive to the ferry without the map to try the approach. |
| `ferry-restored` | The ferry ramp is open. The flatbed waits on Harbor Depot road, facing the terminal. |
| `ferry-yard` | The flatbed is parked in the ferry freight yard with two timber crates behind it. Stack them by the yard pallet. |
| `summer` | First morning at home. Ordinary cottage arrival, with no gifts or completed jobs. Set `MISSION_ISLAND_DAY_MINUTES=60` for normal summer time. The other test clock is still available. |
| `harbor-delivery` | The crew starts beside the supply crates with the Harbor Depot delivery active. |
| `home-shop` | [Make a home on Juniper](docs/playtests/juniper-family.md#make-a-home-on-juniper). First player by the crates at Seabrook, second at Kit’s, empty bank. Press E to lift a crate and E to deliver it. Solo, walk up to Ferry Green after earning the payout. |
| `learner-pickup` | The starter shift is done. The first player stands at the driver's door of the Fire and Rescue pickup by Fire Supplies, the second at the passenger door. Press **F** to board and drive to the ringed practice stop. |
| `learner-tractor` | The starter shift is done. The first player stands beside the Island Farm tractor's seat. Press **F** to drive it to the first practice stop at Seabrook Market. |
| `wren-fit` (default) | One player has the toolbox and the other has the pin. In solo play the toolbox rests by the gate. Press **E** to fit the pin and **E** again to test the swing. |
| `wren-discover` | The crew arrives outside the unrepaired garden. |
| `wren-morning` | The repair is paid and Wren is about to leave home. |
| `wren-swell` | Two days later, the crew has agreed to plane Wren's swollen gate. The toolbox is beside the gate and Wren is at the mending bench. To try a breach, swing the gate, see it catch, then tell Wren it swings clear before planing. To finish the repair, swing the gate and see it catch, plane the edge, swing it again and report honestly. Planing needs a swing that caught, and a false report clears the finding, so after one, swing the gate again before planing. |
| `wren-trust` | The hinge and ferry edging are complete. One crewmate stands by Wren with carrots. The other waits at the gate with fish. Give Wren the lunch carrot, check the free toolbox loan, then accept the swollen-gate favor and try the full breach and recovery sequence. |
| `ridge-checkout` | The crew is unqualified. The first player stands at the Windstone Ridge loan rack facing the meadow. In a pair, the second stands beside the landing sign to mark the meadow. Press **E** to launch the checkout. |
| `ridge-soaring` | A dry 10:30 with the crew qualified and the Mirror Pool survey done. Both players stand at the rack. Press **E** for an island survey flight and climb in the rising air. |
| `village-favors` | At 09:30 after the starter shift, the crew stands beside Bram at the depot. Each crewmate carries two fish and two carrots for Ines's and Mara's favors. |
| `household-evening` | At 18:30, one crewmate stands at Mara's porch with two carrots and the other stands outside Wren's cottage. Watch both residents go indoors, then compare the windows at bedtime and before departure. |
| `pearl`, `starlight`, `rose` | Lantern Water at 20:03. Compare the same pier under a pearl full moon, a dark sky and the Rose Moon with the hour-long clock. Press **V** to look for bats. |
| `encore` | The morning after helping Nell. Turn one handle of Goldfinch at the market. Can the other voice join while the first is playing? |
| `goldfinch` | At the market with Ines. Listen to her story, try the pickup on Fire Road and look for the yellow scarf. Can your crew free the little wheeled organ? |
| `shipyard` | The day after a sailcloth crossing. Talk to Kit and check both prints with the chests open. Try the brass stamp at Hall • Post. |
| `schoolyard` | By the basketball on the community court. E to pick it up, hold left click about halfway facing the hoop, release. Tap for a pass. Try Go to for the other three pitches. |
| `loft` | Next morning at the shared home. Approach the middle of the Weather Boat, then use both lines to help the passenger down. |
| `juniper` | At 10:00 after the starter shift, meet Tove outside the library. One or two players can accept her clue, walk south to the middle umbrella, record the fish and return to unlock a shared mask. |
| `field-outing` | At 07:30, both players stand near Mara on the fishing dock with a fresh field journal. Follow her leads to Shellglass and Juniper, then look for sheltering hares during the first late-morning shower. |
| `headwaters` | On the high road above Alder Creek, roll a branch off the track and clear a grate. Try either order or split the work, then look down. |
| `west-markers` | Start at [Kit’s bundle](docs/mechanics/west-track.md). Take both strips, try moving the first and mark the second bend. |
| `west-call` | Open **Crew guide** near the split pine at dusk. Meet Jo and lead on foot. With two seats, stop together after greeting Jo. Try **E → Wait with Jo** while the other player scouts ahead and presses **E** by the next tied sail. Let the companion fall behind, catch up and swap roles at the turn. Restart to compare patrol. |
| `west-finish` | Jo is already walking. Lead the last few metres to the rock shelter and look back towards Rock Turn as the sails come down. Open **Crew guide → Jo’s print · Westfell**. Compare solo and paired arrivals. |
| `night-watch` | Both players stand at Westfell’s brass dial. Press **E** on a clear night and find the named window to watch a pair of shooting stars. |
| `odd-jobs` | At the harbor board on a dry morning with three [odd jobs](docs/mechanics/odd-jobs.md) pinned up. Take one, set it aside, then take another. |
| `odd-fire` | A bin burns in the depot yard. Fill a sand bucket at the stand and throw it, or fetch an extinguisher. With two players, try both at once. |
| `odd-search` | Ada is missing in Pinewoods. Open the map, look for boot prints inside the ring, then listen for a call and lead Ada back. |
| `odd-ewe` | Burnet is loose by Pinewoods. Take the feed bucket at the meadow gate and walk her home. Sprint once to see her bolt, then walk up slowly. |
| `returning-light` | A dry evening in Pinewoods. Each player stands by a different set of buds. Shelter one, sleep at home, then return in sunlight. A newer scar lies east at Windstone meadow slope. |
| `fire-watch` | Smoke is reported on a morning that stays dry; a grass fire burns on Windstone meadow slope. One crewmate stands at the foot of the Fire Watch stairs and the other by its fire station. Climb the tower, sight the fire finder, then take an extinguisher west and put the fire out. |

Agents can use the same scenario IDs from the shell. For example, to try fishing alone:

```sh
MISSION_ISLAND_CHECKPOINT=dock-fishing MISSION_ISLAND_CREW_SIZE=1 npm run playtest
```

### Record gameplay metrics

Enable the host log for a two-player household playtest with the following command. Use `MISSION_ISLAND_CHECKPOINT=wren-trust` to start with Wren, or switch checkpoints from **Live playtest**. For a regular saved game, set `MISSION_ISLAND_PLAYTEST_METRICS=1` when starting `npm run dev`.

```sh
MISSION_ISLAND_PLAYTEST_METRICS=1 MISSION_ISLAND_CHECKPOINT=household-evening MISSION_ISLAND_CREW_SIZE=2 npm run playtest
```

The host prints the location of a local JSON Lines file in `.mission-island/metrics/`. Each row records the run number, elapsed milliseconds since the crew started, and the island clock. Restarting or switching checkpoints starts a new run in the same file. The first rows of a run establish the baseline.

- `crew` gives the connected seat numbers. The log uses seat numbers for attributable actions and omits player names, session tokens and network addresses.
- `household` records location, indoor status and window-light changes. A `sleep-skip` gives the start and end of a clock jump. The log resumes at dawn without filling in the skipped hours.
- `favor-accepted` and `favor-paid` record shared favor progress. A payment includes the acting seat when available, the resident's location at payment, coins, Trust change and whether it restored standing. `gate-step`, `wren-report` and `wren-state` record swing and planing results, honest or broken reports, and changes to Wren's Trust, standing, loan eligibility and toolbox holder.

For job choices, repeat play, and co-op downtime, start an ordinary test save with `MISSION_ISLAND_PLAYTEST_METRICS=1 MISSION_ISLAND_SAVE=gameplay-playtest npm run dev`. Let players choose freely after the starter shift. Ask what they wanted to do again and when they felt stuck. Checkpoints can reproduce specific mechanics and are identified in `run-start`.

| Rows | How to read them |
| --- | --- |
| `job-options`, `job-choice` | Host-eligible Harbor board choices at an approach or change in availability, and choices sent to the board handler. Ines’s accepted orders have a `produce:` prefix. A refused board choice names the gameplay reason. An eligible choice can exist before the player opens the board. |
| `job-progress`, `job-resumed` | Hand-in progress and completion by contributing seat. For a job started in the same run, compare its accepted choice with the first contribution and with completion. A resumed job carries its saved progress. |
| `mechanic-use` | Episodes of valid fishing, cultivation, rowing, gliding, and manual field observations. A seat gets a new episode after 45 seconds without a tracked use of that mechanic or when matching work changes. Each launched flight starts an episode, and the log records any remaining aerial survey work. Mara’s unrecorded leads count as related work after the crew hears them. A repeat with empty `relatedWork` is a candidate for voluntary play. Check the player's account to learn why they returned. |
| `co-op-activity` | A per-seat timeline while at least two players are connected, sampled every 250 ms. It describes roles such as rowing or riding, equipment and actions such as a cast or barrow use, and quiet states. Movement flags distinguish riding or carrying from sitting or holding still. Read the duration up to the next state or `co-op-ended`. |
| `gameplay-outcome`, `gameplay-recovery` | Fishing and flight results, field observation feedback, barrow returns and recalls, and respawns. A recovery pairs an observed setback with a matching success by the same connected seat and includes the elapsed time and number of setbacks. A cast with no bite is logged as an outcome. |

The log records host-observed activity. A quiet seat may be reading, watching, coordinating aloud, or taking a break. Menus, conversations between players, and the reason for a pause are outside the host's view. Episode and recovery histories restart when that seat disconnects.

Use the timestamps alongside the two players' observations in [the playtest issue](https://github.com/brylie/mission-island/issues/52). The rows describe host state. Record what each device displayed and what each player noticed during the session.

### Add a scenario for a job, mechanic or field test

1. Define a [Scenario](server/scenarios/scenario.ts) alongside the [harbor examples](server/scenarios/harbor.ts). Give it a stable ID, a menu title and its island. Implement `placePlayer` to establish each seat’s position, heading and equipment. Use the seat ID for repeatable co-op roles. The host can call placement again before the crew is ready, so make it safe to repeat.
2. Use `prepareWorld` for initial time, mission progress, inventory in the world or a balance. Use `startCrew` for conditions that require connected players, such as a carried item or vehicle assignment. It runs once per fresh run after all requested seats have joined.
3. Register the definition in the [host catalog](server/scenarios/catalog.ts). This supplies the CLI validator and publishes the available choices to browsers. The current live simulation supports Starter Island. A new island needs a playable host for its mechanics before it can offer live scenarios.
4. Exercise the normal gameplay action from the starting state in solo and two-seat tests. Restart and check that both seats see the original state. For a visual or exploratory outing, record the human observation separately from the automated checks. [Checkpoint tests](test/live-checkpoints.test.mjs) · [Playtest findings](docs/playtests/findings.md)

## Submit a playable change

Use the [shared review workflow](docs/playtests/review-workflow.md) to choose the right harness, share a reproducible starting point, and report a tool gap that affected the review.

Choose a player outcome from the milestone, link its design brief, and describe how someone can reproduce the starting state. The [playable change issue template](.github/ISSUE_TEMPLATE/playable-change.md) works for a mechanic, a destination, or a problem found during play. For a co-op change, describe what each player can do and see, and how one person can finish alone. Link a [playtest finding](docs/playtests/findings.md) when one motivated the change.

In the pull request, include the issue, what you tried, and any untested part. For visual changes include a screenshot or a reproducible Workbench view. Update the relevant mechanic spec when the player-facing behavior changes.

## Quality checks

```sh
mise run quality
mise run audit
```

The pre-commit hook checks file formats, merge markers, private keys, and large additions. It also runs type-aware ESLint with security and complexity rules and the TypeScript type check. ESLint caches its results in `node_modules/.cache/eslint/`, so it only re-checks files that changed. A cached file can miss a type-aware error when a file it depends on changes, so the pre-push hook lints again without the cache.

The pre-push hook runs ESLint without the cache, Knip for unused code and dependencies, the production build, and the npm dependency audit.

**Run the test files your change touches. CI runs them all.** Neither hook runs tests. The full suite takes many minutes and keeps every core busy, and several checkouts committing at once can make a computer unusable. Run one or more files by name:

```bash
node --experimental-strip-types --test test/<name>.test.mjs
```

Wait for **Quality and tests** to pass on the pull request before merging. It is the first full run of the suite, so a break in a file you did not think to run shows up there.

`mise run quality` runs the npm scripts behind both hooks. It skips the hooks' built-in file checks, such as `detect-private-key` and `check-json`, and the audit. To run every hook check, use `prek run --all-files --hook-stage pre-commit` and `prek run --all-files --hook-stage pre-push`. Run the audit separately with `mise run audit`.

The coverage gate runs the full suite in CI. Instrumenting every line makes the tests several times slower. It fails the build when a test fails, or when lines, functions, or branches drop below 81% across the host and shared mechanics. To reproduce a CI failure, run the failing file first. `npm run coverage` repeats the whole gate locally when you need it.

**Find a slow test.** `npm test` prints each test's duration in milliseconds. To see where one file spends its time, run it directly: `node --cpu-prof --cpu-prof-dir=<a folder outside the repo> --experimental-strip-types test/<name>.test.mjs`. Then open the `.cpuprofile` in the Chrome DevTools Performance panel or in VS Code. Physics-heavy tests are usually slow because of the cannon-es step; see [Physics cost and static colliders](docs/architecture.md#physics-cost-and-static-colliders).

Run `npm run lint:fix` to apply ESLint layout fixes. First-party JavaScript and TypeScript follow the ESLint Stylistic recommended preset with LF line endings and parentheses around all arrow function parameters. Multiline interaction registries use one entry per line.

Name gameplay thresholds, timeouts, and other numeric settings in the module that owns the rule. Include units in the name when they matter. `no-magic-numbers` checks first-party JavaScript and TypeScript, including object fields, model builders, and Workbench code. The rule accepts `-1`, `0`, `1`, array indexes, and numeric literals in named enum members and types.

**Approved locations for authored numeric data**

- `src/assets/geometry/*.ts` for dimensions, support volumes, and vertex or placement tuples in local model coordinates.
  It also holds the generated bakes: the Highwood heightmap, the planting and the road layer. Their scripts write them, and each records a source hash that a test checks. Rebake with `npm run island:generate`, or with `npm run island:roads` after a road change; never edit them by hand.
- `src/assets/audio/*.ts`, `src/assets/effects/*.ts`, and `src/assets/recipes/*.ts` for authored sound, particle, shader, and lighting data.
- The island layout files listed in `eslint.config.mjs` for authored terrain profiles, scenery locations, and routes. Name a point that is an offset from another point `…Offset` or `…Offsets`. Tools such as [playtest marks](docs/iteration-tooling.md#playtest-marks) treat any other `{ x, z }` as a map point.
- `test/` for test inputs and expected values.

Keep the approved production modules to constants and types. ESLint rejects functions, calls, and mutations there. Geometry, audio, effects, and world layouts have no imports. Recipe modules can import types and compose values from neighboring recipe files. Runtime code imports the data and names its own settings. ESLint uses the repository configuration for all source files, including exceptions.

Name shared colors for their role in the palette. Share a constant when several assets are meant to use the same paint or material. Keep a model’s individual finishes with its geometry.

ESLint reports numeric-literal violations directly and disables inline overrides.

The correctness rules check callback returns, loop control, imports, parameter reassignment, and other common errors. Switches over typed unions in the host and shared gameplay modules must handle every declared case.

On pull requests into `main` and pushes to `main`, GitHub Actions runs the pre-commit and pre-push checks and the coverage gate. The coverage gate is the only step that runs the tests, so each build runs the suite once. The job allows 35 minutes for setup, checks and the full simulation suite. A timeout leaves coverage unverified even if all reported tests passed. Open **CI → Quality and tests** to inspect coverage, the build, and the dependency audit.

## Build and iterate together

- Edit `src/style.css` for the HUD or `src/scene.ts` for the 3D scene. Vite hot-updates both browsers while the host keeps the mission running.
- Browser code without a hot-update handler gets a page refresh. Ordinary seats are held for 12 seconds, and the skiff holds a seat for two minutes.
- Editing server rules or shared world geometry can restart Vite. The server restores the current save on startup.
- Use `npm run check` for TypeScript checks. `npm run build` makes a browser build, and `npm run preview` serves that build with the same LAN game server.

## Asset Workbench

Run `npm run dev` and open [the Asset Workbench](http://localhost:5173/workbench.html). It runs separately from the LAN session and needs no second player. A selected asset has its own URL, such as [Crew character](http://localhost:5173/workbench.html#crew) or [Water](http://localhost:5173/workbench.html#water).

Choose a workspace or search across the entire catalog. For supported subjects, **Studio** and **On island** keep the same inspector while switching surroundings. Try [editing the Seabrook bench in place](http://localhost:5173/workbench.html#site-town?stage=island) or [composing the Saltwind school](http://localhost:5173/workbench.html#saltwind-school?stage=island). The [Workbench guide](docs/workbench.md) covers draft storage, shareable setups, mechanic trials and adding new subjects.

- Drag to orbit, scroll to zoom, and right-drag to pan. Use the **3D**, **Front**, **Side**, and **Top** buttons to reframe. Compare daylight, overcast, and golden-hour lighting, or turn on wireframe and the turntable.
- Play, pause, scrub, or advance a frame in timed previews. Try different crew animations, truck steering and cargo, extinguisher bursts, or the fire at different intensities.
- Check each prop variant, compare road and trail widths, and inspect the same geometry used in the game. Use the Texture gallery to compare surface presets and noise families. The material panels use physical descriptions such as grain spacing, chip relief, pitting, or oxidation. The water preview animates on the timeline, and the shader drafts have a separate preview.
- Edit a shared asset or shader file while its preview is open. Vite refreshes the scene and keeps the selected asset, camera, and controls. The inspector shows the relevant source file.

For asset reviews, include a Workbench link that opens the model next to the reference detail. The CLI accepts an existing setup link, photo URL, crop and accessible description. [Prepare a comparison link](docs/workbench.md#prepare-a-comparison-link-from-the-command-line)

Shared model factories live in `src/assets/`. Add or extend a preview in the matching `src/workbench/` study module. The shader drafts live in `src/workbench/surface.frag.glsl` and `src/workbench/surface.vert.glsl`. The workbench is available from the development server.

The [Landscape Workbench](http://localhost:5173/workbench.html#landscape) loads the real island scenery. **Scenic view** frames Pinewoods at sunrise, the harbor at sunset, or Fernfall and pauses the timeline for repeatable comparisons. Open [Pinewoods sunrise](http://localhost:5173/workbench.html?view=pinewoods-sunrise#landscape) directly, then toggle **Volumetric sunlight** or adjust **Sun shaft intensity** to compare the lighting in place. The game uses the 100% setting.

Use **Focus X (m)**, **Focus Z (m)**, and **Focus above ground (m)** to position the orbit target. Drag to orbit, scroll to zoom, and right-drag to pan. Set the hour and rain to inspect the site in different conditions. The geometry scan covers a 30 m radius along each horizontal axis around the camera target.

Open **Island map** to jump to terrain or a labeled landmark. Gold pins mark saved camera positions and reopen their shots. The **Saved shots** menu also reaches overlapping pins and cameras outside the map. Choose **Place scenery** and an object, then click the map to add it to **Layout draft** and frame it in 3D. The map shows the current focus and draft objects as you work. With the map focused, use the arrow keys to move the cursor and Enter to act.

Scroll over the map or use **+** and **−** to zoom. Drag the map to pan, and use **Reset** to return to the whole island. Drag a teal draft marker to move its object while keeping the 3D camera in place. With a marker focused, the arrow keys nudge it by 10 cm, or by 1 m with Shift. Use **Save layout** to keep the new positions.

Open **Landscape studies** to name and save a shot with its camera, weather, display settings, and animation frame. **Open** restores the shot and pauses the timeline. **Copy link** shares the saved settings with another Workbench session.

Choose **Capture reference**, then change the lighting, test a draft placement, or edit the scene code. Drag the comparison slider to reveal more of the reference or live render. The reference survives reloads in the same tab. Turning **Compare** back on restores its camera and animation frame while keeping your live lighting settings.

Use **Layout draft** to place a test player, truck, crate, rock, or tree at the camera focus. Select a test player and focus the canvas to walk or jump using the game's terrain and collision rules. Move or remove selected objects, save the layout in the browser, or export the coordinates as JSON.

Use **Undo** and **Redo** in Layout draft or on the Island map to step through placements, moves, and removals. **Ctrl/Cmd+Z** undoes an edit, and **Ctrl/Cmd+Shift+Z** or **Ctrl+Y** redoes it. History lasts until you reload the Workbench. **Save layout** stores the current arrangement.

The [Biome Composer](http://localhost:5173/workbench.html#biome) stages a 16 m habitat using island assets. Choose a starting habitat and press **Apply**, then use the codex to set the number of each plant, animal and shelter. **Copy recipe link** reopens the composition from the beginning on any browser that can reach the server. Use the LAN address when sharing between computers. Use **Export JSON** to keep a versioned recipe in source control and **Open JSON** to edit it again.

For a controlled comparison, open **Meadow edge**, pause at 60 seconds and read **Field observations**. Set tussocks, pines, logs and boulders to zero while keeping the seed and playback time fixed. Compare escapes and close encounters. Restore cover, remove the fox, and raise rain above 65% to watch hares seek logs and trees. The timeline replays the whole trial under the selected conditions.

### Z-fighting QA check

Run this check on new or changed geometry, especially stacked trim, rails, roof joints, decals, and intersecting paths.

1. Open the asset in the Workbench. Select its variants and check any pose that moves pieces together. Include the truck with and without cargo and check the high and low points of the skiff's bob.
2. Choose **Geometry QA → Check z-fighting**. It pauses animated assets and reports mesh pairs with overlapping faces near the same plane, plus approximate world coordinates. A shared edge or a one-sided butt joint facing inward is normal. For a visible flagged overlap, adjust the joint, merge a continuous surface, or add clearance.
3. Turn off the grid. Orbit slowly with **Turntable** or drag the camera, zooming both close and far. Look along surfaces at a grazing angle and from above and below. Switch lighting to help distinguish a shadow artifact from surfaces flickering as the camera moves. Use **Wireframe** to identify the pieces at a seam.
4. Check the assembled asset in the game from the follow camera and island view. Include joints with neighboring scenery and the terrain, like sidewalk junctions or a hull at the waterline. Pass when visible surfaces stay stable while the camera and parts move.

The scanner compares indexed mesh faces in the selected preview pose. The distance threshold is 0.5 mm at island scale. Rendered water, particles, shadows, and depth precision at gameplay distances still need the visual pass.

### Babylon.js graph authoring

The [Babylon.js MCP servers](https://doc.babylonjs.com/toolsAndResources/mcpServers/) can help with authoring editor graphs on the development laptop.

- **Node Material Editor (`nme`).** Prototype water or terrain materials, export the graph as JSON, and add it as a workbench sample to compare under the island's lighting. [Node Material documentation](https://doc.babylonjs.com/features/featuresDeepDive/materials/node_material/nodeMaterial/)
- **Node Particle Editor (`npe`).** Author extinguisher mist, smoke, or sparks and compare the exported effect with the workbench's existing burst preview. [Node Particle Editor documentation](https://doc.babylonjs.com/toolsAndResources/npe/)
- **Node Geometry Editor (`nge`).** Explore procedural prop variants, such as rock shapes and tree canopies, and preview them before placing them on the island. [Node Geometry documentation](https://doc.babylonjs.com/features/featuresDeepDive/mesh/nodeGeometry/)

Keep chosen graph exports in the project so both the game and the workbench can load the same files during development.

## How the prototype fits together

See the [architecture guide](docs/architecture.md) for dependency boundaries and where to add features, assets, or world content.

Use typed traits when entities can share behavior with different tuning or equipment. [Composing behavior with traits](docs/architecture.md#composing-behavior-with-traits)

Babylon.js draws the island and vehicle exteriors. Vite serves the game and its development updates. The host runs the shared simulation at 30 ticks per second. Browsers send inputs and receive snapshots over a same-origin WebSocket. The host assigns vehicle seats, tracks item ownership and fishing rewards, and advances the mission for both players. Cannon-es simulates loose crates on the terrain and on the moving flatbed. The clients render the position and rotation the host sends.

- `src/world.ts` holds island coordinates, buildings and mission locations.
- `src/scenery.ts` shares prop placement between collision and rendering. `src/natural-ground.ts` defines the shoreline and wading depth, `src/roads.ts` the graded roads, and `src/terrain.ts` the ground with roads in it.
- `src/routes.ts` defines road, walkway, and trail centerlines used to draw the terrain and minimap.
- `src/protocol.ts` defines what clients and the host exchange.
- `src/actions.ts` shares proximity rules between the game and its prompts.
- `server/game.ts` sequences the simulation and routes commands to the owning feature. `server/multiplayer.ts` wires it to Vite, WebSockets and saves.
- `src/simulation/cargo.ts` simulates crate gravity and collisions with the terrain and moving flatbed.
- `server/skiff.ts` applies paddling, steering, shoreline clearance, and disembarkation.
- `src/scene.ts` builds the exterior models and camera.

Babylon.js keeps the main development workflow in Vite. Bevy also runs in a browser, with Rust gameplay changes going through a WebAssembly build. See the [Babylon.js Vite guide](https://doc.babylonjs.com/guidedLearning/usingVite/) and [Bevy's WebAssembly examples](https://github.com/bevyengine/bevy/blob/main/examples/README.md#wasm).

When adding vehicles, keep boarding on foot and the exterior camera. Track vehicle IDs and seats on the host so two vehicles of the same type can have different occupants. A first prototype can be a pump truck at Forest Lookout, a skiff servicing a buoy, or an aircraft carrying one load between two landing sites. Give the crew one destination and a job they can finish together before expanding that vehicle’s mission set.
