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
  "ground": "#07091c",
  "thumbnail": null,
  "motif": "flower"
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
| `accents` | yes | One to three `#rrggbb` ink colors. |
| `thumbnail` | no | `null`, a root-relative image path, or an `https` image URL. If it is missing or fails to load, the motif is drawn. |
| `motif` | no | Plate geometry when there is no thumbnail. One of `flower`, `sri-yantra`, `metatron`, `spiral`, `merkaba`, `star-tiles`, `iris`, `kiln`. Defaults to `flower`. |
| `ground` | no | `#rrggbb` plate background. Each motif has a default. |
| `original` | no | Set `true` when the game is not a krunked-fpv remaster. The card says Original, and the footer credit does not cover it. |

## Mark a game live

1. Set `"status"` to `"live"`.
2. Set `"playUrl"` to the deployed game, for example `"https://impulsebsd.github.io/impulse-circuit/"`.
3. Push to `main`.

`"coming-soon"` keeps the plate in the cabinet and does not link `playUrl`, so a game that is not deployed yet does not look like a broken link. `sourceUrl` stays available either way. `"live"` without a usable `playUrl` is treated as coming soon.

The hero buttons in `index.html` repeat the current live links for browsers with JavaScript disabled. With JavaScript, `games.json` replaces them.

## Credit

The footer credits remasters only: remasters from krunked-fpv originals. An entry with `"original": true` is not part of that credit.
