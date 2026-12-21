# Versus — After Hours

A desktop training game based on [Concept.md](concept/Concept.md). Start beside the punching bag on the Rooftop Arena. Try a punch, then a kick, then Overtime. Press **Z** for half speed to see the windup, the contact frame and the worker scrambling to catch his glasses.

## Run locally

Install dependencies with `npm ci` and launch with `npm run dev`. Open the URL printed by Vite in a desktop browser with WebGL 2. For a production build, run `npm run build` followed by `npm run preview`.

## Play

Click the fighter portrait beside Rooftop Arena or press **backtick** to open the Clock Out roster. Use the arrow keys and Enter or click any portrait. Esc closes the roster without changing fighters. **[** and **]** cycle through the lineup during training. Changing fighters starts a fresh round. R resets the current fighter.

| Employees | Management |
| --- | --- |
| Software Developer (default) | Engineering Manager |
| Unpaid Intern | HR Manager |
| Graphic Designer | CEO |
| Accountant | Operations Manager |
| Sales Executive | Finance Director |
| Customer Support | Project Manager |

Each fighter has a distinct guard and outfit. All twelve share the movement controls, attacks and specials below.

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move relative to the screen |
| Shift | Hold while moving to run |
| J / K | Straight punch / high kick |
| J J / K K | Follow with a left hook / spinning heel kick |
| T | Open the move list and click a technique to perform it |
| 1 / 2 / 3 | Jab / body cross / uppercut |
| 4 / 5 / 6 / 7 | Front push / side kick / back kick / low sweep |
| 8 / 9 / 0 / Y | Low kick / crescent / roundhouse / wheel kick |
| I / O / P | Flying side kick / drop kick / axe kick |
| H / N | Butterfly kick / split kick |
| G | Trip, slip, fall and recover |
| L | Overtime, a palm blast with a flurry of paperwork |
| U | Reject, a giant rubber stamp slam |
| X | Toggle the close-up camera |
| Z / M | Toggle half speed / sound |
| V / B | Toggle rig overlay / test ragdoll impact |
| R / F | Reset training / toggle fullscreen |
| Esc | Pause, review controls and artwork, or resume |

Click any move on the bottom bar to try it. The Kick button also accepts a second press from the impact frame through recovery. The two specials share a 2.8 second recharge indicated by the five bars above the fighter. Stand beside the bag on the same row of tiles for a hit.

Start aerial kicks from the ground. Each shortcut includes the launch, strike and landing. Press X and Z to inspect a move in close-up at half speed. For the sprint mishap, run with Shift and press G. Normal running never triggers the fall automatically.

## Art and implementation

- The worker is a 3D model with painted textures, flat cel shadows and ink outlines on a 2.5D stage. The resting guard fills about 12% of the screen height on a 16:9 desktop. Press X for a close-up. The [Rooftop Arena](concept/RooftopArena.png) uses an [empty floor layer](src/rooftop-floor.png) to cover the painted fighters and their reflections. The original is available alongside the [worker study](concept/CharacterArt.png) in the pause menu.
- Character mechanics, 3D cel-shaded rendering, animation, and 6-DOF ragdoll physics live in [src/character/](src/character/) ([rig.js](src/character/rig.js), [cel-shader.js](src/character/cel-shader.js), [humanoid3d.js](src/character/humanoid3d.js), [ragdoll.js](src/character/ragdoll.js), [animator.js](src/character/animator.js), [controller.js](src/character/controller.js), [rig-overlay.js](src/character/rig-overlay.js)) using a [29-bone Three.js skeleton](src/character/skeleton.js) and a separate 13-body Rapier ragdoll. The shirt, neck, arms and trousers deform with weighted vertices. V shows the 25 distinct pivots, including the shared elbow and knee pivots. Shared moves live in [src/characters/worker/](src/characters/worker/). The [roster](src/characters/roster.js) defines guards, proportions and wardrobe choices. The [cloth samples](src/characters/staff-paint.js) use the original employee and management sheets. See [Agents.md](Agents.md) when adding characters, and [CHANGELOG.md](CHANGELOG.md) for notable updates.
- [game.js](src/game.js) runs a fixed 60 Hz [Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/). The terrace has a level floor, a solid perimeter and a punching bag. A shortened capsule follows the low sweep and slip. [render.js](src/render.js) renders the 3D cel-shaded character and rig overlay onto an offscreen `WebGLRenderTarget` and composites both the character card and wet-tile reflection onto the terrace. The glass office, lounge, planters and skyline are scenery.
- [rooftop.js](src/rooftop.js) layers the moving skyline behind the fixed terrace. Gusts sway the trees and lift curled [papers](src/roof-papers.js). Aircraft, traffic, office lights and occasional lightning run on the game clock. Press M for sound, including delayed thunder. The browser’s reduced-motion preference disables ambient animation, lightning and parallax. Audio and effects are synthesized locally. The fonts are bundled with the game.

The numbered pose sheets in `concept/` guide the punch, sprint, kick, turn and aerial sequences. [techniques.js](src/characters/worker/techniques.js) builds the additional moves around the guard and chambers in [clips.js](src/characters/worker/clips.js). Foot targets and knee poles use character-facing space. The controller moves the character through the air and the animation folds or extends the limbs around that trajectory. One full stride in [locomotion.js](src/character/locomotion.js) covers both feet.

## Browser checks

Install the Playwright browser once with `npx playwright install chromium` or set `CHROMIUM_PATH` to a local Chromium executable. Run `npm test` to check the kick and run poses, launch the test server and check real-time play, movement across the open terrace, controls, combat, misses, pause and desktop resizing. The tests also check skin weights, wrist alignment and knee seams. Captures go to `test-results/`. Use `NO_CAPTURES=1 npm test` to skip saving screenshots.

The browser checks use the frame stepping pattern from OpenAI’s archived [Develop Web Game skill](https://github.com/openai/skills/blob/0ed635aad23fb73b98f75e0f99f407ffcaeba4ea/skills/.curated/develop-web-game/SKILL.md). Open `/?manual` and call `window.advanceTime(100)` to advance 100 ms at the selected speed. `window.render_game_to_text()` returns the current state.
