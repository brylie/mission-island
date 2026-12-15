# Harbor gull landings

**Design and craft · Updated 15 December 2026.** [Field guide](field-guide/places/dock-gulls.md) · [Juniper plan](design/juniper-stewardship.md)

## Two views from the jetty

Stop at the foot of the timber pier by Mara. Point **V** at the pile on the skiff side and adjust with **W A S D**. The first watcher can record the bird with **E**. A partner can walk along the deck or row past while the watcher stays on shore. Listen for toes leaving wood and watch for a second bird looking up. A person alone can wait for an undisturbed departure or walk up and watch from the normal camera. There is no reward for frightening birds.

The shared notebook records one *Dock gull*, the moment and place. If you hold the reticle steady after the note, the bird stays in the readout. A distant shoal still needs a clear line. Each 100 ms the lens compares previously recorded subjects with new ones. A known target can win a contested aim only within 32 cm of its centre, or within its normal focus radius if smaller. This keeps the broad area of a familiar landmark from swallowing nearby discoveries. These are aiming tolerances. The lens does not trace every feather, person or branch.

## How the crew agree

Five piles support the same five individuals. During daylight they take independent rests and fly out over their own side of the water. A bird turns on its post before opening its wings and comes back facing the jetty. Departure and landing depend on the sky, the play clock, the pile and earlier visits. Rain and low light shorten the journey. At night the flock rests quietly after completing any committed flights.

- The host in [pier-gulls.ts](../src/simulation/pier-gulls.ts) reads connected, awake crew, positions, recent strides, throws and skiff speed. The two sides of the pier can respond differently. A startled bird can alarm adjacent neighbours. A bird alarmed by the flock cannot pass the response on. The intervals and circles of attention are game choices. A crew member can move more quickly than a turning gull.
- Each snapshot carries a departure in motion seconds, a shelter flag and an optional cause per post. Both cameras, the notebook and bird calls sample the same smooth route. The current plan finishes before another starts. Changing day length preserves short actions. Rest advances the scene and chooses a fresh set of visits. Rejoining a live game picks up the flight. Restarting a host resets these transient plans and keeps the notebook.
- The [wing sections](../src/assets/geometry/gull.ts) specify the arc from shoulder to outermost feather and the matching fold over the bird’s back. As span turns back and the leading edge rises, thickness rotates inward to keep the surface facing out. Two wings share a dynamic mesh. Rest skips the vertex updates. The head scans and blinks independently of the landing crouch. Feet stay on their pile as the wings fold.
- Two generated strokes follow the flap period, with an earlier toe scrape, a softer second stroke and a short, uneven call. The same departure picks the voice at both ends of the pier. Simultaneous departures share the available level. Each listener hears the result from their own camera.
- The [reference photograph](https://commons.wikimedia.org/wiki/File:European_Herring_Gull_standing_%28side_profile%29.jpg) by Skullical, CC0 1.0, was compared beside the model in Workbench. Look at its raised chest, tapered back, toe spread and contrasting bill. Our younger bird simplifies the pattern to broad bands that stay legible in motion. No photograph is bundled with the bird.

## Replay the motion

Choose **Circuit → Juniper · approach at 2 s** in [Harbor gull landing](http://localhost:5173/workbench.html#harbor-gull). Switch **Bird** between Pearl and Mottled. Each has a different rest and flight time in the Juniper scenes. Both take off toward the same side of the study post. The visitor is a timed input. Scrub from two to six seconds to see the bird tense, pivot, spread its wings and lift. Switch to **Juniper · quiet** for an undisturbed rest with takeoff at 18 s. The **Landing study** and older setup links below retain the original timing and heading used for Saltwind’s Brinewick quay. The lift sites retain their soaring flight.

In Landscape Workbench, the Juniper pier uses the same post choices and routes with a fixed sky and no visitors. The clock follows the shot even while you scrub. Six visits per bird repeat only after a full landing, with no reset on the hour. **Listen here** auditions those flights from the camera. The living crew reaction needs a game.


Run Vite from this branch on the default port. Find the single bird under **Ecology → Animals → Harbor gull landing**. Press **Play** or scrub. **Follow gull** keeps it framed so you can see the feet and outer wing tips.

- [Clear-noon glide at 23.00 s](http://localhost:5173/workbench.html#harbor-gull?setup=%7B%22version%22%3A1%2C%22name%22%3A%22Harbor+gull+landing%22%2C%22camera%22%3A%7B%22alpha%22%3A0.48%2C%22beta%22%3A1.26%2C%22radius%22%3A2.35%2C%22fov%22%3A0.72%2C%22target%22%3A%5B0%2C0.79%2C0%5D%7D%2C%22time%22%3A23%2C%22options%22%3A%7B%22sky%22%3A%22clear%22%2C%22follow%22%3Atrue%7D%2C%22grid%22%3Afalse%2C%22wireframe%22%3Afalse%7D&light=daylight)
- [Wet flare at 37.35 s](http://localhost:5173/workbench.html#harbor-gull?setup=%7B%22version%22%3A1%2C%22name%22%3A%22Harbor+gull+landing%22%2C%22camera%22%3A%7B%22alpha%22%3A0.48%2C%22beta%22%3A1.26%2C%22radius%22%3A2.35%2C%22fov%22%3A0.72%2C%22target%22%3A%5B0%2C0.79%2C0%5D%7D%2C%22time%22%3A37.35%2C%22options%22%3A%7B%22sky%22%3A%22wet%22%2C%22follow%22%3Atrue%7D%2C%22grid%22%3Afalse%2C%22wireframe%22%3Afalse%7D&light=daylight)
- [Wet touchdown at 38.35 s](http://localhost:5173/workbench.html#harbor-gull?setup=%7B%22version%22%3A1%2C%22name%22%3A%22Harbor+gull+landing%22%2C%22camera%22%3A%7B%22alpha%22%3A0.48%2C%22beta%22%3A1.26%2C%22radius%22%3A2.35%2C%22fov%22%3A0.72%2C%22target%22%3A%5B0%2C0.79%2C0%5D%7D%2C%22time%22%3A38.35%2C%22options%22%3A%7B%22sky%22%3A%22wet%22%2C%22follow%22%3Atrue%7D%2C%22grid%22%3Afalse%2C%22wireframe%22%3Afalse%7D&light=daylight)
- [Dusk rest at 42.00 s](http://localhost:5173/workbench.html#harbor-gull?setup=%7B%22version%22%3A1%2C%22name%22%3A%22Harbor+gull+landing%22%2C%22camera%22%3A%7B%22alpha%22%3A0.48%2C%22beta%22%3A1.26%2C%22radius%22%3A2.35%2C%22fov%22%3A0.72%2C%22target%22%3A%5B0%2C0.79%2C0%5D%7D%2C%22time%22%3A42%2C%22options%22%3A%7B%22sky%22%3A%22dusk%22%2C%22follow%22%3Atrue%7D%2C%22grid%22%3Afalse%2C%22wireframe%22%3Afalse%7D&light=daylight)
- [Clear push-off at 4.50 s](http://localhost:5173/workbench.html#harbor-gull?setup=%7B%22version%22%3A1%2C%22name%22%3A%22Harbor+gull+landing%22%2C%22camera%22%3A%7B%22alpha%22%3A0.48%2C%22beta%22%3A1.26%2C%22radius%22%3A2.35%2C%22fov%22%3A0.72%2C%22target%22%3A%5B0%2C0.79%2C0%5D%7D%2C%22time%22%3A4.5%2C%22options%22%3A%7B%22sky%22%3A%22clear%22%2C%22follow%22%3Atrue%7D%2C%22grid%22%3Afalse%2C%22wireframe%22%3Afalse%7D&light=daylight)

In **Landscape Workbench → Scenic view → Harbor gulls at the pilings**, watch the same animation in context. The first three dock links have the same camera. Some birds have landed while their neighbors are still in flight.

- [Juniper dock at clear noon](http://localhost:5173/workbench.html?view=1&focus=-44.5%2C-34&target=-44.5%2C1%2C-34&orbit=-2.41%2C1.31%2C12.5%2C0.72&sky=12%2C0%2C35.2&display=0%2C0#landscape)
- [Juniper dock at wet noon](http://localhost:5173/workbench.html?view=1&focus=-44.5%2C-34&target=-44.5%2C1%2C-34&orbit=-2.41%2C1.31%2C12.5%2C0.72&sky=12%2C1%2C38.2&display=0%2C0#landscape)
- [Juniper dock at dusk](http://localhost:5173/workbench.html?view=1&focus=-44.5%2C-34&target=-44.5%2C1%2C-34&orbit=-2.41%2C1.31%2C12.5%2C0.72&sky=18%2C0%2C39.8&display=0%2C0#landscape)
- [Juniper overview](http://localhost:5173/workbench.html?view=1&focus=-35%2C-36&target=-35%2C4%2C-36&orbit=-2.41%2C0.88%2C38%2C0.76&sky=12%2C0%2C21&display=0%2C0#landscape)
- [Saltwind quay](http://localhost:5173/second-island.html?view=1&at=-284.85%2C4.1%2C-215.3&eye=-293.42%2C6.52%2C-222.25&pose=1.570796%2C0%2C1%2C0%2C0%2C0&orbit=1.570796%2C0.25%2C9%2C0&tour=0%2C0%2C0%2C0&time=37.1&site=ferry&weather=daylight)

## Regression checks

At wet noon and 5 seconds the old path applied a 90% rest pose in midair. To reproduce it, serve baseline `df12e9f` and open [the original roost-facing shot](http://localhost:5173/workbench.html?view=1&focus=-7.7%2C28&target=-7.7%2C5.25%2C28&orbit=-1.77%2C1.31%2C9.1%2C0.72&sky=12%2C1%2C5&display=0%2C0#landscape). Press **Play** to see the wings hanging down while the gull still translates. Open the same shot on this branch to verify the old animation is gone, then use the dock links to see the birds land on their new supports.

The deterministic tests check heading and motion across trajectory joins, stationary feet through settling, exposed wings in flight, staggered departures, both sets of perch supports, and a live weather change during a circuit. The matched wet-noon clips cover 5–12 seconds in both builds from the original roost-facing camera. A separate clip covers 35.2–42.2 seconds at the updated dock in steady rain. An independent viewer’s read of the motion at full speed remains to be recorded.

[Harbor gull issue #65](https://github.com/brylie/mission-island/issues/65) · [Fauna library #60](https://github.com/brylie/mission-island/issues/60)
