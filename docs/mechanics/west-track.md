# West track after dark

**Mechanics reference · Playable prototype on Juniper · Last tended 2026-12-26**

At Pine Elbow, turn around. Can you still see the white edge of the sail you just tied? Someone else will be looking for it from here.

The marked sites, signals and patrol are fictional parts of Juniper Island. This page describes game controls only and gives no real-world emergency advice.

## Two little sails

Open **Crew guide → West track · Above Alder Creek**. During your first shift look below the job instructions. After that shift or once the bend is clear, the trail moves to the top. **Pin West track directions** shows the next clue, distance and direction. When you see “Pass the fork on the way to Rock Turn”, the distance is to the fork. A little forked flag marks the spot on your map. Your partner can keep their own directions. Choose **Unpin West track** to put yours away.

1. Take Fire Road north, turn west towards Alder Creek and head uphill before the ford. At [the long bend](fire-watch.md#the-bend-above-alder-creek), press **E** by the branch and the grate with free hands. Either order works. Kit tells the crew where to find the sailcloth when you finish the second job for the first time. If your crew has already tended both, go straight to the bundle.
2. Follow the white loops west along the road and southwest into the trees. Stand with free hands to collect the bundle and tie either strip. Press **E** at Kit’s two orange rolls. You can take the strips without meeting Kit first. The approach loops and empty bundle disappear as soon as someone takes the strips.
3. At **Pine Elbow**, choose a loop before or after the turn and press **E**. Walk back alone or leave a partner where the bend comes into view. The cloth rustles as it opens into two points. Try **E** at the other loop to move the strip.
4. Continue northwest to **Rock Turn**. Tying the second strip fixes both choices. Those choices shape the route a walker will follow, even if a different crewmate leads the walk later.

<details><summary>What happens at dusk and what stays on the hill</summary>

After two island dawns, watch for a **Crew guide** notice between 18:00 and 22:00. Open the guide to answer. Jo, a photographer, can see a sail from the split pine. If the starter shift or a fire is still active, the invitation waits. A paid board order can stay active. Leave the call unanswered and it can return another evening.

Stand on foot with free hands. Either player can answer for the crew.

- **We’ll guide Jo** opens the walk. Find Jo’s lantern west of the bundle. The light slowly pulses. Close by, a caption says **Jo · Lantern pulsing**. Press **E** for **Show Jo the way**. Stay more than 2 m ahead on the marked path and within 12 m. Jo quickens the pace as the gap opens and slows as you draw close. If Jo stops, go back towards the lantern. Either player can step ahead at the next turn. Wait together at the rock shelter. There is no countdown.
- **Ask patrol to go** sends Jo to the shelter with patrol. After accepting the walk, **Ask patrol to take over** in **Crew guide** ends it for the whole crew.

### Signal at a bend

With a partner, try this at either turn.

1. After greeting Jo, stop together by the lantern. One person presses **E** for **Wait with Jo** so Jo stays put while the other scouts ahead. To change your mind, press **E** again for **Walk on**.
2. The scout goes to the next tied strip, presses **E** with free hands for **Wave Jo over to this sail** and stays there. The wave ends the wait. A scout carrying a parcel or first aid kit for an [odd job](odd-jobs.md) waves with the left hand. While standing still, the scout turns down the trail toward Jo. The camera stays where you aimed it. You can also wave without arranging a wait if your friend is already beside Jo.
3. During a wave Jo keeps a steady walking pace. The companion walks beside Jo, staying within 12 m. If they fall behind, Jo pauses and the wave stays active while they catch up. The wave ends when Jo reaches the bend or the scout leaves the strip. Either way, the companion can step ahead to lead again. Try swapping roles at Rock Turn.

Once you accept Jo’s call, new wildfires wait until you reach the shelter or hand over to patrol. Daylight practice also lets you signal, but fires can still start during practice.

### At the shelter

Once Jo is safe, with you or with patrol, the two sails come down. The worn path, painted timber posts and split pine remain. Your crew remembers both choices. Start a daylight walk and the sails go back up at those same bends until the walk ends. Neither ending costs coins or trust.

Practice is available from 06:00 until 18:00 after either ending. If patrol took Jo home, the pin points to the shelter during practice hours until you earn the print. Choose **Walk with Jo in daylight** and the pin leads back to Jo at the split pine. **End the practice walk** leaves the original ending intact.

The first time you guide Jo all the way in, even in practice, **Walk complete** announces that Jo’s safe. Jo lingers at the doorway as long as one of you stays nearby. You’re free to explore. Another walk is optional.

Press **E** on foot by the shelter for **See Jo’s print**, or open **Crew guide → Jo’s print · Westfell** later. How many silhouettes are in the glow? Look at the forked flags, Pine Elbow on the left and Rock Turn on the right. A flag pointing left means you tied the strip before the turn. Right means after. Later walks keep your first print.

</details>

## What the crew keeps

A regular save keeps the [host’s shared progress](../../server/west-walk.ts) in `greenLife.west`. It records the clearance, bundle, strip choices, marking time and outcome. During a walk the host saves whether Jo has met the crew and how far Jo has walked. Each client uses that distance on the [same marked route](../../src/west-walk.ts). A player can rejoin or take the lead without starting over. The [illustration](../../src/storylines/west-print.ts) uses the saved strip choices and one count, the walkers on foot within 12 m of the shelter on that first arrival. No camera image or player identity is stored in the print. A signal belongs to the current pair. After a disconnect or reload, wave again or lead on foot.

The [forked sail and stitched stripe](../../src/assets/geometry/west-signals.ts) help players recognise the same marker by day, on the night trail and in the print. Each browser [compares strip choices](../../src/audio/garden.ts) between successive snapshots. Tying or moving a strip places a short linen rustle at the chosen rope eye, audible within [14 m](../../src/assets/audio/garden.ts).

[Edit the scene in Storylines](../storylines.md#west-track-after-dark) to change Jo’s words, the wait, evening hours or which endings offer practice. For another story, reuse the [arrival window](../../src/storylines/episode.ts) to test elapsed dawns, hour and conflicts before an invitation. Keep accepted walks independent of the clock. [Live checkpoints](../../CONTRIBUTING.md#run-a-live-playtest-scenario) let you try each part on a disposable island.
