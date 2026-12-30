# Olivia’s Play Garden

[Play in your browser](https://wiltaylor.github.io/liv-game/)

Six illustrated games for little hands. Tap a picture to begin, tap the koala for help, and use the house to come back. The speaker turns all sound on or off. Nothing is timed and there are no scores or losing screens.

[![The garden menu with a koala and six illustrated games](docs/garden.webp)](https://wiltaylor.github.io/liv-game/)

| Game | How to play |
| --- | --- |
| Bubble Pop | Touch a floating bubble. Every fourth pop reveals a visitor. |
| Feed Bunny | Find the food in the thought bubble. Tap Bunny to hear a clue. |
| Little Artist | Choose a colour and draw with fingers or a mouse. Tap a stamp, then the paper. Undo also brings back a cleared picture. |
| Animal Farm | Tap the cow, pig, sheep, horse, duck or hen to hear its call. |
| My Garden | Tap each pot to plant a seed and water it. Once all three flowers bloom, the arrow starts a fresh garden. |
| Shape Match | Tap the shape that fits the silhouette. Tap the silhouette for a spoken clue. |

## On a phone or tablet

Scan this card with your phone camera or [open the game](https://wiltaylor.github.io/liv-game/) in a browser.

<a href="docs/play-on-phone.png"><img src="docs/play-on-phone.png" alt="QR code for Olivia’s Play Garden" width="280"></a>

For a home screen icon, use **Add to Home Screen** or the browser’s install option. Keep the first visit online while the game downloads its pictures, voices and sounds. Once the browser has saved them, the game can open offline. Clearing site data also removes offline files, the last picture, the garden and the sound preference.

The name Olivia is part of the public game. The game has no sign-in, advertising, analytics or backend. It saves the drawing and garden in this browser only. All artwork, audio and fonts are served with the game.

## Run locally

Install [just](https://just.systems/) and Node.js 24 with npm. From this directory, run

```sh
just run
```

The first run installs the locked dependencies. Open the Local URL that Vite prints. On a phone connected to the same trusted Wi-Fi, open the Network URL for that Wi-Fi adapter. The development server listens on all IPv4 interfaces. Use Ctrl+C to stop it.

| Command | Purpose |
| --- | --- |
| `just check` | Type-check and lint the source and tests |
| `just build` | Build the static website in `dist/` |
| `just preview` | Build and serve the production website |
| `just test` | Build, install Playwright Chromium and test desktop and phone interactions |

For local offline testing, open the preview on `localhost`. Service workers require a secure context, which the public HTTPS site provides on phones. For additional engine coverage, run `npx playwright install firefox webkit` and then `CROSS_BROWSER=1 npm test` after building. The tests exercise the production site under the same `/liv-game/` path as GitHub Pages.

## Project guide

- `src/main.ts` registers the games and handles the menu, hash navigation and browser Back.
- `src/games/` holds the game logic, layout and animations. Bunny and Shape Match share the matching rules.
- `src/shared/` handles sounds, the koala, idle hints, effects and local saves.
- [Artwork notes](docs/artwork.md) describe the illustration sheets and assets. The locally served Fredoka and DynaPuff fonts are covered by the licences in `public/`.
- `scripts/build-worker.mjs` lists the final build files and gives each release its own offline cache. Close open game tabs and reopen the game online to pick up a new installed version.

## Publishing

GitHub Pages uses GitHub Actions. The [workflow](.github/workflows/deploy.yml) builds and tests pull requests. A passing push to `main` publishes `dist/` to [the live game](https://wiltaylor.github.io/liv-game/). To run the same end-to-end checks against the public site, use `GAME_URL=https://wiltaylor.github.io/liv-game/ npm test`.
