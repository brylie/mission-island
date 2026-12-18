# A long day on Juniper

**Player guide and engineering note · Playable · Last tended 2026-12-18**

A summer afternoon should leave time to argue about which road to try, turn around for a bird or spend half an hour at home. No real-time appointment is required. Everyone in the crew sees the same clock, including someone who joins during an outing.

## Choosing the pace

A normal new game takes 60 real minutes for a complete dawn-to-dawn cycle. It starts at 06:00, so the first sunset comes half an hour later. To take a shorter outing, start the host with `MISSION_ISLAND_DAY_MINUTES=20 npm run dev`. Use a whole number from 8 to 60. The server stores the choice on the next save. Stopping the host pauses the world. The calendar continues with the host running even when everyone closes their browser. A fire waits out that absence. A daytime rest vote at the loft tells the other player to meet at the loft and names the evening destination. The old eight-minute day still runs in a legacy world unless the host chooses a new pace. Most live checkpoints use eight minutes unless explicitly overridden. The three Lantern Water night studies start on the hour-long summer clock. Headless simulations start on that quick clock too.

Behind Amber cottage the shared loft has two berths. Approach your own from the centre aisle at the foot of the bed. Press **E** to rest until 17:27. When someone holds one of the Weather Boat lines, standing in line with its free partner offers that rope first. Move to the footboard or aim at the bunk to rest. Everyone connected needs to agree at their own berth or beside a blanket in either camp. Move or press **E** again to cancel while waiting. The short interval until sunset leaves time to walk outside. From 18:00 until dawn, the berths and front doors offer a night's sleep. One player alone can do both. The decision to wait expires when the light reaches its destination. Disconnecting releases a crew seat from the vote.

In the [old Westfell shelter](ferry-green.md#a-night-beyond-west-track) or [Mountain Camp](../juniper-walks.md#a-walk-someone-remembers) to its northwest, use either blanket. At Mountain Camp, aim at the book by the door to read before turning in. A camper can wait for a friend still on the way. All connected players must agree again before sleeping through the night. If everyone is in one of the two shelters you can go on to dawn at 17:27, even if you are in different shelters. Otherwise the ordinary night window still opens at 18:00. A vote to see the evening can never turn into a vote to skip it.

Your character lies back on the loft mattress or a camp blanket while waiting. The cottage door shows a small bed as your eyes close. Once everyone agrees, the view darkens, then opens with a sleepy blink in the new light. A key, click or scroll skips the blink. Try **E** during the blink after an afternoon rest. You should wake in the evening with no second vote pending. Press **E** again at a sleep spot once night rest is available to start a new vote. Movement works on the first press. Reduced motion uses a short fade.

The view looks across your camp blanket from inside the shelter while you wait. If both of you approach the same blanket, the first sleeper keeps it and the second takes the free one. The blankets fit different heights. A sleeper settles with their head on the pillow and bends their knees to keep their heels on the bed. The Westfell bolster sits forward of the print. The loft and mill are too far apart to see at once, so their lamps share a single warm light for the room and crew.

The host sends a single `rested` notice when it changes the clock. The renderer holds the previous view just long enough to show the last person settling down, including on solo outings. The host keeps simulating. Neither the pose nor the transition moves the saved player or replays on reconnect.

## When the doors glow

Walk up from the swimming dock at Lantern Water towards the big red mill. From about **17:42 to 21:40** Sol plays short pieces on seven strings at the counting desk. Look for two little picks and listen for a wooden tap beneath the high notes. Try walking out into the yard in the quiet between phrases. Can you hear the next one start? One of you can keep an eye on the pool while the other looks for a clue in the cloth behind Sol.

This is an evening habit. There’s no job to accept or record to make. The food and bench are part of the room. You can stand together at the front. Sol has no conversation or trust level.

## What changes speed

The calendar still has 480 units per day, beginning at dawn. The [clock](../../server/island-clock.ts) advances by the physical tick times eight divided by the host's day length in minutes. This keeps old timestamps usable.

| Follows | Examples |
| --- | --- |
| The calendar | Shower, dry spell, catchment flow, cresting water, tide, weather-driven wind, daylight, time to leave for work, night lighting, dated observations, trust history, dawn post, fire scheduling, recovery and the passenger's visit |
| Active play | Vehicle and animal steps, flight, watering and sunlit growth, rope springs, catching fish, fire spread and spray, chat, input and disconnect timers |
| A synchronised animation clock | Waves, gull poses and the positions the notebook checks, ambient sounds and local effects. Sleep skips their phase. Physical movement never has to catch up hundreds of paused seconds. |

Residents leave at the same hour but walk at their usual speed. Refill delays and music convert short durations into calendar units. A change of pace preserves the remaining wait for a material. Rest advances the calendar once. The island checks dawn restocking and the new weather, then resumes ordinary simulation. It doesn't simulate an afternoon of fire spread, unwatered crops or animal footsteps in a frame. Crops still grow by real, sunlit time in play. A sleeping crew can miss a shower or a particular evening, but accepted favors and shared letters remain open.

[Clock regression tests](../../test/summer-day.test.mjs) compare old saves, a fresh host, player votes, three paces and the walk to work.

## The loft almanac

Walk up to a bunk to hear what kind of evening to expect. On the eve of a Rose Moon or a starry night the berth label gives a day of notice. Neither needs a quest. From the swimming pier, face up the valley beyond the crossing and look up a little after eight in the evening. Leave your hands off the controls. From this pier the field journal waits until you raise the binoculars. Listen for little answers from both banks and the occasional call from behind you. Return in another light or wait with a friend for the bats to disappear.

| Night from a new save | Evening |
| --- | --- |
| 1 | Pearl full moon |
| 2–4 | Waning gibbous, last quarter, waning crescent. Expect later appearances. |
| 5 | No lunar disc, bloom, ground light or reflected path. Look for stars and windows. |
| 6–8 | Waxing crescent, first quarter, waxing gibbous |
| 9 | Rose Moon above the old race |
| 10–16 | The same sequence back toward pearl |

Every dawn advances one step. The phase stays the same through midnight. The clock in the save is enough for the next host and a returning crew to reconstruct it, including older worlds. Adjusting the day length changes how long a visit takes without changing the phase at a given island time. See [the field guide](../field-guide/processes/night-sky.md) for what inspired it.
