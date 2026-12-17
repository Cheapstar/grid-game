# Versus — After Hours

A desktop training game based on [Concept.md](concept/Concept.md). Start beside the punching bag in Neon Alley. Try a punch, then a kick, then Overtime. Press **Z** for half speed to see the windup, the contact frame and the worker scrambling to catch his glasses.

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
| K again after the kick lands | Queue a spinning hook kick |
| L | Overtime, a palm blast with a flurry of paperwork |
| U | Reject, a giant rubber stamp slam |
| Z / M | Toggle half speed / sound |
| V / B | Toggle rig overlay / test ragdoll impact |
| R / F | Reset training / toggle fullscreen |
| Esc | Pause, review controls and artwork, or resume |

Click any move on the bottom bar to try it. The Kick button also accepts a second press from the impact frame through recovery. The two specials share a 2.8 second recharge indicated by the five bars above the worker. Stand beside the bag on the same strip of pavement for a hit. From the start, press E once to vault onto the low crate, then again to reach the upper crate. Q takes you back down one level at a time.

## Art and implementation

- The game uses an isometric 2.5D stage with a tracking camera and offscreen 3D character rendering (*The First Slam Dunk* / Takehiko Inoue cel-shading with cross-hatching and inverted-hull ink outlines). The street is an imagegen adaptation of [background.png](concept/background.png), with baked people, markers and boxes removed. The original is available alongside the [worker study](concept/character_artystyle.png) in the pause menu.
- Character mechanics, 3D cel-shaded rendering, animation, and 6-DOF ragdoll physics live in [src/character/](src/character/) ([rig.js](src/character/rig.js), [cel-shader.js](src/character/cel-shader.js), [humanoid3d.js](src/character/humanoid3d.js), [ragdoll.js](src/character/ragdoll.js), [animator.js](src/character/animator.js), [controller.js](src/character/controller.js), [rig-overlay.js](src/character/rig-overlay.js)) using a fixed 17-joint / 16-bone canonical 3D rig and 13-body Rapier ragdoll. Character-specific moves, poses, and palette live in [src/characters/worker/](src/characters/worker/). See [AGENTS.md](AGENTS.md) when adding new characters.
- [game.js](src/game.js) runs a fixed 60 Hz [Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/). Colliders trace the street boundary, bag and ledges. A shortened capsule follows the slide. [render.js](src/render.js) renders the 3D cel-shaded character and rig overlay onto an offscreen `WebGLRenderTarget` and composites both the character card and wet-pavement reflection onto the illustrated street. The storefronts and upper balcony are scenery.
- [street.js](src/street.js) adds rain, light and ripple effects. Audio and effects are synthesized locally. The fonts are bundled with the game.

The [kick study](concept/kick_sketches.png) guides the knee lift, heel extension and turning follow-up in [clips.js](src/characters/worker/clips.js). With a foot target, the shoe orientation and knee pole use the same facing space as the target. Without a target, the shoe rotates relative to the shin. The [run study](concept/running_reference.png) guides the contact, push-off and flight poses in [locomotion.js](src/character/locomotion.js). One full stride covers both feet.

## Browser checks

Install the Playwright browser once with `npx playwright install chromium` or set `CHROMIUM_PATH` to a local Chromium executable. Run `npm test` to check the kick and run poses, launch the test server and check real-time play, both climbing routes, controls, combat, misses, pause and desktop resizing. Captures go to `test-results/`.

The browser checks use the frame stepping pattern from OpenAI’s archived [Develop Web Game skill](https://github.com/openai/skills/blob/0ed635aad23fb73b98f75e0f99f407ffcaeba4ea/skills/.curated/develop-web-game/SKILL.md). Open `/?manual` and call `window.advanceTime(100)` to advance 100 ms at the selected speed. `window.render_game_to_text()` returns the current state.
