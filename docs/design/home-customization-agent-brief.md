# Make a home on Juniper

**Implementation brief · Playable cottage trial · Last tended 2026-12-25**

Amber and Blue now have [personal patios and storage](../mechanics/ferry-green.md#your-own-patio) and share Kit’s catalogue and the crew bank. Start with the [development observations](../playtests/findings.md#2026-12-20--home-shop--a-chair-for-each-cottage) and gather the [family’s feedback](../playtests/juniper-family.md#make-a-home-on-juniper). The [shared site survey](juniper-island.md#reserve-a-shared-home-plot) is on hold. The [floor-plan trial](#floor-plan-trial-on-the-shared-plot) is still planned, on each player’s own lot.

Use the first slice below as the reference when checking the current game. Review Juniper on current `origin/main` before extending it. Treat the Juniper master plan and subsequent developer decisions as the current authority. Record any new player-facing rules or ownership decisions in the handbook alongside the implementation. [Juniper master plan](juniper-island.md) · [Decisions](decisions.md) · [Architecture](../architecture.md)

**Direction since 2026-12-25.** Each player gets a separate home on a [198 m² lot](juniper-island.md#homes-with-room-to-grow). The shared plot described below is on hold. Wherever this brief says “shared plot” or “shared home”, read “the player’s own lot”. Each player edits their own home, and the other can visit.

## What the player should experience

Start with each player’s cottage and give the crew a shared home plot they can build up over time. Do a job, earn crew coins, see what is on offer at the household shoppe, then take something home and make it your own. A visit from a crewmate should make the difference visible. A chair is somewhere to sit, a lamp changes the evening, and a plant looks at home in the yard. As players progress, they can furnish rooms, change the exterior and layout, grow a garden, or add space for something they enjoy doing. Give both players room to express their taste through separate rooms or corners inside one shared home. Keep an ordinary day at home satisfying before and after the ferry opens.

## Start from what already works

Walk from Amber and Blue to Kit’s workshop on Ferry Green. Buy or switch a room finish, visit both garden rooms, and try moving and storing a piece on the shared lawn. Inspect the host purchase and yard handlers, their save fields, the showroom and the Workbench study before deciding what to extend. The current build already has a walkable showroom with catalogue access and dawn-based finish rotation, individually customized garden rooms, and shared lawn placement. Use that shop, the existing crew bank, and the same catalogue and placement rules wherever they fit. Existing purchases, shared memories, house access and the shared lawn should survive the extension. [Ferry Green and garden rooms](../mechanics/ferry-green.md) · [Crew progression and ownership](progression.md#what-belongs-to-whom) · [Workbench](../workbench.md)

## First playable slice

Use the existing cottages and Kit’s shoppe. For this first trial, give each cottage one clearly identifiable personal furnishing area at its existing garden room or threshold. Use a small assortment with distinct functions, such as a usable seat, a warm lamp, a potted plant and a finish. Include an affordable first purchase within reach of ordinary paid work. Keep something personal to choose or rearrange on the first morning, before earning coins.

1. **Browse.** Let players look at the item in the showroom or use the catalogue. Show its price, availability, ownership, intended indoor or outdoor use and which home receives it. Start with a dependable basics shelf and a small rotating selection drawn from shared island time. Show when the selection changes. Opening, inspecting and previewing are free.
2. **Buy.** An explicit confirmation spends crew coins and grants the item once. Both players can see the shared balance and what the purchase was for. Send an unplaced item to home storage so the player can leave the shop and decide where it goes later. Keep owned items available for reuse when the display changes.
3. **Place and live with it.** Preview the footprint and rotate, move, store or cancel. Explain why a position is invalid. The owner can place it and the partner can visit and use an ordinary affordance such as sitting. Keep a clear route to the street, bed, chest and wardrobe. Committed changes are visible to both players and survive a restart.
4. **Care for it.** Try one optional, short action such as dusting a shelf, weeding a bed, or touching up paint. Show the difference in the scene. The player can leave it for another day and still use the home. Use the playtest to choose which care actions are worth expanding.

**Ownership for the cottage trial.** Each player edits their own cottage furnishing area. Both can visit and use ordinary furnishings. Keep the shared lawn available for edits by either player. Spend from the shared bank under the existing purchase rules, and label the recipient in the confirmation. The larger plot is a later jointly edited home with household storage. Choose how personal belongings move during the move-in design. Model access by home or plot so the current trial can continue while the shared site is surveyed.

The existing furnishing areas are a trial of placement controls. On the shared plot, validate access, conflicts and cost instead of requiring a particular mix or size of rooms and outdoor spaces. At Kit’s, test browsing, trying a chair and walking past another customer using the [shop walkthrough](juniper-island.md#walk-the-shop-before-settling-its-size).

## Grow from that slice

| Follow-on | What to make playable |
| --- | --- |
| **Exterior and garden** | Paint, trim and porch details. Add bounded placement for beds, paths, planters and outdoor furniture. Give plants a home by considering light, shelter and the island’s existing ecology. Keep plots and their footpaths legible in the surrounding village. |
| **Rooms and layout** | Test one small room addition with a top-down floor-plan view, a clear material cost and a finished room the crew can walk through. Place walls along floor edges and doors and windows in wall openings. Use the same dimensions for the preview and the finished home. |
| **Household shoppe and economy** | Grow the range into furniture, plants, appliances, decorations, paints and building materials as players find uses for them. Give an appliance one clear interaction when introduced. Use tested job payouts to price basics and longer projects. Keep required construction supplies available through a dependable route. Use rotating stock for variety and keep purchased items available at home. |
| **Upkeep** | Add cleaning, dusting, weeding and repainting where they make a noticeable, satisfying change. Keep homes usable between visits. Compare paint as a creative choice and as a touch-up. Let the crew help with care when invited, and see whether the activity earns a return visit. |

Advance one playable change at a time. The furnishing slice can proceed at the current cottages. The master plan supplies the survey targets and access requirements for the shared plot, with roughly **1,440 m²** gross area for the crew to divide as they choose. Keep the home, garden, patio and yard flexible. A player can skip outdoor features entirely. Test a spacious home with no garden and a smaller home with generous outdoor space on the same plot. Let the crew convert between uses without losing their stored belongings. Keep prices, rotation cadence, the catalogue range and expansion costs provisional until a crew tries them through ordinary play. [Shared home plot in the master plan](juniper-island.md#reserve-a-shared-home-plot)

## Floor-plan trial on the shared plot

1. **Draft from above.** Add a small room to a starter home by placing floor and wall segments and snapping a doorway and a window to their walls. Show room dimensions in metres, the cost, the route outside, furniture clearance and which changes affect existing objects. Let either player walk away from a draft or make changes before committing.
2. **Build once and walk it.** Validate the whole edit on the host. A room needs a usable route to the exterior, and doors need clear space on both sides. Wall and door conflicts, blocked exits, occupied construction space and pieces outside the plot should produce a specific on-screen explanation. An accepted edit spends the shown materials once and updates the walls, openings, walking collision, camera and furniture placement together. If both players edit, show whose plan changed and let a stale plan reopen against the current layout.
3. **Prove the room is livable.** A can draft while B compares the size from the yard. Swap roles, carry a chair through the new doorway and look through the window from inside and out. Check two players passing, the garden route, a cancelled edit and an over-budget edit. Rejoin after one player commits and confirm the same layout, furnishings and remaining materials. Keep compatibility with the shared doorway and interior rules as the village opens more buildings. [Interior capacity across the island](juniper-island.md#interior-capacity-across-the-island)

## Host, saves and controls

- The host owns price and stock checks, purchases, edit permission and committed placement. Resolve the buyer and recipient through the existing crew and home rules. Make each successful purchase one durable change to both the balance and the home’s inventory. Handle double submits and two buyers reaching for the same last item without double charging, overselling, or creating a duplicate grant. If a day turns while a catalogue is open, refresh the offer and ask the player to confirm the new choice.
- Extend the existing save and placement contracts with stable catalogue, home and item identities as needed. Derive visual geometry and collision from the same data. Reconnection or a restart restores purchases, storage, arrangements and any committed upkeep. A cancelled edit or a disappearing connection leaves the last committed arrangement usable. Verify a save that already owns furnishings and room finishes.
- Support keyboard as well as pointer placement. Give the preview, rotation, confirmation and cancel a clear path, keep labels readable without relying on color, and preserve a safe walk out if someone moves an item near a door. Use the existing Workbench furniture study and a disposable scenario to reproduce the same starting conditions. Review the final result at the normal gameplay camera and in two live clients.

## Acceptance and handoff

**First family playtest.** Let one player earn a payout while the other browses Kit’s shoppe. Together choose an affordable item and name whose home it goes to before confirming. The owner places it and the partner visits and uses it. Swap roles, try one care action, and come back after the next dawn. Ask each player what they changed, what they would buy or build next, and whether the care felt worth doing. Repeat the main path solo.

**Regression checks.** Exercise the normal host commands for purchase confirmation, concurrent or repeated requests, an expired listing, insufficient funds, a moved or stored item, an invalid placement and a rejected edit of another player’s plot. Verify the total spent, item recipient, placement and access on both clients after an interruption and an actual host restart. Try an older save with existing room finishes and pieces on the shared lawn.

Report the first playable change with the scenario or save used, before and after views, automated results, the family observations still to gather and the next decision the playtest informs. Update the matching mechanic and design records. Follow the project’s review workflow before handing off implementation. [Family playtest guide](../playtests/juniper-family.md) · [Shared review workflow](../playtests/review-workflow.md)
