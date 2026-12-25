# The school and its bell

**Type · mechanic and room contract · Juniper Island · Playable · Last tended 2026-12-24**

The red schoolhouse by the court is the second building in Seabrook you can walk into. Its door is open all day and night. Inside are four shared desks, a reading corner, a table of things people found, and the rope that rings the bell on the roof.

## Ring the bell

1. Walk in from the court. The rope hangs ahead of you, to the right of the blackboard, with a red, cream and blue grip.
2. Press **E** to ring. The bell swings under its green roof, and the rope moves with it.
3. The prompt says **Let the bell slow down** until you can ring again. Either player can take the next turn.

Anyone outside can see the bell swing and hear it across the village. Nothing is won or lost by ringing it. It is a way to say "come here" without a map marker.

## How far is the bell?

The blackboard sets a small experiment. It needs two people. One player rings. The other stands a long way off with binoculars (**V**) and watches the bell. Start counting at the end of the first swing, when the clapper hits. Stop when the sound arrives. Multiply the seconds by 340, then check your answer with the binoculars, which show the distance. Aim at the school’s roof or wall, because the rangefinder does not read the bell tower. The game delays the sound by the real travel time, 343 metres each second, so the count means something.

| Where you stand | Distance | Delay |
| --- | --- | --- |
| On the court | About 15 m | Too short to notice |
| Across the village | About 100 m | 0.3 s |
| The best range for the experiment | About 200 m | 0.6 s |

Do not count from the first movement. The bell takes about half a second to swing out before the clapper hits, and that would add 160 metres to your answer. The clapper hits again about every second, so only the first stroke counts. These times are short. A stopwatch helps, and so does ringing more than once.

From 40 m away, a caption also tells you when the first stroke reaches you. It works with the sound off, so a player who can’t hear the bell can take part.

The bell carries for 420 m. In a rough check of the terrain, 9 of 15 dry places 200 m away had a clear line to the belfry, and none of 10 did at 300 m. The delay is real. The loudness is a choice. It falls until about 180 m, then holds just above the open wind, and fades out over the last 40 m. Surf on the south shore can cover it. [How sound travels](../field-guide/processes/sound-and-distance.md) explains the science and says what the game leaves out.

## Sit, read and look

Press **E** at any of the eleven chairs to sit. Eight face the board, one is the teacher’s and two are in the reading corner. Aim at the board to read the lesson.

Three things lie on cards by the east window. Each note is shown only to the player who looks, so two people can look at different things.

- **Two cones** from Pinewoods. One is whole. A red squirrel ate the other.
- **A rope end** from the first bell rope. The five who worked the old ferry made it from a mooring line, so the school could still call people in. They are the same five whose cups hang in [Tide Tea](tide-tea.md).
- **Sea glass** from Driftwood Beach.

Each one points to a place on the island where you can go and look for yourself. Nobody teaches here yet. A teacher would need a home, a routine and something to say first.

## How the room is built

[One plan](../../src/assets/geometry/school-room.ts) holds the walls, windows, furniture and chairs. [Tide Tea](tide-tea.md#how-the-room-is-built) explains how a plan becomes walls, collision, seats and camera limits, and how to add another room.

| Part | Size | Why |
| --- | --- | --- |
| Shell | 10 × 8.4 m, about 78 m² of floor | Four desks for two, with a clear way round them |
| Door | 1.7 m wide | At 1.3 m, players caught on the frame |
| Ceiling | 3.75 m | A schoolroom feels taller than a shop, and the kites need space |
| Windows | Two in every wall | Daylight from each side. The court and the wood stay in view |
| Floor | Level with the paving outside | No step to trip the camera or a wheel |

The rope hangs beside the board. In two earlier places by the door it blocked the view from the back desks, or hung behind the camera, so you could not see what you were pulling. Beside the board it is ahead of you as you walk in. The bell swings from side to side, because that is the clearest direction to see from the court and the village.

A plain **E** beside a desk sits you down. Aim at the board to read it. You can also read it from a chair near the board, without standing up.

## Host and saves

The host records one number: the time of the last pull. Each screen works out the swing of the bell, the movement of the rope and the time of each stroke from that number, so both players see the same bell. Only the moment you hear it differs, because you may stand in different places. The host ignores a pull for the first 3.4 seconds, until the clapper has struck for the last time. An earlier wait of 2.6 seconds let the old ring strike once more in the middle of the new swing. The rope keeps its prompt during that time. In an early version the prompt vanished, and a quick second press sat the player on the nearest chair. A screen that learns of the pull late takes that time off the delay, so the sound still matches the swing. If part of the ring has already gone by, it starts from the right moment inside the ring, not from the first stroke. The caption for a far player follows the same rule. While the bell rings, its direction and loudness follow you as you walk, so the school never seems to jump behind you. The pull is not saved. A loaded game starts with a still bell.

## Check it

`node --experimental-strip-types --test test/school-room.test.mjs` covers the door, the way to each chair, a late update, a shared pull, the private notes and the delay. In the [Workbench](../../workbench.html#house), choose **Island houses → School** and drag **School bell** to step through the swing. **Island sounds** plays the bell with its real delay and loudness at the distance you choose. For pictures, run `npm run capture -- --preset school-inside,school-bell-rope,school-evening`.

The live checkpoint **Seabrook · Ring the school bell** starts both players outside the door.

With two players, ring while one of you walks away towards the harbour. When do you first notice the delay? Can the far player find the belfry with binoculars?
