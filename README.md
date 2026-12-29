# Fishing Life

<img src="public/logo.webp" alt="Fishing Life logo" width="480">

A 2D fishing game that runs in the browser, on a computer or a phone. It is in English and Bahasa Melayu.

**[Play it here](https://suhailazmin.github.io/fishing-game/)**

- 80 kinds of fish in 4 places, each with a giant trophy to land
- Rods, reels, lines and bait to buy, and hats, boats and an aquarium just for looks
- Challenges, orders from villagers, fishing trips and a Daily Trip that is the same for every player
- Day, night, rain and rare events that change what bites

## How to play

1. **Cast:** hold to fill the power bar, then let go. Longer casts find rarer fish.
2. **Wait:** don't press until you see the red **!**
3. **Hook:** press quickly when it appears.
4. **Reel:** hold to reel in, and let go to ease off. Keep the marker in the green.

Use the mouse, a finger or Space. The [full guide](docs/how-to-play.md) has everything else: special moves, bait, prices, trips, all the keys, and more.

Progress is saved in your browser, and clearing its data deletes it. See [how to back up your game or move it](docs/how-to-play.md#back-up-your-game-or-move-it).

## Install it like an app

It then opens in its own window, and works without internet after the first visit.

- **Android and computers (Chrome or Edge):** press **Install app** on the title screen, or choose Install in the browser's menu.
- **iPhone and iPad (Safari):** press Share, then **Add to Home Screen**.

## Run it on your computer

You need [Node.js](https://nodejs.org/) (the game is built with version 24).

```sh
npm install
npm run dev
```

Then open the address it shows, usually http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the game and updates it as you edit |
| `npm run typecheck` | Checks the code for type errors |
| `npm test` | Checks saved games, the game rules, drawings and translations |
| `npm run build` | Checks the code and builds the game into `dist` |
| `npm run preview` | Runs the built game |

## The code

It is written in TypeScript and drawn on an HTML canvas, with Vite as the build tool and no game engine. Apart from the pictures in `public/`, all art and sound is made in code.

| Path | What is inside |
| --- | --- |
| `src/config.ts` | Fish, gear, places, prices and all balance settings. Start here to change how the game feels |
| `src/game/` | The rules of the game, with no drawing code |
| `src/render/` | Everything drawn on screen |
| `src/audio/`, `src/input/` | Music, sound and vibration; mouse, touch and keyboard |
| `src/account/` | Logging in and saving online. See [docs/accounts.md](docs/accounts.md) for the setup |
| `src/main.ts` | Connects the parts and runs the game |
| `tests/` | The tests, with real saves from older versions |

## Publishing

Every push to `main` runs the tests, builds the game and updates the live page through GitHub Actions. If a test fails, the live page stays as it was.
