# Impulse Games

Browser arcade for Bryan's games. The site is static files at the repository root. GitHub Pages serves `main` with no build. `.nojekyll` keeps Jekyll from touching those files.

Live titles today: [Impulse FTL](https://impulsebsd.github.io/impulse-ftl/), [Impulse Cards](https://impulsebsd.github.io/impulse-cards/), [Impulse Circuit](https://impulsebsd.github.io/impulse-circuit/), [Impulse N-Fred](https://impulsebsd.github.io/impulse-n-fred/), [Impulse Skybreaker](https://impulsebsd.github.io/impulse-skybreaker/), [Impulse Tato](https://impulsebsd.github.io/impulse-tato/), [Impulse Bonk](https://impulsebsd.github.io/impulse-bonk/), and [Impulse Arena](https://impulsebsd.github.io/impulse-arena/). Arena is an original first-person wave shooter: Crucible, Flue, and Cooling Yard; Rivet, Cinder, and Lance; a Kiln Warden every fifth wave; touch twin-stick and gamepad. It is not a krunked-fpv remaster.

## Add a game

Edit [`games.json`](games.json). Append one object to the `games` array. The array order is the order on the page, and live entries in that order become the hero play buttons.

```json
{
  "name": "Impulse Example",
  "slug": "impulse-example",
  "tagline": "One short line.",
  "playUrl": "/impulse-example/",
  "sourceUrl": "https://github.com/impulsebsd/impulse-example",
  "status": "coming-soon",
  "accents": ["#7af0ff", "#e4c27a"],
  "original": false,
  "screenshot": {
    "src": "screenshots/impulse-example-1280.webp",
    "srcset": "screenshots/impulse-example-640.webp 640w, screenshots/impulse-example-1280.webp 1280w",
    "width": 1280,
    "height": 720,
    "alt": "Impulse Example gameplay"
  }
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `name` | yes | Card title. |
| `slug` | yes | Unique. Becomes the card id. |
| `tagline` | yes | One short line. |
| `playUrl` | yes | Root-relative path (`/impulse-example/`) or `https` URL. Used only when the game is live. |
| `sourceUrl` | yes | `https` URL of the repository. |
| `status` | yes | `"live"` or `"coming-soon"`. |
| `accents` | yes | One to three `#rrggbb` ink colors for the card border and title glow. |
| `screenshot` | no | Gameplay image. `src` is the 1280-wide WebP, `srcset` adds the 640-wide variant, and `alt` describes the shot. |
| `original` | no | Set `true` when the game is not a krunked-fpv remaster. The card says Original, and the footer credit does not cover it. |

## Refresh screenshots

`scripts/capture-screenshots.mjs` opens each live game, drives it into play, and writes `screenshots/<slug>-1280.webp` and `screenshots/<slug>-640.webp`.

```bash
npm install playwright-core
CHROME_PATH=/usr/bin/google-chrome node scripts/capture-screenshots.mjs
```

Pillow writes the WebP files. Each file is kept under about 150 KB.

## Mark a game live

1. Set `"status"` to `"live"`.
2. Set `"playUrl"` to the deployed game, for example `"https://impulsebsd.github.io/impulse-circuit/"`.
3. Push to `main`.

`"coming-soon"` keeps the plate in the cabinet and does not link `playUrl`, so a game that is not deployed yet does not look like a broken link. `sourceUrl` stays available either way. `"live"` without a usable `playUrl` is treated as coming soon.

The hero buttons in `index.html` repeat the current live links for browsers with JavaScript disabled. With JavaScript, `games.json` replaces them.

## Credit

The footer credits remasters only: remasters from krunked-fpv originals. An entry with `"original": true` is not part of that credit.
