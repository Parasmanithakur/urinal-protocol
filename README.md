# Urinal Protocol

A pixel-art mobile game about the unwritten rules of picking a urinal. Walk in, tap a urinal, and see how every choice in the room scores.

Built with Phaser 3, TypeScript and Vite. Runs in the phone browser and can be installed as a PWA.

**Play:** https://parasmanithakur.github.io/urinal-protocol/ (on Android Chrome: menu ⋮ → Add to Home screen)

Every push to `main` rebuilds and redeploys the game through GitHub Actions (`.github/workflows/deploy.yml`).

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
| `src/levels.ts` | Level data: urinal positions (x, y) and states |
| `src/scoring.ts` | Scoring weights and rules, grades, meme captions |
| `src/art.json` | Pixel-art grids and palette for every sprite |
| `src/scenes/` | Title, level select and level scenes |

## Adding a level

Add an entry to `LEVELS` in `src/levels.ts`. There's no answer key to write: the scoring function grades every urinal.

```ts
{ id: 'my-level', title: 'My Level', hint: 'Choose wisely.', door: 'left',
  urinals: line('occupied', 'clean', 'dirty2', 'clean') }
```

Urinal states: `clean`, `dirty1`, `dirty2`, `dirty3`, `occupied`, `broken`.

## Roadmap

1. Phone setup ✅
2. Core: more World 1–2 levels, polish
3. Layouts: parallel rows, L-shape, sounds, saved progress
4. Rush Hour: timer, people arriving after you pick
5. Endless mode: random rooms
6. Level editor on the phone
