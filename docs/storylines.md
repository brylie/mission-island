# Storylines

**Authoring guide · Working tool · Last tended 2026-12-17**

Run `npm run dev` and open [Storylines on this computer](http://localhost:5173/workbench.html?view=storylines). The same view opens from the [Asset Workbench](workbench.md) header. Explore a resident’s work, trace a qualification or edit a line of dialogue. The graph describes possible paths. The game host decides what a particular crew can do now.

## Follow a story

1. Choose **Ines** and select **Ines misses the music**. Read her request, then choose **Focus path**. Choose **All steps**, then **After**. **Before** traces earlier events. **Both** explores each direction separately. **List** gives you the same selection in rows.
2. By default, a conversation with Ines opens the search for both players. Find Nell, pull the organ onto firm planks and tell Ines. The market duet opens the following dawn. Parking the rescue pickup can earn the driver XP along the way. The crew can finish on foot. [Play Two Left Boots](mechanics/learner-driving.md#two-left-boots).
3. Select **Edit scene** on the lead, the pickup stop, the discovery, the cart rescue or the duet. All five open the same scene. Keep one clear request and say why it matters. Use up to 160 characters per line. The game adds the speaker labels. Leave off the surrounding quotes. **Apply to draft** updates the graph.
4. Under **Meet Nell**, switch **After talking to Ines** to **By exploring**. Ines’s clue becomes a related story. The crew can now discover the cart and earn the optional pickup credit without speaking to Ines. Under **Market concert**, choose **On report** to put the organ at the market immediately after the crew reports back. **Next dawn** keeps the overnight wait.

The [scene rules](../src/storylines/scenes.ts) drive both the graph and the game. The [host](../server/goldfinch.ts) still checks the physical pull, the report and the one-time reward. A saved crew that already heard Nell answer, found her, earned the pickup credit or freed the cart can continue even if the project later requires Ines’s lead.

Select a node to see its start, conditions, completion, place, timing, rewards, source and permanent ID. Copy the address to share the selection with someone using the same project. The link carries no draft. Search across the index or choose a career or type to find other branches, including repeatable events such as Night watch.

**Read the links.** A required step must happen first. An alternative group takes one route. Contributions can accumulate. The ferry charter takes four completed board orders or distinct signatures in any combination, plus the completed starter shift. Each neighbor signs once, even after several favors. Offer order shows which eligible request comes first. **Related** links work in either direction for browsing. For example, Wren’s [timber remark](../src/worlds/starter/storylines/wren-talk.json) points to the swollen gate. Hearing it changes no progress.

## West track after dark

For the route and controls see [West track after dark](mechanics/west-track.md). Choose **Kit** and **Jo calls at dusk**, then **Focus path** and **All steps**. Clearing the branch and grate opens Kit’s bundle. A saved crew gets credit for both even if they cleared them after different storms. No favor or trust is required. Tie one strip at Pine Elbow and another at Rock Turn. The second starts the wait. The graph takes its locations from the [walking route](../src/west-walk.ts).

**Try an episode** samples crew progress, dawns since marking, island hour and conflicts. Choose **Both strips tied**. In the published scene, one dawn at 18:00 is too early. Two dawns at 18:00 bring Jo’s call. At 22:00 try another evening. The starter shift or an active fire holds the invitation. A board order can stay active. The preview checks the [same rules as play](../src/storylines/west-track.ts). In the game, stand on foot with free hands to answer.

**Edit scene** changes the trail notes, dialogue and schedule. Try three dawns and hours 19 to 21, then **Apply to draft**. Set the preview back to two dawns and see what changed. The [arrival window](../src/storylines/episode.ts) includes the start hour and ends just before the closing hour. Once you accept, walk at your own pace. Meet Jo at the split pine, walk ahead and wait for Jo at the shelter. You can also send the patrol immediately or hand over on the way.

Select **Lead Jo to the shelter**, expand **Related** and open **Signal Jo from a sail**. **Try an episode** starts at **Signaling from a sail** on this node. Edit the photographer’s reply, apply it and compare **Walking together**. The signal works at either chosen strip during the main walk or practice. **Wait with Jo** is an optional way to keep Jo by the companion while the scout gets ahead. The game handles the pause and release. Only the reply to the wave has its own line. A related link keeps this exchange discoverable without making a partner necessary to reach the shelter.

Open **Jo’s photograph** to see a sample of the same illustrated print the crew keeps. The sample starts with two walkers, the first strip after Pine Elbow and the second before Rock Turn. Expand **Vary the print** to try one or two walkers and either placement at each bend. These choices only affect the preview. Edit **Jo’s photograph** to change the thank-you and print caption together. Patrol alone gives no print. Finishing a later practice walk earns it without replacing the patrol ending.

**Daylight walks after** controls who can practice from 06:00 until 18:00. Choose **Either** for repeat walks after either ending or **Patrol** to reserve practice for crews who let patrol finish. Compare **Crew brought Jo in** and **Patrol brought Jo in** at noon. You can end practice early. Your original ending stays in the save.

To preview a single file, choose a fresh filename and run these commands. Edit the copy before the last two commands. The first query shows both outcomes. The second traces the call back to the lookout and the trail work.

```sh
npm run -s storylines -- --source --scene west-track > my-walk.json
npm run -s storylines -- --draft my-walk.json --scene west-track --outline
npm run -s storylines -- --draft my-walk.json --id west-track:call --direction before --related
```

### Author a second episode

Start with one decision and a few sample visits. For example, a resident could invite the crew back one dawn after a repair. What happens just before closing, during another outing and after the crew has already accepted?

1. Give the episode a permanent ID. Keep the words, hours, dawn count and supported choices in a versioned JSON file. Register the scene in the [draft type](../src/storylines/model.ts), [reader](../src/storylines/source.ts), [validator](../src/storylines/validation.ts), [draft import and export](../src/storylines/authoring.ts) and [CLI](../scripts/storylines.mjs). Round-trip the file and test importing an older draft.
2. Write one function that selects a step, line and blocking reason from the scene and crew facts. Reuse [availability](../src/storylines/episode.ts) for the invitation. Give [episodePreview](../src/workbench/storylines-episode.ts) named samples and that same function, as in the [West track editor](../src/workbench/storylines-west.ts). Connect the editor in [projectAction](../src/workbench/storylines-routes.ts).
3. Add the [graph](../src/storylines/graph.ts) nodes and links from the same facts, places and choices. Test that both the graph and the preview respect an edited ending. Reserve **Related** for optional connections. Check the exported route with `--outline` and inspect optional links with `--related`.
4. The host still owns actions, conflict checks, saved progress and consequences. Supply the actual repair, resident and destination in game code. For a walking episode, [guidedWalk](../src/guided-walk.ts) can turn a list of points and a saved distance into a position and next turn. Choosing the points, signaling and deciding when the walk ends belong to the episode. Try both a solo and a shared [live checkpoint](../CONTRIBUTING.md#run-a-live-playtest-scenario).

[Test the authored path](../test/guided-walk.test.mjs) with a leader walking continuously through sharp turns at several distances ahead. [Guided walking](../src/guided-walk.ts) checks the corridor along the next leg so a leader still in range can keep the walker moving around the corner. Then [follow the changing pins](../test/west-pins.test.mjs) in both directions for every strip combination, checking player clearance at each step. West track can order approach pins by decreasing `x` uphill. On a trail that doubles back, use progress along the route instead.

## Try a visit

Select Wren’s swollen gate and find **Try a visit** in the details panel. Mark the first gate repair kept and vary the hour and **Trust**. The Trust control sets a sample score. Ticking a favor tests that prerequisite independently and leaves the score alone. A crew starts at zero with each resident, becomes familiar at one and trusted at three. Follow **Earn trust** links to see which favors can contribute to the threshold. In the published story, the gate repair, path edging and bench lunch together earn the three points Wren needs. The host checks the crew’s actual trust and the state of the gate. A false report can open a [recovery path](mechanics/resident-favors.md#reporting-back-and-broken-promises).

**Edit favor** adds filters to the existing rules. Require all selected favors, at least one of another set, or both. Empty sets add no restriction. Favor windows use whole island hours within one day. From 10 until 11 includes 10:00 and ends at 11:00. Choose home, work or any outdoor visit. An extra trust gate of zero keeps the original requirement. These filters affect new offers. Active hand-ins and reports keep their own rules.

The preview samples a normal day with a mended gate. The host also checks the actual schedule, current work, priority, detours and world events. Validation catches impossible ordinary visit windows and unreachable prerequisites. Try the hand-in with a crew too.

To see how a reward affects later work, follow Tove’s [studies](mechanics/resident-favors.md#talking-and-agreeing). The silver shoal earns the shared mask and kelp earns the fins. If a visit filter brings the marsh study forward, its completion still earns neither loan.

## What you can edit

The project keeps small versioned [JSON files in Git](../src/worlds/starter/storylines). No database is needed. The Workbench and CLI share the [graph](../src/storylines/graph.ts), [queries](../src/storylines/query.ts) and [draft validation](../src/storylines/authoring.ts).

| Source | Editable fields and boundaries |
| --- | --- |
| [wren.json](../src/worlds/starter/storylines/wren.json) and one file per other resident | Offer, reminder, guide, next step, coins and extra conditions. **+ Favor** adds a request for one to three fish or carrots. Give it a permanent resident-prefixed ID. Keep published IDs, owners, objectives and order stable for saves. New Wren favors follow the swollen gate. |
| [wren-talk.json](../src/worlds/starter/storylines/wren-talk.json), other speakers and [island-talk.json](../src/worlds/starter/storylines/island-talk.json) | **Small talk** lets you add or edit a line, its weight, filters and up to eight related moments. Island lines can come from any resident. Scripted checks stay attached to their IDs. |
| [board.json](../src/worlds/starter/storylines/board.json) | **Edit order** changes the title and crew pay. Cargo, quantities, destinations and hand-ins stay fixed. |
| [rescue-tour.json](../src/worlds/starter/storylines/rescue-tour.json) and [farming-tour.json](../src/worlds/starter/storylines/farming-tour.json) | **Edit route** moves existing stops earlier or later. Use each stop once and keep the final stop fixed. Leave a stop between Fire Watch and Fire Supplies. Changing the sequence restarts that vehicle’s shared tour on load. Drivers keep their personal XP. |
| [west-track.json](../src/worlds/starter/storylines/west-track.json) | Thirteen lines, `dawns` (1–30), `from` and `until` (whole hours from 18 to 24), `walks` (`either` or `patrol`). Older full drafts inherit the installed scene or just its missing signal line. |
| [goldfinch.json](../src/worlds/starter/storylines/goldfinch.json) | Ines’s lead, Nell’s request and thanks, `encounter` (`ines` or `explore`) and `concert` (`next-dawn` or `on-report`). |

Keep the reminder short. Put route clues and controls in the guide. Small talk allows 160 characters and the tokens `{hello}`, `{listener}`, `{today}` and `{sky}`. Weight 1–10 affects selection among fitting lines. Filter by weather, trust tier, standing, stop or hours. A remark window can cross midnight. **Schedule advice** warns about unlikely combinations such as an outdoor conversation from 22:00 to 04:00. Warnings allow saving.

Select a tour or any of its stops to **Edit route**. In the CLI graph, `editable` means the node has an editor. The tour’s `source` points to the JSON that sets stop order. Each stop’s `layoutSource` points to the code that places it. A dashed blue line groups XP contributions in the diagram. Each stop still appears individually in the list and qualification details.

Schedules, scripted world actions, native repair steps, qualifications and XP thresholds live in code. The details panel identifies their source. A tour awards the current driver 10 XP per stop. Each learner track qualifies at 100 XP for future driving jobs. The playable ore truck requires 100 personal delivery XP. Drive a crate on the flatbed at least 8 m and earn 10 XP when the crew delivers it. [Learner driving](mechanics/learner-driving.md) explains the distinction between crew stops and personal progress.

## Save and recover

Changing pay affects new agreements. The host saves `agreedCoins` for accepted [board orders](mechanics/crew-orders.md#agreed-pay) and [ordinary favors](mechanics/resident-favors.md#saved-state). Both use the [same payment range](../src/storylines/pay.ts) of 0–100 whole coins.

- **Apply to draft** validates the edit and keeps it in this browser when storage is available. If another tab changed the draft or storage fails, export before closing. **Discard** returns to the project.
- **Export JSON** downloads one complete draft. **Import JSON** validates a complete draft up to 1 MiB and replaces local edits on confirmation. Older dialogue-only Goldfinch files and draft imports default to Ines first and the following dawn. When the project changes underneath a stored draft, use **Recover JSON** to download the earlier version before clearing it.
- **Save to project** writes changed files on the local Vite development server. Use the same origin on localhost or a loopback address. The [save handler](../server/workbench-save.ts) requires a same-origin Workbench request from this computer. It checks fixed filenames, regular files and the project baseline. LAN guests and deployed builds can use export. Saving can restart the server. Warn the crew, reload, rejoin if necessary and review the Git diff.
- On a conflict or custom formatting warning, export your draft, compare it with the current files and merge intentionally. If a save was interrupted or the server logs a cleanup error, check the diff before retrying. Cleanup can fail even after the edits were saved. A remaining `.workbench-save` directory blocks new saves. Stop the server, preserve that directory, compare its `.original` backups and staged files with the installed JSON, then restore a consistent set. Move the recovery directory outside the story folder and validate before resuming.

## Query or check a change

Run these from the project root. Output is JSON. The CLI only reads files. Combine exact ID, resident, career and kind filters with partial place or text searches. Direction follows progress from the matches. Add `--depth 1` for one step or `--related` for one extra hop in either direction. `--outline` shortens the output.

```sh
npm run -s storylines -- --resident wren --outline
npm run -s storylines -- --id wren-swell --direction before --depth 1 --related
npm run -s storylines -- --id goldfinch:lead --direction after --outline
npm run -s storylines -- --career delivery --kind qualification
npm run -s storylines -- --check
```

Use `--source` alone for full interchange JSON. Add `--resident wren` for one favor file, `--resident wren --kind remark` for speech, `--kind order` for the board, `--career rescue` for a tour or `--scene goldfinch` for dialogue and scene choices. Preview a single file over the rest of the installed project, or supply a full export. Use a fresh filename for the working copy.

```sh
npm run -s storylines -- --source --scene goldfinch > my-scene.json
npm run -s storylines -- --draft my-scene.json --check
npm run -s storylines -- --draft my-scene.json --id goldfinch:pull
```

Edit the copy before checking it. Keep the version and published IDs unchanged. To see the effect of `"encounter": "explore"`, trace the lead again with related moments included. Nell remains reachable as a related clue even though Ines’s request is optional.

```sh
npm run -s storylines -- --draft - --id goldfinch:lead --direction after --related --outline < my-scene.json
```

Invalid input exits nonzero with diagnostics. Warnings appear in a successful check. Use `--draft -` to read standard input and `--help` for more examples.
