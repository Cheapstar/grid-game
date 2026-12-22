# Clock Out frontend

The browser client includes the wallet lobby, online duel view, offline training and local scored matches. Run commands from the **repository root** with Node 24 and npm.

```bash
npm ci
npm run dev
```

Open the printed URL for the lobby or append `?practice` for offline play. Practice works without a wallet or room server. Use `npm run dev:sprites` for sprite playback. The [root guide](../README.md#play) covers controls and special moves.

## Code and assets

- [index.html](index.html) and [entry.js](src/entry.js) select the lobby or practice game.
- [game.js](src/game.js) and [rules.js](src/rules.js) provide the fixed-step simulation shared with the room server. Keep browser-only code outside their dependency graph.
- [sprites](src/sprites/) handles atlas playback. [character](src/character/) and [characters](src/characters/) contain the controller, roster and authoring sources.
- [sprite-baker](tools/sprite-baker/) reads [concept art](../concept/) and writes to `frontend/public/sprites/characters/`. Follow the [production workflow](../README.md#character-production) for explicit generation.
- [Vite configuration](../vite.config.js) uses this directory as its web root. Public settings come from the root [environment template](../.env.example). Keep private keys out of browser settings.

## Build and check

```bash
npm run test:unit
npm run test:physics
npm run test:motion
npm run test:sprites
npm run build
```

The default `npm run build` writes the live 3D game to the root `dist/` and excludes sprite atlases. Use `npm run build:sprites` to replace that output with the optional sprite version. Neither build bakes sprites. Browser checks in [tests](tests/) are imported by the [manual suite](../tests/browser.mjs). Only the user runs browser tests or profiling. Never overlap browser checks with sprite baking.
