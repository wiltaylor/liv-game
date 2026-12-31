# Olivia’s Play Garden

[Play in your browser](https://wiltaylor.github.io/liv-game/)

Seven illustrated games for little hands. Touch a picture to begin, tap the koala for a pointing hand, and use the house to come back. The speaker turns animal calls and sound effects on or off. There are no voices, time limits, scores or losing screens.

[![The garden menu with a koala and seven illustrated games](docs/garden.webp)](https://wiltaylor.github.io/liv-game/)

| Game | How to play |
| --- | --- |
| Bubble Pop | Touch a floating bubble. Every fourth pop reveals a visitor. |
| Feed Bunny | Find the food in the thought bubble. Tap Bunny for a hint. |
| Little Artist | Choose a colour and draw with fingers or a mouse. Tap a stamp, then the paper. Undo also brings back a cleared picture. |
| Animal Farm | Tap the cow, pig, sheep, horse, duck or hen to hear its call. |
| My Garden | Tap each pot to plant a seed and water it. Once all three flowers bloom, the arrow starts a fresh garden. |
| Shape Match | Tap the shape that fits the silhouette. Tap the silhouette for a hint. |
| [Cheeky Parrot](https://wiltaylor.github.io/liv-game/#parrot) | Find the parrot and touch it to send it flying to the next picture. Look for new hiding places each time you revisit the six scenes. |

## On a phone or tablet

Scan this card with your phone camera or [open the game](https://wiltaylor.github.io/liv-game/) in a browser.

<a href="docs/play-on-phone.png"><img src="docs/play-on-phone.png" alt="QR code for Olivia’s Play Garden" width="280"></a>

Tap **Install** in the top left of the game menu. In a short landscape window, look for the download arrow. The game never asks to install while a child is playing.

- **Android** — In Chrome, tap **Install app** and confirm. If Chrome hasn’t offered the prompt, use its **⋮** menu, choose **Install and create shortcut** or **Add to Home screen**, then **Install**.
- **iPhone and iPad** — In Safari, tap **Share**, then **Add to Home Screen**. Look under **View More** if needed. Turn on **Open as Web App** if shown and tap **Add**.

Open the new **Play Garden** koala icon once while online. Let the pictures and sounds download before going offline. All seven games can then open without a connection. Clearing site data also removes offline files, the last picture, the garden and the sound preference.

The installed game asks to open in full screen. On devices that open it in a window and support [full screen after a tap](https://web.dev/learn/pwa/app-design), use the four corners button at the top left of the menu. Some phones keep the status bar visible.

Game pictures respond when a finger touches them, even if it slides before lifting. Taps just outside a picture count too. Home, sound and clearing the drawing still require a complete tap.

If you visited before the Install button was added, leave the game online for a few seconds and refresh. An older installation may need to be added again because Play Garden now has its own app ID. Check the new icon works before removing an old one and keep site data if prompted.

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
- `src/shared/` handles installation, sounds, the koala, idle hints, effects and local saves.
- `public/manifest.webmanifest` uses `/liv-game/` as its stable app ID. A relative ID resolves from the origin, so `./` would collide with other games on the same GitHub Pages domain.
- [Artwork notes](docs/artwork.md) describe the illustration sheets and assets. The locally served Fredoka and DynaPuff fonts are covered by the licences in `public/`.
- `scripts/build-worker.mjs` lists the final build files and gives each release its own offline cache. Close open game tabs and reopen the game online to pick up a new installed version.

## Publishing

GitHub Pages uses GitHub Actions. The [workflow](.github/workflows/deploy.yml) builds and tests pull requests. A passing push to `main` publishes `dist/` to [the live game](https://wiltaylor.github.io/liv-game/). To run the same end-to-end checks against the public site, use `GAME_URL=https://wiltaylor.github.io/liv-game/ npm test`.
