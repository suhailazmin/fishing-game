# Fishing Life

A 2D fishing game for desktop and phone browsers. TypeScript, HTML canvas and Vite, with no game engine and no runtime dependencies. `docs/how-to-play.md` describes how the game plays, and `README.md` is a short overview.

## Commands

- `npm run dev`: dev server, usually http://localhost:5173
- `npm run typecheck`: type check
- `npm test`: checks that saved games still load, the challenges, relaxed mode, orders, fish in a row, the shells of each fish, fishing trips, the Daily Trip, the tips for special moves, the aquarium, bait, the music, the frame guard, that everything in the config has a drawing, and that every text has a Malay translation
- `npm run build`: type check, then build into `dist/`
- `npm run preview`: serve the build. Offline play only works in a build, not in dev.

The only tests are for saved games, challenges, orders, fish in a row, shells, fishing trips, the Daily Trip, relaxed mode, move tips, the aquarium, bait, music, the frame guard, drawings and translations, and there is no linter. After a change, run `npm test` and `npm run build`, then try the change in the browser at both a phone size and a desktop size.

## Layout

- `src/config.ts`: fish, rods, reels, lines, hats, bobbers, decorations, tanks and things for them, bait, places, goals, challenges and balance numbers
- `src/game/`: rules and state, no drawing or DOM code
- `src/render/`: all canvas drawing
- `src/audio/`, `src/input/`: music (the tunes are in `tunes.ts`), sound and vibration; mouse, touch and keyboard
- `src/storage.ts`, `src/saveCode.ts`, `src/saveScreen.ts`: saving and save codes
- `src/language.ts`, `src/malay.ts`, `src/languageButtons.ts`: English and Bahasa Melayu
- `src/share.ts`, `src/render/sharePicture.ts`: the picture of a catch for the device's share menu
- `src/account/`: login with Google and online saves (Supabase, by plain web requests). `.env` holds the address, public key and Google client ID, `supabase/setup.sql` the database, and `docs/accounts.md` the setup steps
- `src/main.ts`: connects everything and runs the frame loop
- `src/frameGuard.ts`: keeps the frame loop going after an error, and asks the player to reload if it keeps failing
- `public/sw.js`: offline copy

## Conventions

- Put tuning values in `config.ts`, not inline in the game logic.
- Keep `game/` free of browser drawing and input. `Game` receives `random` and `today` as arguments; use those instead of calling `Math.random` or reading the date directly.
- Art and sound are made in code. The only image files are the logo, icons and link preview in `public/`.
- `tsconfig.json` is strict, including `noUncheckedIndexedAccess`.
- Comments and in-game text use short, plain English.
- Menu positions come from `render/layout.ts`, which serves both drawing and press detection. Change them there so the two stay matched.

## Two languages

- The English text is the key. Add its translation to `src/malay.ts` whenever you add or change a text, also in `index.html`.
- `Brush` translates what it draws. Texts with values in them, and texts set in the page, need `say()` from `language.ts`: `say('{count} left', { count })`.
- Malay is often longer. Give `brush.text` a `room` where space is tight, and look at both languages.
- `public/privacy.html` has both languages in one page.

## Do not break saved games

Players' progress is in `localStorage` and in save codes they have copied.

- Do not rename or remove the ids of fish, rods, reels, lines, hats, bobbers, decorations, tanks, things for the tank, baits, places, villagers, move tips, goals or challenges, daily or weekly.
- Online saves hold the same data as save codes (`packGame` in `saveCode.ts`), so the same rules count for them.
- Do not change the `fishing-game.*` storage keys, although the game is now called Fishing Life.
- A new `Progress` field needs `game/types.ts`, `newProgress()` in `game/progress.ts` and `progressFrom()` in `storage.ts`. If `progressFrom` misses it, it is lost on reload.
- Old saves must still load. Give missing values a safe default.
- `tests/ids.json` lists every id that players may have saved. Add new ids to it, and never take one out to make a test pass.
- `tests/oldSaves.json` holds saves written by older versions of the game. Do not edit them. Add one when the saved data changes.
- A new `Progress` field also goes into `fullGame()` in `tests/saves.test.mjs`, and into `DEFAULTS` there.

## Adding a fish

- Add its id to `tests/ids.json`.
- Add it to `CONFIG.fish` in `config.ts`, with a `story` of one or two short, true sentences, and the story in Malay to `malay.ts`.
- Add its look to the looks file of its place (`render/lakeLooks.ts`, `reefLooks.ts`, `iceLooks.ts` or `mangroveLooks.ts`), under the same id. (Eels and rays go in `EELS` or `RAYS` in `render/fishArt.ts`.) The type check will not catch a missing entry, but `npm test` does.
- Add its id to the `likedBy` of one bait of its place, and its name to the bait table in `docs/how-to-play.md`.
- Optionally add it to `SWIMMERS` in `render/underwater.ts`.
- Update the fish count in `README.md`, `docs/how-to-play.md`, `index.html`, `public/manifest.webmanifest` and the goals and medals (`records` in `config.ts`) that use it.

## Adding a bait

- Add it to `CONFIG.baits`, its id to `tests/ids.json`, its name to `malay.ts` and its row to `docs/how-to-play.md`.
- Draw it in `render/baitArt.ts` under the same id. The type check will not catch a missing one, but `npm test` does.
- Bait with a `place` is only sold and used there. Every fish must be in the `likedBy` of exactly one bait of its own place.

## Adding a hat or bobber

- Add it to `CONFIG.hats` or `CONFIG.bobbers`, and its id to `tests/ids.json`.
- Draw it in `render/styles.ts` under the same id. The type check will not catch a missing one, but `npm test` does.

## Adding a decoration or boat

- Add it to `CONFIG.decor`, and its id to `tests/ids.json`.
- Draw it in `render/decor.ts`: in one of the scene functions and in `drawDecorPicture` for the shop. A new boat also goes into `isBoat` there. Look at it in all three places, by day and by night.

## Adding a boost for fishing trips

- Add it to `CONFIG.trips.boosts`, its texts to `malay.ts` and its row to `docs/how-to-play.md`. Its id is only saved until the next Daily Trip.
- A change to boosts, fish or trips also changes the Daily Trip of that day.
- Waiting longer is no bad side, because only casts are counted.

## Adding a tank or a thing for it

- Add it to `CONFIG.tanks` or `CONFIG.tankDecor`, its id to `tests/ids.json`, its name to `malay.ts` and its price to `docs/how-to-play.md`.
- Draw it in `render/aquarium.ts`: a thing in `THINGS`, a tank in `FRAMES`. The type check will not catch a missing one, but `npm test` does. Give a thing a place (`at`) where it does not cover the others.

## Publishing

- A push to `main` deploys to the live game on GitHub Pages. Ask before pushing.
- The site is served from `/fishing-game/`, so use relative paths for files loaded at runtime.
- After changing a picture or `sw.js`, raise the number in `CACHE` in `public/sw.js`.

## Working with me

- Ask before adding a dependency.
- When behaviour or controls change, update `docs/how-to-play.md` too. Keep `README.md` short, and change it only if something it says is no longer true.
