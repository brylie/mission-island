# A place worth coming back to

**Type: explanation (craft) · Playable · Last tended 2026-12-16**

The models illustrate how a change of position, wind or light can reveal something familiar in a new way.

## Goal

Imagine finding half a brass bird on a hill. Your partner goes round the back and sees two wings. How could they belong to the same bird? Give two people a reason to compare what they see. Leave enough in the scene for someone out walking alone to make the connection too.

## Technique

**Use the space between things.** Hold up a thumb against a distant tree. Shut one eye and then the other. The thumb seems to shift against the tree. [NASA demonstrates parallax](https://starchild.gsfc.nasa.gov/docs/StarChild/questions/parallax.html) with the same change of viewpoint. Try building an object that only looks whole from one spot.

At [Surveyor’s Secret](../../workbench.html?view=walk-survey#landscape) the body and forked tail sit in a ring on one post. The wings belong to another. Both posts follow the line through two brass footprints. Their offsets along it are 2.1 and 5.46 metres from the mark. Spread the wings, then put the eye 0.57 metres past the mark at ring height. The apparent sizes of the pieces have to match from *there*. The four-second sight is a camera looking at those same pieces. A second player sees the wings open from wherever they stand.

**Show what makes a sound.** In [Fletcher’s account of organ pipes, page 3](https://www.phys.unsw.edu.au/music/people/publications/Fletcher1998b.pdf#page=3), the fundamental wavelength for an ideal cylinder open at both ends is roughly twice its length. The mouth and ends matter. The [Singing Stones](../../workbench.html?view=walk-stones#landscape) borrow the idea of a longer air column giving a lower note. We gave the tallest stone a 196 Hz voice. The four voices form a little composition. The size of a slot in a rock will not predict its pitch.

A narrow silk strip in each slot lets a player see which one is singing. Every 2.85 seconds, sample the same gust pattern that moves the strips. Look forward to the middle of the 3.34-second note, when it will be loudest. Play the voices above the threshold, each from its own slot. Turn the sound off and it is still possible to pick out a run of gusts.

**Leave one thing still.** In the [Moon Garden](../../workbench.html?view=walk-garden#landscape) use the broken blue china as the landmark. Make the flower heads as two sets of matching vertices, buds and open flowers. Blend their positions according to the height of the sun. Recompute the normals and bounds when the flowers move. Reuse that one mesh across the bed. The china, basin and foliage can stay still.

**Let the crew finish the picture.** At [Wind Runners](../../workbench.html?view=walk-birds#landscape), a parent and child on shore see two birds racing. Read the rail, free a string and wait. One wheel turns. The little closed doors invite a second try. A flag hangs where you left the cord. Freeing the other wheel opens the view of two people in the same boat. Check the view from each end and down the middle. At the ends, a worn oval in the grass and doors that slide sideways keep the passengers in view. In the middle, a lone walker can reach both wheels but their shoulders hide the picture. The note in the book suggests taking a step to one side.

Build the blades in the plane of the wheel. Turn the same cross section around the pin four times. Each blade keeps its stripe and shows the same amount of paint. Use different speeds for the two wheels. A push adds two turns over 3.6 seconds with a soft stop. The extra turns are whole ones so the next push starts at the same angle where the breeze left the wheel. The peg sounds once at release and then at full turns while the extra spin wears off. It falls quiet in the steady breeze. The little wheel has the higher voice. These are sound and motion choices for the story.

## Why it works

The same silhouette can be a question from the side and an answer from the front. A ribbon gives away a sound before you can name it. The cup gives two players a way to find the same patch of flowers hours apart. Each place has a detail that can be pointed out without opening a menu.

## What failed

- Looking straight down into the pool was a poor test of the sea star. In the follow view the walker stood in front of it. Moving the bowl, its supporting shelf and the point you examine together gave it room beside the shoulder.
- Testing the shelter from outside missed ferns poking through a wall. Taper only nearby bracken. Check from the bed looking out and from the path looking in.
- A bright flower mesh could disappear in good light. The engine tested an old world bounding box after a change to the vertices. Refresh the world bounds as well as the local ones.
- The strongest strip at the start of a note could be slack by the time the note carried. Sampling at the crest lets the eye follow the sound.
- Walkers and a dropped crate used different floors. A family carrying something up to the treehouse could lose it under the boards. Give the bridge and deck physical supports even when the art is out of view.

Tall stems in front of the wooden theatre hid both passengers at walking height. An oval of worn ground leaves space for feet. Grass and flowers still reach around the sides of the two posts. Stand near the ends to give your partner a view.

## Cost and limits

The [streaming distances](../../src/assets/geometry/curiosity.ts) load a site within 102 metres and keep it until the camera is more than 124 metres away. The gap prevents a quick step backwards and forwards from rebuilding it. Static pieces share batches. The animated pieces need extra transforms or changing vertices. The same geometry is available in Landscape, where there is no crew to leave ribbons or open the wings. The tide changes a single sheltered pool. It never pushes the whole island’s ocean up the cliffs.

## Where it lives

- [Placement and dimensions](../../src/assets/geometry/curiosity.ts), [streaming and disposal](../../src/assets/walk-scenery.ts), [walking surfaces](../../src/curiosity-sites.ts) and [cargo supports](../../src/simulation/walk-colliders.ts).
- [The ridge](../../src/assets/ridge-walk.ts), [the local eye](../../src/survey-lens.ts), [voices](../../src/assets/audio/ridge-song.ts) and [listening](../../src/audio/ridge-song.ts).
- [The birds and flags](../../src/assets/wind-birds.ts), [the two-sided theatre](../../src/assets/wind-theatre.ts), [wheel motion](../../src/wind-runners.ts) and [a reversible preview](../../src/workbench/wind-runner-preview.ts).
- [The flowers](../../src/assets/moon-garden.ts), [the pool](../../src/assets/strand-walk.ts) and [their shared timing](../../src/walks.ts).
- [World conventions](../conventions.md) and [sources](../sources.yaml) under `nasa-starchild-parallax` and `fletcher-organ-pipes`.

## How to check it

Open [Juniper wildlife](../../workbench.html?view=wildlife), enable **Walks** and select a place. Open its 3D view and orbit round the parts. Try **Listen here** and **Play** at the stones. Then visit in the game from the normal follow view. Stand on the footprints and press **E**. Walk off the mark to break the sight. Ask your partner which part of the bird stayed still.

The [optical test](../../test/survey-lens.test.mjs) checks the real camera. The [gust test](../../test/audio-ridge.test.mjs) compares the sound triggers to the vanes. The [approach tests](../../test/curiosity-sites.test.mjs) walk in and back, and the [physics tests](../../test/walk-physics.test.mjs) take a load up the bridge. See [the walks](../juniper-walks.md#a-walk-someone-remembers) for spoilers and a second visit.
