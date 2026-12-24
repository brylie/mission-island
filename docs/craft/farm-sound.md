# Sound from yard to market

**Craft note · Playable on Juniper · Last tended 2026-12-24**

These sounds help a player recognise what job their neighbour just did and where it happened. At the open dairy one player fills the hay rack and hears Clover. A partner at the pump hears the same short call from across the lane. When somebody repairs the packing bench, a cook in Seabrook sees the shared pay in silence. Feeding instructions stay in the yard. Try moving closer with the sound off. The pump, feeders and prompts should still tell you what happened and where to go.

## From a gesture to a place

The [host](../../server/farmstead.ts) includes a cause and sequence number in its news when a shared action succeeds. A rejected second attempt plays nothing. Each browser [checks the message once](../../src/audio/island-audio.ts). This lets the bank update, the words on screen and the sound all follow the same decision. Paused audio does not queue a pile of calls for later. The host can count from one again after a restart. Count a new listening run when a player reconnects or a checkpoint restarts. A player coming back to the same browser tab stays in that run.

The [renderer](../../src/audio/farmyard.ts) locates the cause at a known place, such as the hen bay or the chopping board, unless the news carries a position of its own. It chooses one of four seeded takes using the sequence number. That keeps the number of cached sounds small even after many deliveries. Gain fades to zero by 18 metres. Moving the listener changes the gain and direction of the event without changing its waveform.

**Odd jobs sound where the worker stands.** Their spots are spread from the north fence to High Street, so the news also carries the worker's position. Pegging the rail and straightening tree stakes reuse the mending knocks. Sweeping the court, pulling weeds and clearing the ditch reuse the broom. Packing gravel, bedding stepping stones, painting and buying an improvement are silent. The mending knock would tell a partner the wrong thing, and silence is better than a misleading cue. Packing a hamper uses the basket sound, also when it is only partly filled. It tells the partner that food left the shared shelf. The words and the coins say whether the order is finished.

Listen to the walk as well. Gravel crunches on the farm lane. At the stalls the footstep follows the edge of the stone slab used for the market courtyard.

## Three voices

The [recipe table](../../src/assets/audio/farmyard.ts) gives onsets, pitch, harmonic levels and a little breath. The frequencies and timing are artistic choices for this game.

- **Clover** gets one long note. An animated low-pass filter opens through the middle of the call and closes again. Listen for the muffled start of the moo before the brighter vowel.
- **Bramble** has a pair of quicker, more uneven pulses. A wavering pitch and the short second pulse separate her voice from the cow’s.
- **Poppy and Dot** answer in a cluster of three clucks. A little click and a falling pitch give each cluck a short attack. Each pulse fades on its own.

## Two strokes and a pour

Try **Water pump**, then **Sweeping leaves**. Both use a band of noise. Noise alone made the pump hard to tell from a brush. Each stroke now has a low knock followed by many short, overlapping tones. Each rises in pitch as it dies away. Their start times, pitches and levels vary with the seed. The second stream lasts a little longer. The broom uses three soft noise bursts without any ringing metal.

The same [signal helpers](../../src/audio/dsp.ts) give each surface a different decay. Listen for a low thud when the basket reaches the stall, then for the small high ring of a bottle. Check that the quieter sounds still leave room to hear the person at the next counter.

## Reproduce the comparison

Open [Workbench audio](http://localhost:5173/workbench.html#starter-audio). Choose **Sound layer → Farm to table**, **Solo layer**, seed **2** and a listening distance of **2 m**. Use **Play**, **Repeat** and **Stop**. Change the sound with the seed held fixed. Next try the same action at 12 and 19 metres. Try another seed while keeping the distance fixed.

The [audio tests](../../test/farm-audio.test.mjs) check repeatability, different takes, level, duration, quiet start and end samples, the source position and the cut-off. Use [the live checkpoints](../../CONTRIBUTING.md#run-a-live-playtest-scenario) to judge timing next to footsteps, voices and wind. A waveform test cannot tell whether a child recognises the source.
