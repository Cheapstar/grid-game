# Agent and contributor guide

## Project overview

Use [Plan.md](concept/Clock-Out-Plan-Art/Plan.md) as the authoritative roadmap
and RIG_CHECKPOINT.md for evidence. Keep the 3D world and 60 Hz Rapier gameplay.
The 29-bone character system below is the permanent offline authoring source
and live development reference. Production uses eight-direction trimmed sprite
atlases, pivots, sockets and gameplay contact data. Never import the baker,
live meshes, skinning or pose solvers into production. The finalized sheets
in concept/Clock-Out-Plan-Art/art govern visual revisions. Preserve registered
textures, all staged changes, training access, role kits, doors and roof reveals.

## Character art

The Clock Out portrait selector uses the four 1536 × 1024 sheets in `concept/demo/`.
`Employees01.png` and `Employees02.png` supply the first row. The management
art labelled 03 is in `Management02.png`, and 04 is in `Management01.png`.
Keep those filenames stable. The selector crops portraits from the originals.

Add profiles, guard targets and wardrobe choices in `frontend/src/characters/roster.js`.
Keep IDs stable, including `worker` for Software Developer. The profiles share
move timing. Guard substitution preserves completed turns in the kick clips.
For a new outfit, fit the skinned layers in `frontend/src/character/wardrobe.js` and
trace cloth strips in `frontend/src/characters/staff-paint.js`. Check the shared knee
row and keep paint samples inside the garment, clear of hands and accessories.
The in-game selector lives in `frontend/src/roster-menu.js`. Switching fighters frees
the previous world and mesh resources, while resetting keeps the fighter.

Use [worker.png](concept/Clock-Out-Plan-Art/art/worker.png) for the worker and preserve [CharacterArt.png](concept/demo/CharacterArt.png) for texture registration. Match the
large three-quarter figure for proportions, hair, glasses, both raised fists,
the rolled sleeves, charcoal trousers and burgundy tie. The user prefers a
smaller guard than the inset. Target roughly 101 pixels in the rooftop's
1660-pixel-wide coordinate system. That gives about 12% of screen height
at 16:9 and 14% at 2558 × 1184. X retains the close-up framing.

Keep the brush texture attached to the model. The light comes from the cool
sky and warm office lighting. Keep the reflected colors
in short strokes. Preserve flat color inside each cel. Adjust `modelScale`
in `frontend/src/game.js` for fighter size relative to the terrace. This also affects
contact distances and stride length. `desktopZoom` in `frontend/src/render.js` frames
the rooftop. The live model uses a shared Three.js skeleton. See validation below.

The worker uses `concept/demo/CharacterArt.png` as an authoring texture. Keep the
1671 × 941 source image with the project. In `frontend/src/characters/worker/paint.js`,
each row pairs a span on the posed mesh with a span on the large painted
figure. The near forearm uses vertical spans. Check these coordinates when
changing the guard, body proportions or source artwork. The shader blends
into the local fabric, hair and skin materials on surfaces the drawing hides.
The back of the worker has no separate painted reference.

The authoring renderer binds this layer once before placing the character in the
scene. Keep shared normals and weights at the knee so both trouser surfaces
sample the same paint there. `tests/skinning.mjs` checks the sample coordinates,
blend weights, silhouette proportions and the moving seam.

## Source map

- `frontend/tools/sprite-baker/` contains the standalone renderer, exporter, metadata and atlas packer.
- `frontend/src/sprites/` contains the production page cache, actor renderer and compact collision data. After contact edits, `npm run contacts` updates gameplay points without drawing images.
- `package.json` and `vite.config.js` select live development or production sprite modules. Keep the graph check enabled.
- `frontend/src/character/live-actors.js` retains the development view. Use `npm run dev:sprites` for in-game sprite inspection. V shows sockets in that mode.

- `frontend/src/character/hierarchy.js` defines the bones and parent order.
  `skeleton.js` converts control poses to parent-local transforms and binds the
  painted surfaces and ink to the same Three.js skeleton.
- `frontend/src/character/rig.js` owns control dimensions, quaternion helpers,
  two-bone IK, pose conversion and blending.
- `frontend/src/character/humanoid3d.js`, `head.js`, `hands.js`, `cloth.js`, and `cel-shader.js`:
  character geometry, face and clothing detail, cel shading, and outlines.
- `frontend/src/character/animator.js` and `locomotion.js`: clip sampling, transitions,
  gait cycles, and secondary motion.
- `frontend/src/characters/worker/profile.js` and `clips.js`: worker palette, move timing,
  poses, and animation timelines. Keep character-specific values here instead
  of adding worker-only branches to the shared rig or animator.
- `frontend/src/character/controller.js` and `strike.js`: input, movement, strike timing,
  contact points, and combat state.
- `frontend/src/character/ragdoll.js`: Rapier bodies, constraints, and recovery.
- `frontend/src/render.js`, `frontend/src/game.js`, and `frontend/src/effects.js`: scene composition,
  world integration, and combat effects.

## Rooftop Arena and Corner Office

Keep the original 1660 × 948 `concept/demo/RooftopArena.png`. The floor patch in
`frontend/src/rooftop-floor.png` covers the two painted fighters and their reflections.
Masks in `frontend/src/rooftop.frag` and Rapier perimeter vertices in `frontend/src/arena.js`
use source pixels with the origin at the top left. Keep the terrace anchored
to the colliders and apply camera parallax only to the distant panorama.
The open training floor has a single punching bag and a solid perimeter.
Both doors connect to the same 3D floor. Keep human-driven room masks and collision active through fades. Each
fighter owns a Rapier world stepped once per tick. Call `game.dispose()` on
roster changes to release both. Keep the office camera pitch and wrist
projection in sync when adjusting character scale or perspective.

`frontend/src/game.js` owns room changes, interaction state, CPU actions and prop
trajectories. `frontend/src/office-props.js` draws those states using simulation time.
Use `contextual` for interaction moves and align `eventAt` with a key in the
shared clip. A held item should track the right wrist until release.
Aerial techniques handle their own takeoff and landing.
`frontend/src/rooftop.js` passes the same simulation clock to the shader and
`frontend/src/roof-papers.js`. Preserve pause, half speed and reduced-motion behavior.
`tests/rooftop.mjs` checks changes in the rendered regions without saving images.

## Extending the skeleton

The offline and live authoring rig has 29 bones at 25 distinct pivots. Each knee and elbow
has a second frame at its pivot to hold the cross section through deep
bends. Live ragdolls use 13 rigid bodies. Sprite knockdowns use one temporary body. Keep those controls
independent of detail bones for clothing, hands and props.

1. Add a parent before its children in `hierarchy.js` and supply its
   character-space position and rotation in `CharacterSkeleton.pose`.
   The neutral pose defines the bind matrices. The hierarchy converts
   these targets to local transforms before Three.js traverses the tree.
2. Parent rigid props to a named bone. For flexible surfaces, use
   `rig.skin` with geometry in bind-local metres and up to four
   nonnegative influences per vertex summing to one. Keep matching UV
   boundaries on the same bind ring with identical weights and normals.
3. Exercise the new surface in `tests/skinning.mjs`. Update inspector
   assertions when adding bones. V shows the live deformation pivots.

## Animation authoring

- Use the five numbered sheets in `concept/demo/` for the worker. `techniques.js`
  contains the additional move sequences. A grouped move in `profile.js`
  appears in the T list and gets a direct shortcut. Use a unique key,
  declare the striking limb and align the contact fraction to a pose key.
- A move's `flight` pair specifies normalized launch and landing times.
  The controller computes launch velocity from gravity and duration. Keep
  the root-relative pose free of a second jump arc. Use `PalmTarget` and
  `PalmPlant` with the side prefix to lock a supporting wrist to the floor.
- For targeted clips, the interpolator carries velocity through passing
  keys. Equal neighboring values hold a contact. Unwrap yaw through turns
  and test the foot and knee path between keys in `tests/techniques.mjs`.
- Rig-local axes are `+Z` forward, `+Y` up, and `+X` character-left. Angles in
  pose descriptors are degrees; clip time is normalized from 0 to 1.
- Keep each move readable: establish anticipation, transfer force through the
  hips and torso, emphasize the contact pose, then show follow-through and
  recovery. Use the reference sketches in `concept/demo/` for silhouettes and
  timing.
- For foot-target poses, author `FootTarget`, `FootRot`, and `KneePole`
  together. They are in character-facing space; the IK solver preserves leg
  lengths. Use planted feet through the strike and pivot a support shoe rather
  than sliding it.
- Move definitions and strike timing belong in `worker/profile.js`; matching
  keyframes belong in `worker/clips.js`. Keep strike contact and its visible
  fist/heel position synchronized through `strikePoint`.
- Gait phase advances by ground travel. Preserve periodic continuity and planted
  foot positions when adjusting walk or run keys.
- Add focused deterministic assertions to `tests/motion.mjs` or
  `tests/gait.mjs` for pose reach, continuity, foot planting, and contact.
  Update `tests/browser.mjs` for player-visible behavior.

## Working agreements

- Read existing code and the current worktree before editing. Preserve unrelated
  local changes; make small, scoped edits and avoid replacing complete files
  for a targeted change.
- Follow established ES module style and keep animation/math helpers
  deterministic. Avoid broad exception handling and silent fallback behavior.
- Update the relevant documentation when behavior or controls change.
- Do not add a dependency unless the existing stack cannot meet the need.

## WSL safety and validation (supersedes earlier automatic Chromium instructions)

Inspect scripts, hooks, Vite configuration and test import chains before running
checks. The default `npm test` must remain browser-independent and sequential.
Run the relevant groups or direct safe checks.

```sh
npm run test:unit
npm run test:physics
npm run test:motion
npm run test:sprites
npm run build
node tests/motion.mjs
node tests/gait.mjs
git diff --check
```

Only the user may invoke `npm run test:browser`, `npm run test:full`,
`npm run profile:browser` or Chromium-based `npm run bake`. Do not launch
Playwright or Chromium, browser benchmarks, bulk baking, screenshots, previews
or recordings. Do not modify Windows or WSL configuration. Retain browser tests
including skinning and rooftop helpers. Mark unrun checks pending manual
validation. The user reviews visuals directly in the game.

Keep baking separate from builds and tests. Never overlap with browser checks.
Serialize work through one renderer, character and clip. Stream frames to disk,
resume by content, bound atlas memory, release GPU resources and report peak
memory and progress. Evaluate 192/256 px and 12–24 fps within the Plan budget
before scaling. Keep hit and recovery times in gameplay data.
