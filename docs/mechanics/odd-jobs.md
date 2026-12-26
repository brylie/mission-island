# Odd jobs and callouts

**Mechanic spec · Playable on Juniper · Last tended 2026-12-26**

Odd jobs are paid work outside the story. They give every island day a few things to do, whether or not the crew is following a storyline. There are two kinds:

- **Odd jobs** are pinned to the harbor board. Three go up at each dawn: usually two familiar ones and one that only turns up sometimes.
- **Callouts** are surprises. Something happens somewhere on the island, such as a small fire, a missing walker or a loose ewe. The crew may answer it or carry on with their day.

The [yard slate at Island Farm](farming-and-market.md#odd-jobs) has its own short list of repairs, cleaning and painting. Those jobs pay into the same bank, but they do not count towards these crafts.

Board jobs and callouts start once the crew has finished the starter shift. Game writers often call this *side content* or *repeatable, emergent content*. We use the island's own words.

## What the crew gets

| Reward | How it works | Why |
| --- | --- | --- |
| Coins | 4 to 8 for the crew bank, paid once when the job is finished | A harbor order pays 6 to 10. An odd job is usually shorter, so it usually pays less |
| Craft | Each job counts towards one of five crafts: shore work, woodcraft, town work, farm work and rescue | Familiar work leads somewhere |
| Trust | A resident trusts the crew one point more after the first odd job for them, and again after the fourth | Steady help is noticed. The third point, which makes the crew trusted, still needs a [favor](resident-favors.md) |

Craft levels are **New to it**, **Handy** (2 jobs), **Skilled** (5) and **Old hand** (10). Handy opens harder work: trail ribbons in woodcraft and the tower kit in rescue. From Skilled up, every job in that craft pays one coin more. The crew guide lists the levels under *What the crew has learned*. Craft and coins belong to the whole crew.

If the crew has broken a promise to a resident, trust from odd jobs waits until that is mended.

## The jobs

| Odd job | For | Craft | Coins | When |
| --- | --- | --- | ---: | --- |
| Tide line tidy | Mara | Shore | 4 | Any day |
| Parcel run | Bram | Town | 4 | Any day |
| Lamp round | Tove | Town | 5 | Any day |
| Fire point check | Bram | Rescue | 4 | Any day |
| Dry kindling | Kit | Woods | 5 | A dry day |
| Runaway net floats | Mara | Shore | 4 | After rain |
| Leaves in the drains | Wren | Town | 5 | After rain |
| Thirsty seed trays | Ines | Farm | 4 | A dry day |
| Trail ribbons | Wren | Woods | 6 | Handy in woodcraft |
| First aid for the ridge | Tove | Rescue | 8 | Handy in rescue |

| Callout | Craft | Coins | When | At least |
| --- | --- | ---: | --- | --- |
| Hot ash fire | Rescue | 6 | No wildfire, no rain | 7 days apart |
| A walker is missing | Rescue | 8 | No wildfire | 4 days apart |
| A ewe on the loose | Farm | 6 | Any day | 3 days apart |
| Branches on the path | Woods | 5 | During or after rain | 2 days apart |
| Washing on the wind | Town | 5 | Fresh wind | 2 days apart |

Each has one or more sites, and a job never uses the same site twice in a row when it has another. The spots within a site are drawn too, so the fifth beach tidy is not the first one again. The list is data in [`odd-jobs.ts`](../../src/worlds/starter/layout/odd-jobs.ts).

## Doing the work

**On the board.** Take a job at the harbor board with empty hands. The crew has one board slot: a [harbor order](crew-orders.md) or an odd job, never both. An odd job can be set aside at the board for free. It stays pinned up until dawn and keeps what is already done or in a pocket, and both players are told. **Why:** either player can press the button, so it must not throw away a partner's work. A job the crew has taken lasts until it is finished, through sleep and restarts.

**Gathering.** Each thing lies at a gold ring and a gold map dot. Press **E** to pick it up. Small things go in a pocket, so a tool stays in hand. Take them to the teal ring and press **E**. Two players can split the beach. The job pays when the last piece is in.

**Rounds.** Do one thing at each marked spot. The last one finishes the job.

**The yard fire.** A bin of hot ash is burning, with sand buckets beside it. Fill a bucket with **E**, walk to the fire and throw it with **E**. Two to four buckets put it out. An extinguisher works too. The fire grows while nobody fights it, but it never spreads beyond the bin. Its heat keeps everyone about a metre away. Rain beats it down.

**The missing walker.** The map shows a ring around the place where they were last seen, never the walker. Boot prints inside it point the way, and each set makes the ring smaller. The card also says how far off the ring is and which way the last prints point. Within about 18 metres the walker calls, and the message says which way. Press **E** to lead them home. They follow in your steps and hurry when you get ahead. If you sit in a vehicle, swim or fall asleep, they stop and wait for you to come back.

**The loose ewe.** Fetch the feed bucket from the meadow gate, find Burnet and rattle it with **E**. Walk home. If anyone runs near her while she follows, she bolts a few metres and has to be fetched again. She turns up on open ground somewhere near the place the callout names, and drifts slowly towards the flock while she waits. **Why:** an animal should not stand on one fixed spot.

**Finding the place.** The small map shows the whole island until a player reaches the job's ground. Then it closes in on that ground and names it. The search ring keeps its true size, but is never drawn too small to see. In Island view (**C**), a label marks each piece of work. **Why:** on the whole-island map a 34 metre ring is only about 7 pixels wide, and five pieces of litter merge into one dot.

## If nobody answers

A callout waits seven minutes of play with somebody awake. Then the residents settle it and say how: Bram smothers the fire, or Burnet hears the flock and walks home. The same happens if the crew sleeps. It costs no coins and no trust. **Why:** a surprise should be an invitation. A penalty would turn it into a chore, and a child who was fishing would feel they had failed. The card says that helping is optional.

Once a player has worked on a callout, it waits ten minutes from the last bit of progress. Then the residents finish it in the same way. Hearing the walker call does not count as work. **Why:** an urgent callout holds back wildfires and other callouts. If walking past could claim it, one forgotten search would stop them for good.

## When things appear

The host decides, so both screens always show the same day.

- Each dawn the host draws the board from the save's own seed and the day number. The same save always gives the same day, so reloading never changes the offers.
- On each day after the first, the host makes one draw for a callout at some point between 09:00 and 15:00. About one day in three stays quiet. **Why:** a surprise that comes every day is a timetable.
- A missed day is never replayed. Sleeping through a week does not bring seven notices.
- Yesterday's jobs are less likely today, so the board does not repeat itself each morning.
- Juniper's weather repeats every three days: two with a shower and one dry. Dry-day jobs go up only when no rain is due before dusk. Leaves and floats can go up on the other days, once it has rained.
- Only one urgent thing happens at a time. A scheduled [wildfire](fire-watch.md) waits for a yard fire or a search to end, and the other way round. After an urgent callout, the next wildfire waits at least two days. No callout starts during the dark walk home with Jo on [West Track](west-track.md).

## Seeing who has it

A sand bucket, feed bucket, first aid kit or parcel hangs from its carrier's right hand on both screens, so a partner can see who has it. Smaller finds go in a pocket and are not drawn. The carrier waves with the free left hand. The load is out of sight while its carrier rides, sits down or swims, and while that hand is busy with a crate, a basket, tea, rescue gear, a wheelbarrow or a game. The carrier still has it. A hidden sand bucket blocks nobody, because each player can fill their own. There is only one feed bucket, and a partner can take it over once it has been left idle for a minute. To throw sand, first set down anything else you hold. Board a vehicle with a bucket and it stays behind, while a parcel or kit travels with you. You keep a parcel or kit until you deliver it, fall asleep or leave the game. If the crew sets the job aside at the board, it goes out of sight until someone takes the job again. The [crew art page](../design/crew-character-art.md#hang-a-prop-from-the-palm) explains how it is held.

## What survives

| Event | What happens |
| --- | --- |
| A player leaves or reloads | What they carried goes back to its spot. Someone they were leading waits. |
| A carrier falls asleep, or drives off with sand or feed | The thing goes back to its spot. A partner can also take over a feed bucket after a minute without progress. |
| A guide stands still for a minute | The walker or ewe waits, and either player can lead. |
| The host restarts | The board, the active job, the callout, craft levels and trust are all restored. |
| An older save | It gets a seed and its first board on the next tick. |
| A later version drops or changes a job | The save still loads. Only the job that no longer fits is let go. |
| Two players press the same button | The first press counts. The job pays once. |

## Solo and pair

Every job can be done alone. A pair can split a beach, search from both ends of the ring, or have one player carry sand while the other sprays. Three jobs are really for one pair of hands: the parcel, the tower kit and the ewe. A partner can only keep company, or take over when the first player stops. A second role for these is an open question.

## Try it

- Checkpoints `odd-jobs`, `odd-fire`, `odd-search` and `odd-ewe` start beside each kind of work. See [CONTRIBUTING](../../CONTRIBUTING.md#run-a-live-playtest-scenario).
- In any playtest build, open **Options** and use **Start odd job** to start any job on demand.
- Automated checks are in `test/odd-job-*.test.mjs`, `test/game-odd-jobs.test.mjs` and `test/game-callouts.test.mjs`.

## Where the island differs

The real practices behind this work are in [searching for a lost walker](../field-guide/practices/lost-walker-search.md) and [small jobs that keep a place working](../field-guide/practices/small-jobs.md). Both pages list what we simplified.
