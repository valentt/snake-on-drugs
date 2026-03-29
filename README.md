# Snake On Drugs

A psychedelic twist on the classic snake game. Harvest glow-pellets, stretch the organism, and try to keep your head while the arena melts around you.

**[Play now](https://valentt.github.io/snake-on-drugs/)**

## How to play

Arrow keys or WASD to steer. Space to pause. On mobile, use the on-screen controls.

Pick your dose before starting:

| Dose | Effect |
|------|--------|
| **Microdose** | Subtle drifts, gentle color shifts |
| **Full dose** | Board warps and mirrors, trails get weird |
| **Hero dose** | Full sensory chaos, good luck |

The arena periodically enters "trip" phases where the board rotates, zooms, mirrors, and shifts hue. Higher doses mean longer trips, shorter cooldowns, and stronger effects. Your score amplifies the chaos.

## Running locally

No build step needed. Open `index.html` directly, or:

```
node server.js
```

Then visit `http://localhost:3000`.

## Tests

```
node --test
```

## Tech

Pure vanilla JavaScript, zero dependencies. CSS custom properties drive all visual effects (rotation, zoom, warp, hue shift, mirror). No canvas, just DOM grid cells with CSS transforms.

## License

MIT
