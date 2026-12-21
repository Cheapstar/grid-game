# Worker rig checkpoint

The starting checkout has extensive uncommitted work including the user's artwork and the previous art pass. Preserve it. The user runs the game locally and does not want previews.

## Implemented

- Replaced the rigid renderer and old overlay graph with the hierarchy in src/character/hierarchy.js and the Three.js skeleton in src/character/skeleton.js. The 29 bones have 25 distinct pivots. The 13 Rapier bodies and the authored motion controls remain input sources.
- Added shared weighted skinning to the shirt, neck, sleeves, arms, seat and trouser legs in humanoid3d.js. The ink and paint use the same bone matrices in cel-shader.js. Accessories follow sockets. V shows live pivots.
- The production build and existing motion and gait tests pass. No changes to animation timing, controls or arena scale in this pass.

## Validation complete

`npm run build`, `node tests/motion.mjs`, `node tests/gait.mjs` and `git diff --check` passed. Vite still warns about the size of the bundled JavaScript. Chromium passed the full suite with screenshot capture disabled.

```sh
NO_CAPTURES=1 CHROMIUM_PATH=/home/prasang/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome npm test
```

`tests/skinning.mjs` checks the hierarchy, shared paint and ink geometry, blended skin weights, wrist sockets and knee seam alignment and volume across the clips. See `Agents.md` for the extension workflow.

## Handoff

The user prefers to review the appearance directly in the game. X toggles close-up and V shows the skeleton. Keep screenshot capture disabled. The current model uses separate garment surfaces and rigid hands, shoes and props. There is no independent finger animation.

## Worker art follow-up, 2026-12-18

- The desktop guard in `src/characters/worker/clips.js` has a lower pelvis, wider stance and closed fists. Keep the motion defaults separate. The camera, action durations and physics dimensions are unchanged.
- `humanoid3d.js` and `head.js` reshape the sleeves, cuff openings, shirt, tie, watch, trousers, shoes and neck-to-head proportions.
- `src/characters/worker/paint.js` maps the large left figure in `concept/CharacterArt.png` to the skinned garments and rigid accessories. Keep the PNG with the game. The shader blends the paint into the existing material on the reverse side. If the silhouette changes, check the fitting pose and garment spans in that module.
- `src/render.js` and `src/effects.js` project the pose onto the wet floor for the cast shadow. V also shows the original cyan ring.
- `tests/skinning.mjs` now verifies UV coverage and guard proportions. Reduced the depth and forward offset of the shared knee ring, retaining the original volume tolerance.

## Verified 2026-12-19

The fitting pass now skins the existing shared knee normals when calculating paint coverage. The thigh and shin sample the same texture coordinates and blend weights across their common edge. The browser suite passed after this change, including the new seam checks and the original volume checks. Motion, gait, the production build and `git diff --check` passed. Vite still warns about the JavaScript bundle size. No preview files were saved.

The art pass is ready for in-game review. The reverse view uses local materials because the large illustration only shows the front three-quarter view. If a new painted back view becomes available, add its registration in `src/characters/worker/paint.js`. This checkpoint is the only progress record.

## Smaller desktop framing and flatter paint, 2026-12-19

The user requested a smaller fighter and a more 2D appearance. `desktopZoom` in `src/render.js` frames the guard at about 18% of height on 16:9 and about 21% on the wider screen in the supplied screenshot. X retains the earlier close-up. The renderer filters the character texture at distance. The world scale, motion, contact distances and hitboxes are unchanged.

`cel-shader.js` keeps the painted regions flat, limits colored reflections to short edge strokes and varies ink weight under folds. The default line widths live in `humanoid3d.js`. The production build, motion, gait and Chromium tests passed, including four desktop framing checks in `tests/skinning.mjs`. No screenshots were saved.

## Fighter scale correction, 2026-12-19

The user found the worker oversized next to the storefront after the camera change. Kept the framing and reduced `modelScale` in `src/game.js` from 1.24 to 0.84. The worker is now 32% smaller relative to the alley. The resting guard measures about 101 alley pixels, or 12% of screen height at 16:9 and 14% at 2558 × 1184. These targets supersede the earlier camera-only figures.

Stride conversion, strike placement, rig overlay, cast shadow and reflection use the model scale. Adjusted the P1 label, contact shading, splash sizes and paperwork origins. Added a world-size check in `tests/skinning.mjs`. Production build, motion, gait, diff checks and the full Chromium suite passed with captures disabled.

## Pose sheet moves, 2026-12-19

The five numbered sheets now drive a revised sprint and strikes plus 16 additional attacks and a deliberate trip, slip and recovery. Press T for the clickable list. The new keys are documented in `README.md`. The player starts aerial attacks on the ground. G triggers the mishap and normal running stays uninterrupted. The smaller model scale remains 0.84.

- `src/characters/worker/techniques.js` builds the extra sequences using poses from `clips.js`. The shortcut, hit timing, attacking limb, launch and landing times live in `profile.js`.
- `animator.js` interpolates through passing keys and holds repeated values still. `rig.js` solves hand support for the sweep, wheel, landings and seated recovery. `controller.js` and `game.js` handle ballistic motion, contact and damage timing against the bag.
- `tests/techniques.mjs` samples 201 poses per new move, checking contact, guard return, limb lengths, clearance, hand support and continuity. The full Chromium suite passed with captures disabled, including direct inputs, the T list and all 17 moves in Rapier. Separate checks verified queued moves and misses from beyond reach. The production build and diff checks passed. Vite still warns about the bundle size.

No previews were made. Review timing in the game with X and Z. Adjust the authored keys if a silhouette needs revision. The wrist solver plants the wrist, with the fingers following as one open hand.

## Clock Out roster, 2026-12-21

The roster has six employees and six managers. Software Developer keeps the worker ID, original painted model and 0.84 scale. The other 11 use the shared 29-bone rig and moves with individual guards, proportions and outfits. Click the header portrait or press backtick to choose a fighter. Brackets cycle through fighters. A change starts a fresh training round and releases the previous world and model. R retains the selected fighter.

- `src/characters/roster.js` holds the guard targets, appearance settings and portrait crops. The four original employee and management PNGs in `concept/` must ship with the project.
- `src/character/wardrobe.js` builds the clothing and gear. `src/characters/staff-paint.js` attaches sleeve and trouser samples to the meshes. Faces and hair use `src/character/head.js`. The standing elbow directions in `rig.js` are optional and leave floor supports unchanged.
- The production build and Chromium suite passed with captures disabled. The suite covers all 204 fighter and technique combinations, selection, switching, paint coordinates and skinned jackets. A separate Rapier check verified ragdoll impact and recovery for all 12 fighters. Vite still warns about the JavaScript bundle size.

No previews were made. The new fighters share attack animations. Visual fidelity and clipping in extreme poses still need an in-game art review.

## Rooftop Arena, 2026-12-21

The arena uses `concept/RooftopArena.png` at 1660 × 948. The shader blends in the empty tiles from `src/rooftop-floor.png` where the original shows two fighters. The source image is unchanged. `src/game.js` traces the terrace around the office, desk, lounge, railings and planters. The existing training target, crates and 0.84 fighter scale remain.

`src/rooftop.js`, `src/rooftop.frag` and `src/roof-papers.js` animate the skyline, traffic, planes, office lights, trees, loose pages and storms. Sound includes delayed thunder. The desktop camera clamps to the new artwork. The previous street assets remain unused.

Production build, diff checks and Chromium passed with captures disabled. Tests include rooftop pixel changes, a stationary floor during parallax, reduced motion and both parkour routes. A separate run verified eight directions against the Rapier perimeter. Vite still reports the large JavaScript bundle warning.

## Open rooftop, 2026-12-21

Removed the Parkour group and the standalone jump, vault, drop and slide across all fighters. Removed the three crates, their Rapier colliders, ledge targeting and climb prompts. The bottom controls now show Movement, Combat and Specials. The punching bag and roof perimeter remain solid. Airborne attacks and the trip still use their own flight timing.

The production build, diff checks and Chromium suite passed with captures disabled. The browser checks exercise the former shortcuts and walk across the cleared floor in both directions. This supersedes the earlier climbing route checks.
