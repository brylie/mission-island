# Tide Tea

**Type · mechanic and room contract · Juniper Island · Playable · Last tended 2026-12-26**

The teal shop on High Street is the first building in Seabrook you can walk into. Its door stands open all day and night. There is no loading screen, because the room is part of the same island. Someone in the street can look through the glass and see who is at the table.

## A cup together

1. Walk in and cross to the counter. Five tins stand on it: heather honey, rosehip, garden mint, matcha latte and chai latte. The menu is chalked beside the door and behind the counter.
2. Aim at a tin and press **E** to pour. The tea is free. You carry it on a small tray, standing upright, with a hand at each end.
3. Walk up to any chair and press **E** to sit. The cup goes on the table.
4. Press **E** to take a sip. The tea in the cup drops a little each time. If your partner is at the same table with tea left, the prompt becomes **Raise a cup together**. Your cup goes up and waits about seven seconds. When your partner presses **E** to join, both cups lift at the same moment. If nobody joins, you take the sip alone. Press **E** again if you would rather not wait. A quick double tap counts as one press, so it can't end the toast by accident.
5. After three sips the cup is empty. Move to stand up, and it goes back to the counter.

A little white [steam](../field-guide/glossary.md) rises from the tea and thins out as it climbs, as real steam does. In the game the tea never cools, so the steam looks the same in any weather until the cup is empty.

The two lattes are made with milk from Clover, the cow at [Island Farm](farming-and-market.md). Each has pale foam and a pinch of its own powder or spice on top, so you can tell from across the table what your partner chose. A whisk in its bowl and a milk jug stand by their tins. All five drinks work the same way, and none is better than another, so the choice is about taste. Pouring does not use up milk that the crew has collected, because a free cup should never cost a partner their lunch order. Read [how the two drinks are made](../field-guide/practices/milk-teas.md).

Nobody serves you. Tove lives upstairs and works at the hall, so a shopkeeper would need a home, a routine and something to say before they stood here. The counter serves itself, and two people can pour at once. A cup stays in the room. Walking out, picking up a tool or lifting a crate puts it back with a short message, so nobody has to tidy up.

Look above the dresser for five cups on five hooks. They belong to the five who worked the old ferry in the [village post story](ferry-green.md).

## Holding the tray and the cup

There is one cup. On your feet it rides on the tray. In a chair it stands on the table until one hand lifts it.

- **The tray.** The palms turn up, the fingers lie under the board and each thumb lies along the rail at its end. The tray sits a little below the elbows, so it is lower for a short guest and higher for a tall one. It is 0.52 m wide, a little more than the shoulders of a regular build, so the arms stay close to the body. You can still see it from across the room and from the street door.
- **The cup.** The right hand closes round the side of the cup, with the thumb across from the fingers and the elbow clear of the ribs. It leans with the cup. When you raise it for a toast it waits a little over halfway to your lips, so your partner sees the rim and the handle above the hand. At the lips the hand hides most of the cup from the front, and the lifted arm shows that you are drinking.

Until 26 December 2026 the tray borrowed the hold of a wooden crate. It was 0.76 m wide to suit that grip, the flat palms stood beside it, and one cup of tea bent the knees as if it were heavy cargo. [How the hands were fitted](../design/crew-character-art.md#hands-that-fit-a-prop) explains the numbers.

![Before and after, each for a short, regular and tall guest. Before, the guest crouches with open hands beside a wide tray, and the cup stands on top of a fist. After, the guest stands upright with fingers under a smaller tray and thumbs along its end rails, and the hand wraps round the cup.](../images/tide-tea-holds.jpg)

## How the room is built

[One plan](../../src/assets/geometry/tea-room.ts) lists the wall thickness, openings, furniture and chairs in metres from the middle of the floor. [Walk-in rooms](../../src/walk-in-rooms.ts) turns it into the walls that you see, the walls that stop you, the walls that stop a crate and the walls that stop the camera. They share one list because two lists drift apart, and then a player bumps into air.

| Part | Size | Why |
| --- | --- | --- |
| Shell | 8.4 × 8.4 m, about 65 m² of floor | Room for four tables, a counter with a staff side, and a camera behind the player |
| Door | 1.7 m wide | Two people can pass |
| Ceiling | 3.4 m | The camera stays above a standing head. Jumps stop at the joists |
| Paths | At least 1.2 m past the furniture | A person can pass behind someone who is sitting |

The room’s furniture and lamps are drawn only when the camera is within 26 m. The shell, the clear glass and a plain lining of floor, walls and ceiling always draw, and the room’s lamp lights that lining at any distance. Without it, the outside paint filled the door and windows from further away. The open school then looked bricked up to the player who listens for its bell with binoculars, and the tea shop went dark at the far end of the evening street.

To add another room, give its building a plan and list it beside `teaRoomPlan`. The shared [shell](../../src/assets/walk-in-shell.ts) builds the walls, the open door and the clear windows. Panelling, floor and ceiling follow the size of the building. Seats, collision, cargo, rain shelter, footsteps and the camera follow the plan. The window glass stops the camera, but you can still aim through it. Give each room its own block of seat numbers, so opening one never renumbers another. Add a new chair at the end of its room’s list, because [shared Workbench links](../workbench.md#the-address-of-a-placed-figure) name chairs by their order. Windows can go in any wall, but the door must be in the front, and the building must face north or south. Write every position in the plan from the middle of the floor. The furniture, lamp, chairs and prompts then turn with the building. If something moves when a player uses it, put it where they can see it as they walk up. The school’s bell rope was moved twice for this reason. [Seabrook School](school-bell.md) is the second room built this way. The hall and the clinic come next. They need new front walls first, because their counters fill the whole building today.

## Host and saves

The host decides who holds a cup, which tea is in it, whose cup is held up and when each sip starts, so both screens show the same toast. The cup rises to the sitter’s own lips, whatever their height. Cups are not saved. `broadStreet` in the save records that the village has its larger buildings. An older save without it moves people, vehicles and loose supplies out of the new walls once, and carries on.

## Check it

`node --experimental-strip-types --test test/walk-in-rooms.test.mjs` covers the lots, the door, the counter, the chairs and the older save. It also checks that every tin has its own target at the counter. To add a drink, append it to `teaService.blends`, because the host stores a drink by its place in that list. Leave more than twice `aim` between tins, and add it to `teaRoomMenu`. `test/room-fabric.test.mjs`, run the same way, covers the cup, the lamp after dark, thrown crates at the doorway and the roof windows. `test/tea-hold.test.mjs` checks both holds against the tray and the cup for every build and height, and `test/placed-figure.test.mjs` repeats the checks on the guest the game draws, at all three heights with a regular build. Neither test covers the hand on a cup held up for a toast, so check that in the game. Only the cup, its tea and its toast are shared by the host. Each screen works out the hands for itself. In the Workbench, open the landscape at focus 51.5, 23.6. To check a seated guest, each stage of the cup or the lamp after dark without a second player, [place a figure](../workbench.md#place-a-figure-in-the-landscape). For pictures, run `npm run capture -- --preset tea-room-door,tea-room-inside,tea-room-seated,tea-room-cup,tea-room-evening,seabrook-plan`.

The live checkpoint **Seabrook · A cup together at Tide Tea** starts both players at the open door.

With two players, try one inside and one in the street. Can each see what the other is doing? Does the camera ever hide your own hands at the counter?
