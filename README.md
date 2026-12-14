# Urinal Protocol

A pixel-art mobile game about the unwritten rules of picking a urinal. The whole room is on screen: tap the best spot and see how every choice scores.

Built with Phaser 3, TypeScript and Vite. Runs in the phone browser and can be installed as a PWA.

**Play:** https://parasmanithakur.github.io/urinal-protocol/ (on Android Chrome: menu ⋮ → Add to Home screen)

Every push to `main` rebuilds and redeploys the game through GitHub Actions (`.github/workflows/deploy.yml`).

## Modes

| Mode | What it is |
|---|---|
| **Levels** | 18 hand-made rooms in 6 worlds (line, dirty, face-off, corners, chaos, characters). 1–3 stars each; 1 star unlocks the next |
| **Rush** | Random rooms against a clock that shrinks every round (5s → 1.2s by round 12). Quick, good picks score bonus points |
| **Endless** | Unlimited random rooms, no clock. Awkward picks (under 50%) cost one of 3 lives |

In Rush and Endless one tap per round is enough: the next room starts by itself (tap anywhere to skip the wait). Sounds are synthesised in `src/audio.ts` (no audio files) and can be switched off on the menu.

## Characters

From World 6 (and round 5 in Rush / Endless) some occupants have personalities: the **Talker**, **Splasher**, **Phone guy**, **Boss** and **Sleeper**. Their scoring is in `TRAITS` in `src/scoring.ts`; animations are in `src/fx.ts`.

Layouts: a single line, two rows facing each other, and an L-shape around a corner.

## Run it

```
npm install
npm run dev      # dev server on http://localhost:5173 (also reachable from your phone on the same Wi-Fi)
npm run build    # production build in dist/
npm run icons    # regenerate app icons from the pixel art
```

## Where things live

| File | What it holds |
|---|---|
| `src/levels.ts` | The 15 levels and the layout builders (`line`, `facing`, `ell`) |
| `src/generator.ts` | Random rooms for Rush and Endless; gets busier and dirtier each round |
| `src/scoring.ts` | Scoring weights and rules, grades, meme captions |
| `src/room.ts` | Draws the whole-screen room: floor, walls, dividers, sprite scale |
| `src/art.json` | Pixel-art grids and palette for every sprite |
| `src/scenes/` | Title, menu, level select, round (all modes) and game over |

## Adding a level

Append to `LEVELS` in `src/levels.ts`. There's no answer key to write: the scoring function grades every urinal.

```ts
{ id: 'my-level', title: 'My Level', hint: 'Choose wisely.',
  urinals: facing(p('o c c'), p('c d1 c')) }
```

Codes for `p('...')`: `c` clean, `d1` `d2` `d3` dirty, `o` occupied, `x` broken, `T` talker, `S` splasher, `P` phone guy, `B` boss, `Z` sleeper. Keep the list a multiple of 3 for the level grid.

## Roadmap

1. Phone setup ✅
2. MVP 2: full-screen rooms, Levels / Rush / Endless, 15 levels ✅
3. Sounds, more characters and room decor, more layouts (U-shape, trough)
4. People arriving after you pick
5. Level editor on the phone
6. Android APK with Capacitor
