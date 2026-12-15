# Spring above the mill

**Family field trip and build notes · Playable on Juniper · Last tended 2026-12-15**

On the high side of the red meeting house by Lantern Water, listen for a small splash. Look uphill for a pale trunk with a dark hole, a pair of dry beds and two worn brass wheels. Kit remembers playing here. Ask about places to explore when talking at the workshop.

## Where did the water go?

One wheel turns the spout at the rocks. The other moves a whole gutter along two tracks. Up close, the needle and ring painted above each wheel mean Pine and Mill. Try **E** at either one. What can your partner see from below that you can’t see from the spring?

A stream landing short is an invitation to try something. A stream reaching a bed can be left alone. There is no wrong bed. You can work the wheels in either order, change your mind, or leave one person to finish after a friend goes swimming.

Come back in daylight. Both step away from the wheels. Try looking from still ground across the bank, or stand uphill with the pale pine on your right. Look for something moving between the soft green and the pine. A close approach, especially at a run, can interrupt the visit. Keep a little distance and try **V**. If you like keeping a [field journal](mechanics/field-journal.md), **E** while sighting the bird is enough. Nobody has to collect things, sit through a timer, or catch a particular moment.

<details>
<summary>What the bank remembers</summary>

The ledge darkens with water. The surface greens and flowers rise beside it. In quiet daylight a [crested tit](field-guide/highwood-animals.md#crested-tit) can lift a wisp of moss in its bill and carry it up to that hollow. The first delivery leaves green strands there for the crew to see again. A bird that turns back can still bring the material later.

The two beds keep their watered time separately, including across saves and shared rest. Leaving the stream beside one bed won't erase the other. The hollow stays bare until a visitor actually delivers material. At least one person has to come back within 46 m for the visitor to move. The bird shelters on a pine at night and in heavy rain. When two beds are ready, standing by one leaves the other available. A helper at the lower wheel can put both beds out of reach. The crew can leave the spring alone indefinitely.

</details>

## A miniature watershed

The spring at (−479.18, 277.02) sits on a slope above the mill. At its lip the water starts about 20.34 m above the island datum. On the Pine route it passes the joint at 19.87 m and reaches the foot at 18.74 m. The Mill route runs via 19.42 m to 18.45 m. The receiving trough starts 12 cm below each lip. These are sampled ground heights plus the authored supports. The west bank is a separate small seep in the story. It does not change Alder Creek discharge, pond depth or flood risk.

The [bank recipe](../src/assets/geometry/moss-bank.ts) supplies one set of points for artwork, controls, sound, planting exclusions and the flight. Wood is darker just after a switch. Transparent strips carry ripples down the gutter. Narrowing crossed sheets and a small set of travelling droplets stand in for falling water. Compare an aligned joint against the same joint spilling on the ground. The two mechanical voices have different pitch, friction and release. A separate light call comes from the bird as it returns to the pine. These are original [synthesised cues](../src/audio/spring.ts).

## Compare two returns

Open **Spring above the mill** (`#mill-rill`) in the [Workbench](workbench.md). Leave the spring spilling, then compare Pine and Mill at 5, 21 and 34 seconds. Choose **Follow → Crested tit**. Scrub back through the delivery, turn up rain, or switch banks later and follow the second bed. The study keeps the selected sky and an empty bank for a repeatable comparison.

The study plays a quick island day. The [growth rule](../src/moss-rill.ts) needs 0.057 of a watered day to offer material. That’s about 27 seconds on the eight-minute clock or 3 minutes 25 seconds on the usual hour clock. Flowers and moss stand for a much longer change compressed into one outing. A green bed continues to supply material. Neither depletion, nestlings nor a breeding season is simulated.

The host checks reach and which side a player last saw before turning a wheel. Turning one wheel doesn’t invalidate the other. The host writes wet time on a switch and adds any current run when queried, so a time jump needs no growth loop. Saves without this optional state start with the two channels apart. A reload retains the work and the delivered lining. A fresh visiting bird starts at the pine. No mid-flight pose is saved.

The [flight](../src/simulation/mill-flight.ts) uses two boughs on living pines, two rooted landing patches and a grip at the actual bark face of a standing dead tree. It runs in 0.1 s steps. The camera smooths positions between samples. On the way back from the second pine it bends the other way relative to its heading, keeping both arcs on the same side of a third trunk. Short grass on the low approach lets both players see a crest at ground level. Each flower grows in place from its own root. If a changed landscape has lost a supporting tree, the visitor and hollow stay out of that view. See the [regressions](../test/moss-rill.test.mjs) for fall along the runs, separate turns on a shared tick, interrupted visits, returning to a saved bank and silent replay across clock changes.

A short call belongs to the bird returning to its lookout in the clear with an empty bill. Its beak and both listeners use the same [note timings](../src/assets/audio/spring.ts). A sudden visitor won’t leave the last notes hanging at an empty branch. A free spill at the joint has a higher patter. A joined run puts a lower burble at its foot. Their overlapping tails cover the join between different little clusters of drops. The stream and bird use Ambience. The two mechanical clicks use Effects. Muting either channel leaves the painted alignment marks, the moving water and the bird’s gesture in view. The low controls can be reached from any side and have no rigid collision, so the path and old saves remain clear.
