# Community project: the ferry terminal

**Mechanic and save contract · Playable · Last tended 2026-12-15**

Harbor Depot road leaves Seabrook, curves south-west past the fork to the depot lane, and straightens at about z −19.5. From there it runs on one alignment for 11.5 m to the striped barrier at the ferry terminal, (−30, −31). The ferry freight yard opens off the east side of that straight. The old apron has worn concrete pavers from x −26.3 to −16.5 and z −29.5 to −19.5, with room for the flatbed to pull in, park parallel to the road and leave the ramp lane clear. Beyond the barrier, a tall gantry marks the landing and the broken deck shows a gap over the water. The depot lane forks west to Harbor Depot, the job board and the cottages. The small fishing dock at (−44, −29) still serves the skiff.

The crew restores the terminal in three stages. Each stage takes coins from the crew bank and parts, either hauled from Seabrook or fitted at the yard. The work changes the terminal in ways both players can see between sessions. Ferry crossings belong to [#20](https://github.com/brylie/mission-island/issues/20).

## Opening the project

The tally board stands at the south-west corner of the freight yard (−24.8, −30.1). Bram has a charter there. Finish the opening delivery and lookout shift and collect four signatures, in either order. The count combines ordinary [crew orders](crew-orders.md) and shared work.

- Completing an order puts a mark on the charter. Four orders still suffice.
- Each neighbour signs once for a kept favour. Bringing the old letter home and collecting Kit’s print brings two signatures, even before anyone has taken a board order. Helping the same person again matters to that relationship.
- The post office, the Windstone gliders and a little paw print can each add one. Deliver a round, earn the glider qualification or bring Button back down from the Weather Boat.

The [charter](../../src/ferry-charter.ts) reads permanent crew accomplishments. Talking or taking an order cannot add signatures. An old friend can still be upset with the crew without undoing yesterday's work. Completed old saves retain their order counts. Either crewmate can see the names at the board and in the guide.

## Stages

| Stage | Coins | Parts | What changes at the terminal |
| --- | ---: | ---: | --- |
| Brace the landing | 12 | 2 | The broken planks and the old slab come out. Steel piles get caps and new timber stringers, and scaffolding goes up. |
| Lay the new deck | 12 | 2 | Fresh decking and side rails run out to the berth. An amber *Opening soon* board hangs on the gantry post. |
| Open the ramp | 12 | 2 | The scaffolding comes down. The barrier arm is raised upright, the gantry lamps light, and a green service board replaces the amber one. |

The amounts are trial values for the [balance playtest #52](https://github.com/brylie/mission-island/issues/52), not settled prices. A stage finishes the moment its last coin or part arrives. Both screens then announce it, and the next stage opens.

## The old ticket window

Look along the seaward edge of the yard. There’s an old packet office with six empty spaces under the sill. One person can stay by the tally and the other can work at the pallet. Fit a part or bring a crate and look at the wall again. A split grey block remembers local stone, two dark nail heads remember a local board and a diagonal chalk stripe remembers a delivery from Seabrook.

Each pair belongs to one stage. Within the pair the local work is first, as on the pallet. The pattern remembers which materials you used, even after the scaffolding comes down. The board keeps track of individual contributions. You can finish the job any way you like.

The first repair takes down the cross braces. When the deck is ready, the shutters come off and you can see the old press and timetable. Come back after dark when the ramp is open to see the light on the paper. The window tells the history of the landing. There’s no ticket to buy there.

The first time you open the ramp, listen for a catch releasing and three notes. On later visits there’s a much quieter sound under the gangway as the water tugs at a fender. The pennants overhead wear the two colours from the boat loft. Each side of the office has space for three shapes. Play a welcome on the bay bells. The side facing the yard keeps your first tune. Look back from the water after playing a different tune to see which pattern has changed.

## Planned one-day construction and visible stages

When the crew delivers the last timber crate for a funded stage, start construction. It completes **24 island hours later**. If the timber arrives before the funds, mark it as staged and start the clock when the last coins arrive. For example, a funded hand-in on Day 8 at 15:00 finishes on Day 9 at 15:00. Use a shared island timestamp so a skipped night advances the clock normally and a restart restores the same completion time.

Show the current work and the estimated finish on the tally board and crew guide. Keep regular jobs available while the wharf is under construction. Each stage gets a readable scene change at the start and an outcome on completion.

| Stage | While work is underway | What players see when it finishes |
| --- | --- | --- |
| Brace the landing | Staged braces, a work trestle and temporary scaffolding at the damaged landing. The road barrier is still down. | Capped steel piles and timber stringers surround the cleared landing. The crew can see where the deck will go. |
| Lay the new deck | Bundles of planks and uninstalled rails beside the yard, with the braced structure visible. | A continuous deck and side rails reach the berth. An *Opening soon* sign makes the next step clear. |
| Open the ramp | The new deck is visible behind the barrier. The gantry lamps and sign are being fitted. | The barrier lifts, scaffolding comes down, the gantry lamps light, and the service board shows **Ramp open**. The driveable surface opens with that visual change. |

Save the stage and its finish time on the host. Apply the completed scene and collision once when the island clock reaches the finish time. Both crewmates see the same result, including after sleep, reconnect, or restart. Keep older saves’ finished stages and staged supplies. In [#52](https://github.com/brylie/mission-island/issues/52), test delivery and funding in both orders. Return the next morning and again at the measured finish time to compare the site from the yard and the truck approach. Have a crewmate rejoin while work is underway and check the same estimate and scene from both screens.

## At the tally board

Walk up to the board from the yard. The uprights stop a walker without blocking the truck’s lane. Face the board and use **E** to choose among three targets.

- **Read the ferry tally board.** Shows the stage in hand, coins and timber given so far, who gave each part, the next step and every finished stage with its contributors. This is what a press with no choice does, so **E** alone never spends the crew bank.
- **Donate coins from the crew bank.** Gives up to five coins toward the stage, capped by what the stage still needs and what the bank holds. The donor is recorded.
- **Order timber crates from Seabrook.** Available when the stage still needs timber, no delivery order is running and the depot crates are idle. The order places as many crates as the stage needs on the **Seabrook timber stack**, on the verge south of the main road at about (20.8, 6.6).

Without aiming at either small control, press **E** to read the board. An order reserves the remaining spaces and prevents your partner from using local parts there, so decide together. Aim at the brass coin slot or the paper slip, or read the middle of the board and choose an action from the open tally. The tally follows work at the pallet while you read. The board shows a coin bar and a parts bar. Each filled cell takes the colour of the crewmate who gave it, and three pips at the top show finished stages. The stacked timber on the yard pallet grows with each crate.

## Using local parts

Before ordering crates for a stage, walk to the low pallet in the yard. With a piece of timber in a pocket, choose **Fit** there. A board from the windfall or Wren’s materials work fills one place. Stone fits the first and last stages and takes priority there when carrying both. It leaves precious boards for the middle stage. If you have just one suitable piece, you can fit it and order the remaining crate. No money changes hands for fitting parts.

Both methods share a ledger. The first accepted order reserves the open spaces until the freight is stacked. A repeated request for the previous spot cannot spend another piece. A hand-fitted part gives no driving credit. The timber slip and the little stacks on the pallet show the remaining need and the parts already there.

## Hauling timber

The timber rides in the depot crates. Load them onto the flatbed at the Seabrook stack, drive back along Harbor Depot road, pull into the yard and set each crate down within 4 m of the yard pallet at (−21.5, −24). The prompt reads **Stack timber for the ferry repair**. The crewmate who sets a crate down is credited with it and earns the usual hauling XP.

While timber is on the way, the job board refuses delivery orders, because those orders use the same crates. Market orders still work. Timber can always be stacked, so a haul never blocks the board for long.

## Co-op roles and recovery

A solo player can donate, order, load, drive and stack. In a pair, one player can drive while the other loads and stacks, or one can earn at the market while the other hauls. Either player can donate the shared coins.

- **Simultaneous presses.** Each donation includes the stage, till balance and exact offered amount. Each order includes its stage and the number of unfilled spaces. If another hand has just changed those terms, take another look before committing. Once a need is met, the option disappears.
- **Disconnects.** Nothing about the project is held by a player. A carried timber crate follows the usual carry rules: the carrier keeps it through the reconnect grace period, then it drops where they stood. The partner can pick it up and stack it. A crate lost in deep water or sent back by an unsafe respawn returns to the depot, and it can still be stacked at the yard.
- **Late joiners.** The tally board, the mission card and the terminal itself are all built from the shared state.

## The restored ramp

Until the last stage is finished, the barrier is a solid across the full lane. Once the ramp opens, the barrier gives way to a landing deck from z −36 to −46.8. The deck rises gently from 0.02 m to 0.14 m above the waterline, in steps shallow enough to walk. The flatbed drives straight on, and its shore check stops it dry at the end of the deck. The crew walks the deck without wading. The scenery, physics and walking surfaces all read the same barrier and deck shapes from `src/ferry-repair.ts`.

## Three bells home

Take the skiff from Mara’s dock or swim out. Cross close to any of three anchored buoys. Each has a different shape, sound and colour. At the end of the ramp someone can step up to a matching plate and press **E** to call that bell. It lights up. A swimmer or a passing skiff adds a harmony if that light is still shining. Call a different bell to change your mind. The call stays available after leaving the ramp, so a solo player can do both jobs. Two players can also swim separately or paddle in tandem.

The first visit to each buoy in a round adds a note. No time limit or wrong sequence. On the third, listen for a ship answering the same tune. *Kestrel* crosses the outer bay beyond the skiff boundary. Her signal flags change order. Read the tune on the board or listen back at the Weather Boat behind the cottages. The loft keeps the first song. The ship flies the latest, with the three emblems in order. Bram remembers both tunes. Try a new route together and let a different player lead. No job, payment or extra island is required to play the bells again.

| Mark | Buoy, x and z in m | Call plate x at z −45.97 |
| --- | --- | --- |
| Kite ◆ | −43.5, −71 | −32.02 |
| Star ★ | −30, −91 | −30 |
| Sun ● | −20, −76 | −27.98 |

The host counts an entry from outside 4.65 m for an occupied hull or 3.2 m for a swimmer. The visual mooring yields to the hull. A stationary player cannot earn another note by disconnecting. A player already inside must leave and return. The [crossing code](../../server/bay-bells.ts) handles both crew slots even when two different bells ring on the same tick. Once a song ends, further crossings in that tick cannot start another.

## Saved state

After restoration, the optional `ferryRepair.tune` keeps a pending call, up to two partial notes, and the first and most recent complete songs. Each note records island time, the player who passed, whether they paddled, and any second paddler and caller. The host checks identifiers, order, time bounds and distinct bells on load. The processor seeds its previous positions on join. The sound player seeds its last played times silently on first receipt. Older restored terminals start with all three bells waiting.

The host saves the stage, a ledger of coins and crates for each stage and each crew slot, the timber still on the way, and the island time when service was restored. Version 5 added the ferry repair. The optional fitted parts list identifies which entries in the per-player crate totals came from local work. No list means all came on the truck or by hand from Seabrook. Version 4 and earlier saves start the repair untouched. The host rejects a save whose progress does not add up:

- a finished stage that did not exactly meet its needs,
- a current stage that has overshot,
- a local part without a matching space for its contributor, a stone deck or an unknown material,
- more timber on the way than the stage needs,
- a restored terminal without its restoration time.

A truck saved on the restored ramp parks on the deck after a restart.

## Playtest

Live checkpoints for `npm run playtest`:

| Scenario ID | Starting condition |
| --- | --- |
| `ferry-charter` | Open with no orders. Fit local stone, then have a partner at the board call for one crate or use another part instead. |
| `ferry-approach` | The project is open and the crew stands by the flatbed on the return road from Seabrook. Stage 0, barrier down. |
| `ferry-yard` | Stage 2. The flatbed is parked in the yard and two timber crates wait behind it. Stack them to finish the timber for the stage. |
| `ferry-bells` | On the open ramp and beside the skiff at dusk. Ring three bells together. |
| `ferry-restored` | The ramp is open. The flatbed waits on the straight, facing the terminal. |

The Workbench has two landscape views, **Ferry approach from Harbor Depot road** and **Ferry freight yard and tally board**.

**Find the ramp from the truck.** Give a first-time driver the flatbed at `ferry-approach`. Use the usual third-person driving camera, with the map closed and route markers hidden or ignored. Ask: “A ferry is bringing our next load. Where would you drive to meet it?” The passenger observes without giving directions.

1. Before restoration, the driver should identify the landing by the time they pass the yard entrance and reach the striped barrier. Record where they first recognised the ramp, the cue they used, any wrong turn into the yard or toward the fishing dock, and any hint they needed.
2. After restoration (`ferry-restored`), swap drivers and repeat the approach. The flatbed should continue straight onto the ramp. On the way back toward town, it should be able to pull into the side yard for unloading while the approach stays clear.

**Two routes to a stage.** Fund one stage by hauling depot orders, and another by fishing and farming. Record the minutes and island days each took, using the [economy sheet](../design/starter-economy.md).

**Edge cases.**

- Press **Donate** on both clients at the same moment with only a few coins left to give. Check that the stage takes exactly what it needed.
- Disconnect while carrying timber, finish the haul with the partner, and reconnect. Check that the haul was credited once.
- Restart the host between stages. Check that the tally, the terminal stage and each contributor's share all survive.
