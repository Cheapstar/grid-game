# Versus — After Hours

A desktop training game based on [Concept.md](Concept.md). Start beside the punching bag in Neon Alley. Try a punch, then a kick, then Overtime. Press **Z** for half speed to see the windup, the contact frame and the worker scrambling to catch his glasses.

## Run locally

Install dependencies with `npm ci` and launch with `npm run dev`. Open the URL printed by Vite in a desktop browser with WebGL 2. For a production build, run `npm run build` followed by `npm run preview`.

## Play

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move relative to the screen |
| Shift | Hold while moving to run |
| Space / C | Jump / slide |
| E / Q | Climb the nearest reachable crate / drop to the next surface |
| J / K | Punch / high kick |
| L | Overtime, a palm blast with a flurry of paperwork |
| U | Reject, a giant rubber stamp slam |
| Z / M | Toggle half speed / sound |
| R / F | Reset training / toggle fullscreen |
| Esc | Pause, review controls and artwork, or resume |

Click any move on the bottom bar to try it. The two specials share a 2.8 second recharge indicated by the five bars above the worker. Stand beside the bag on the same strip of pavement for a hit. From the start, press E once to vault onto the low crate, then again to reach the upper crate. Q takes you back down one level at a time.

## Art and implementation

- The game uses a fixed isometric view with a tracking camera. The street is an imagegen adaptation of [background.png](background.png), with baked people, markers and boxes removed. The original is available alongside the [worker study](character_artystyle.png) in the pause menu.
- [worker.js](src/worker.js) draws the articulated character, clothing and facial expressions. The animation uses hand-authored poses, secondary motion, held anticipation and exaggerated recoil. Side views mirror with direction, with a rear view during movement away from the camera.
- [game.js](src/game.js) runs a fixed 60 Hz [Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/). Colliders trace the street boundary, bag and ledges. A shortened capsule follows the slide. [render.js](src/render.js) uses Three.js sprites and an orthographic camera to project these onto the illustrated street. The storefronts and upper balcony are scenery.
- [street.js](src/street.js) adds rain, light and ripple effects. Audio and effects are synthesized locally. The fonts are bundled with the game.

## Browser checks

Install the Playwright browser once with `npx playwright install chromium` or set `CHROMIUM_PATH` to a local Chromium executable. Run `npm test` to launch the test server and check real-time play, both climbing routes, controls, combat, misses, pause and desktop resizing. Captures go to `test-results/`.

The browser checks use the frame stepping pattern from OpenAI’s archived [Develop Web Game skill](https://github.com/openai/skills/blob/0ed635aad23fb73b98f75e0f99f407ffcaeba4ea/skills/.curated/develop-web-game/SKILL.md). Open `/?manual` and call `window.advanceTime(100)` to advance 100 ms at the selected speed. `window.render_game_to_text()` returns the current state.
