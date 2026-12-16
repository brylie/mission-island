# Mission Island website

**How-to · Local build tested · Last tended 2026-12-16**

The Astro site introduces the alpha and explains how to play at home. GitHub Pages serves static files only. The game and multiplayer host still run from the repository root on the player's computer.

## Local preview

From the repository root, use Node.js 24 and run the following commands.

```sh
cd website
npm ci
npm run build
npm run preview
```

Open the printed address with `/mission-island/` appended. Use `npm run dev` in this directory while editing.

## Publishing

In repository Settings → Pages, select GitHub Actions as the source. The [website workflow](../.github/workflows/pages.yml) builds changes on pull requests. It publishes only the contents of `website/dist` from main on website or workflow changes, or by manual dispatch on main. The site and base in [astro.config.mjs](astro.config.mjs) determine the public preview links and asset paths.

## Keeping the page small

Use actual game captures. These scenes come from build `6738ff4`. For the two-player photos, use the [live playtest](../CONTRIBUTING.md#run-a-live-playtest-scenario) with the field-outing, goldfinch, ridge-soaring and dock-fishing checkpoints. Hide the HUD with the game's dev-capture class. Wind Runners uses the walk-birds Landscape Workbench view. The shoal is a separate recording of the [exploration survey](../docs/workbench.md#exploration-survey) at sea pin 6.

Keep large originals outside Git. The README and social preview reuse the dock JPEG. Use compressed WebP for the other stills. The silent H.264 swim clip runs once when in view, with a still for reduced motion, data saving or unavailable playback. Verify phone crops, the base path and the total size of `dist` before publishing.

On narrow screens, keep both players and the person they are visiting in the frame. Check that the host instructions still explain the four commands when the clone URL wraps.
