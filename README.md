# Mission Island

**A family co-op game in alpha · 1–2 players · Desktop browsers · Home LAN**

![Two crewmates meet Mara at the fishing dock on Juniper Island](website/public/images/dock.jpg)

A letter is waiting at your cottage. Mara wants a hand with a little boat. You can follow the path to the dock right away, or spend the morning trying to land a glider while your crewmate calls out directions from the grass.

[Explore Juniper Island](https://brylie.github.io/mission-island/) · [Set up a home game](#play-on-your-local-network) · [Player guide](docs/player-guide.md)

| ![Two players looking down from the glider launch](website/public/images/ridge.webp) | ![Carved birds with wheels for wings above the sea](website/public/images/runners.webp) |
| --- | --- |
| **Windstone Ridge** · Find the rising air above the farm. | **Wind Runners** · Free a wheel each to open the little doors. |

## Your first afternoon

- **Take a job together.** Load the flatbed at Harbor Depot and drive supplies to Seabrook. Each crate you hand over earns two coins for your shared bank.
- **Follow a clue.** Look for a split hoofprint or dive through a school of fish. Press **J** to compare discoveries in your field journal. The **Walks** page keeps leads for both players.
- **Leave your mark.** Help Wren mend a gate or bring timber back to the ferry terminal. The host saves the island between visits.

## Play on your local network

Use one computer per player, each with a WebGL desktop browser, keyboard and mouse. Only the host needs [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/en/download) (24 LTS recommended). On that computer, open a terminal and run the following commands.

```sh
git clone https://github.com/brylie/mission-island.git
cd mission-island
npm ci
npm run dev
```

1. Open the **Local** address printed in the terminal. Leave the terminal running. Choose a game name or **Skip for now**.
2. For two players, connect both computers to the same home network. On the host, press **O** and choose **Invite a crewmate → Copy LAN link**. Open the full link, including the port, on the second computer. For solo play, skip this step.
3. Walk with **WASD**, press **E** for the action shown and **F** to board a stopped truck or skiff. Open **Crew guide** for a lead.

If the second computer can’t connect, check that the network allows devices to reach each other and that the host allows Node on your home network. Next time, run `npm run dev` in the same folder. See the [player guide](docs/player-guide.md) for saves and controls.

## Help shape the alpha

Try the [first shared payout playtest](docs/playtests/starter-island-first-payout.md) or [tell us where you got stuck](https://github.com/brylie/mission-island/issues). Explore the [design handbook](docs/README.md), [contributing guide](CONTRIBUTING.md) and [Astro website instructions](website/README.md).
