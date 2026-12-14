# A long day on Juniper

A summer afternoon should leave time to argue about which road to try, turn around for a bird or spend half an hour at home. No real-time appointment is required. Everyone in the crew sees the same clock, including someone who joins during an outing.

## Choosing the pace

A normal new game takes 60 real minutes for a complete dawn-to-dawn cycle. It starts at 06:00, so the first sunset comes half an hour later. To take a shorter outing, start the host with `MISSION_ISLAND_DAY_MINUTES=20 npm run dev`. Use a whole number from 8 to 60. The server stores the choice on the next save. Closing the game pauses the world. The old eight-minute day still runs in a legacy world unless the host chooses a new pace. Live checkpoints use eight minutes unless explicitly overridden. Headless simulations start on that quick clock too.

Behind Amber cottage the shared loft has two berths. Approach your own from the centre aisle at the foot of the bed. Press **E** to rest until 17:27. Everyone connected needs to agree at their own berth. Move or press **E** again to cancel while waiting. The short interval until sunset leaves time to walk outside. From 18:00 until dawn, the berths and front doors offer a night's sleep. One player alone can do both. The decision to wait expires when the light reaches its destination. Disconnecting releases a crew seat from the vote.

## What changes speed

The calendar still has 480 units per day, beginning at dawn. The [clock](../../server/island-clock.ts) advances by the physical tick times eight divided by the host's day length in minutes. This keeps old timestamps usable.

| Follows | Examples |
| --- | --- |
| The calendar | Shower, dry spell, catchment flow, cresting water, tide, weather-driven wind, daylight, time to leave for work, night lighting, dated observations, trust history, dawn post, fire scheduling, recovery and the passenger's visit |
| Active play | Vehicle and animal steps, flight, watering and sunlit growth, rope springs, catching fish, fire spread and spray, chat, input and disconnect timers |
| A synchronised animation clock | Waves, gull poses and the positions the notebook checks, ambient sounds and local effects. Sleep skips their phase. Physical movement never has to catch up hundreds of paused seconds. |

Residents leave at the same hour but walk at their usual speed. Refill delays and music convert short durations into calendar units. A change of pace preserves the remaining wait for a material. Rest advances the calendar once. The island checks dawn restocking and the new weather, then resumes ordinary simulation. It doesn't simulate an afternoon of fire spread, unwatered crops or animal footsteps in a frame. Crops still grow by real, sunlit time in play. A sleeping crew can miss a shower or a particular evening, but accepted favors and shared letters remain open.

[Clock regression tests](../../test/summer-day.test.mjs) compare old saves, a fresh host, player votes, three paces and the walk to work.
