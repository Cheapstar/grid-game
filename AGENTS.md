# AGENTS.md — Versus: After Hours

Engineering reference for agents and developers extending characters, animations, 3D cel-shaded rendering, physics, or gameplay in **Versus — After Hours**.

## Tech Stack & Commands

- **Runtime**: Three.js (`three` `^0.181.0`) isometric 2.5D Neon Alley stage + offscreen 3D NPR cel-shaded character rendering (*The First Slam Dunk* / Takehiko Inoue G-pen ink outlines & diagonal shadow cross-hatching) + Rapier 3D (`@dimforge/rapier3d-compat` `^0.19.0`) at a fixed `60 Hz`.
- **Build & Dev**:
  - `npm run dev` — Vite dev server
  - `npm run build` — Production bundle check (`dist/`)
  - `npm test` — Playwright verification suite (`tests/browser.mjs`). If Playwright's bundled browser revision differs from a locally installed Chromium binary, set `CHROMIUM_PATH=/path/to/chrome-headless-shell`.
- **Deterministic Inspection API**:
  - Load `/?manual` to disable the `requestAnimationFrame` loop and step frames deterministically via `window.advanceTime(ms)`.
  - `window.__versus.getState()` / `window.render_game_to_text()` return world/screen position, `action`, `mode`, `yaw`, `facing`, ragdoll/recovery state, rig stats, `hits`, and `cooldown`.
  - `window.__versus.triggerImpact(impulse?)` triggers a 3D ragdoll impact programmatically.
  - `V` (or `#rig-toggle`) toggles the Rig Inspector panel and 3D skeleton overlay; `B` (or `#test-impact`) triggers a test ragdoll impact.

---

## Architecture Overview

Character mechanics, 3D cel-shaded rendering, 6-DOF ragdoll physics, and animation evaluation are decoupled from individual character definitions so new fighters can be added without modifying engine code.

### 1. Shared 3D Character Engine (`src/character/`)

- **`src/character/rig.js`** — Canonical 3D skeleton topology, dimensions, quaternions, and 3D IK:
  - **Anatomical Local Frame**: `+Z` forward, `+Y` up, `+X` character left, `-X` character right.
  - **`RIG_JOINTS` (17 joints)**: `pelvis` (root), `chest`, `head`, `leftShoulder`, `leftElbow`, `leftWrist`, `rightShoulder`, `rightElbow`, `rightWrist`, `leftHip`, `leftKnee`, `leftAnkle`, `leftToe`, `rightHip`, `rightKnee`, `rightAnkle`, `rightToe`.
  - **`RIG_BONES` (16 edges)**: `spine`, `neck`, `leftClavicle`, `leftUpperArm`, `leftForearm`, `rightClavicle`, `rightUpperArm`, `rightForearm`, `leftPelvis`, `leftThigh`, `leftShin`, `leftFoot`, `rightPelvis`, `rightThigh`, `rightShin`, `rightFoot`. (`structural: true` bones like clavicles and pelvic hip bridges are rigid frame offsets on `chest` and `pelvis`.)
  - **`PHYSICS_BODIES` (13 bodies)**: `pelvis`, `chest`, `head`, `leftThigh`, `leftShin`, `leftFoot`, `rightThigh`, `rightShin`, `rightFoot`, `leftUpperArm`, `leftForearm`, `rightUpperArm`, `rightForearm`.
  - **`DEFAULT_JOINT_SPECS` (12 joints)**:
    - 6 `spherical` joints (`spine`, `neck`, `leftHip`, `rightHip`, `leftShoulder`, `rightShoulder`) with `maxSwing`/`maxTwist` limits.
    - 6 `revolute` hinges (`leftKnee`, `leftAnkle`, `rightKnee`, `rightAnkle`, `leftElbow`, `rightElbow`) with anatomical min/max limits around `axis: [1, 0, 0]`.
  - **`DEFAULT_DIMENSIONS`**: ~7.5-head athletic proportions in world meters (~1.82 m standing height).
  - **`COLLISION_GROUPS`** (`WORLD`, `CONTROLLER`, `RAGDOLL`) and `interactionGroups(membership, filter)` keep the kinematic movement capsule and ragdoll bodies colliding with `WORLD` geometry without self-colliding.
  - **Stage Basis & Math**: `STAGE_RIGHT`, `STAGE_UP`, `STAGE_DEPTH`, `STAGE_QUAT`, quaternion helpers (`mulQuat`, `conjQuat`, `normQuat`, `slerpQuat`, `rotateVec`, `eulerDegToQuat`, `quatFromAxisAngle`, `quatFromUnitVectors`), `solveTwoBoneIK3D`, `pose3DToSkeleton`, `blendSkeletonPoses3D`, and `createRigProfile`.

- **`src/character/cel-shader.js`** — *The First Slam Dunk* / Takehiko Inoue NPR GLSL shaders:
  - `createSlamDunkMaterial` — Stepped 2/3-tone cel lighting, paper grain, screen-space diagonal G-pen cross-hatching inside shadows, plus warm lantern and cool alley rim lighting.
  - `addSmoothOutlineNormals`, `createInkOutlineMaterial`, `createOutlinedMesh` — Back-face inverted-hull variable-thickness ink outlines with averaged position-quantized normals so outlines stay crack-free across sharp corners and seams.

- **`src/character/humanoid3d.js`** — `Humanoid3D`:
  - Sculpted 3D character mesh hierarchy driven by `applyPose(pose)` (`joints` & `orientations`), including dynamic 2-segment tie swing (`tiePitch`/`tieRoll`), glasses jolt (`glassesPop`), sculpted dress shoes, switchable fist/open-palm hands, expressive Inoue `CanvasTexture` face, 3D Reject stamp prop, and tapered kinetic slash crescent trails.

- **`src/character/ragdoll.js`** — `RagdollSimulation`:
  - Full 6-DOF 13-body Rapier ragdoll (`activate`, `applyImpact`, `setMotorTone`, `beginRecovery`, `step`, `readSkeletonPose`, `deactivate`) spawned directly at the live 3D joint positions and orientations (zero spawn pop).
  - **Rapier 0.19 invariants**:
    1. Call `colliderDesc.setMass(mass)` and `body.recomputeMassPropertiesFromColliders()` before applying impulses.
    2. Call `joint.setLimits(min, max)` and `joint.setContactsEnabled(false)` *after* `world.createImpulseJoint(...)`.
  - Drives spherical swing-twist cone constraints, revolute motor springs, impact knockback flailing, settle damping, and `recoveryYaw`-locked uprighting recovery back into `CharacterAnimator`.

- **`src/character/animator.js`** — `CharacterAnimator`:
  - Evaluates 3D pose keyframes with smoothstep/SLERP interpolation, procedural 3D `walk`/`run` locomotion using `solveTwoBoneIK3D` + counter-twist + turn banking, velocity-driven `airborne` blending, cross-fades (`startTransition`), landing squash/glasses springs (`stepSprings`), and ragdoll recovery blending.

- **`src/character/controller.js`** — `CharacterController`:
  - Owns the kinematic Rapier capsule, `KinematicCharacterController`, `CharacterAnimator`, and `RagdollSimulation`.
  - Drives screen-relative 360° 3D locomotion (`yaw` & facing updates), jump/vault/drop trajectories, crouch-capsule `slide`, Sifu combat spacing/hit detection, input buffering, cooldowns, and ragdoll/recovery lifecycle.

- **`src/character/rig-overlay.js`** — `RigOverlay3D`:
  - Renders 17 3D joint spheres and 16 3D bone cylinders in the character scene (`update(pose, { visible, ragdoll, recovering })`), color-coded by normal/ragdoll/recovery state.

### 2. Playable Character Definitions (`src/characters/`)

- **`src/characters/index.js`** — Character registry (`characters`, `defaultCharacter`, `getCharacter(id)`).
- **`src/characters/worker/`** — Reference Office Worker (`id: 'worker'`):
  - `profile.js` — `workerMoves` and `workerProfile` (palette, moves, overrides via `createRigProfile`).
  - `clips.js` — 3D pose descriptors (`pelvisPos`, `pelvisRot`, `spineRot`, `headRot`, IK foot targets / joint angles, tie/hand/stamp channels) for `guard`, `crouch`, `leap`, `tuck`, `falling`, `landAbsorb`, and `workerClips` (`jump`, `vault`, `drop`, `slide`, `punch`, `kick`, `special`, `stamp`).
  - `index.js` — Exports `workerCharacter`.

### 3. World, Rendering & HUD (`src/`)

- `src/game.js` — Stage projection (`project`, `ground`), arena colliders (`ledges`, `bag`, `boundary`), `arena` query interface, and `Game` facade delegating character state to `CharacterController`.
- `src/render.js` — Three.js isometric alley stage, offscreen `WebGLRenderTarget` (`720x600`) with `Humanoid3D` + `RigOverlay3D`, wet-pavement GPU reflection shader sampling the character render target, camera tracking, crates, punching bag, nameplate, and hit bursts.
- `src/inspector.js` — Controls `#rig-panel`, `#rig-toggle` (`V`), and `#test-impact` (`B`), displaying `mode` and `jointCount` / `boneCount`.
- `src/main.js` — Input bindings, fixed-timestep loop, DOM HUD sync, `Inspector` wiring, and `window.__versus` test hooks.
- `src/street.js`, `src/props.js`, `src/effects.js`, `src/audio.js`, `src/move-icons.js` — Alley shader & rain, crate/bag rendering, impact bursts/paperwork, Web Audio synthesis, and SVG action icons.

---

## How to Add a New Character

1. **Create `src/characters/<id>/profile.js`**:
   - Define the character's move catalog (`jump`, `vault`, `drop`, `slide`, `punch`, `kick`, `special`, `stamp`, or custom timings/power) and `palette` colors.
   - Build `profile = createRigProfile({ id, name, dimensions, masses, radii, movement, ragdoll, joints, moves, palette })`.
2. **Create `src/characters/<id>/clips.js`**:
   - Author 3D pose descriptors (`guard`, `crouch`, `leap`, `tuck`, `falling`, `landAbsorb`) and normalized `[t, pose]` timelines.
   - `CharacterAnimator` automatically drives the canonical 17-joint 3D rig and `Humanoid3D` + `RagdollSimulation` + `RigOverlay3D` reuse it automatically.
3. **Create `src/characters/<id>/index.js` & Register**:
   - Export `{ id, name, profile, clips, moves }` and register it in `src/characters/index.js`.
   - Pass a specific character to `new Game(effect, getCharacter('<id>'))` (or add a selector in `main.js`).

---

## Verification Checklist

- Run `npm run build` after changes to confirm clean bundling.
- Run `npm test` (with `CHROMIUM_PATH` if needed) to verify:
  - Normal playback, deterministic `?manual` stepping, and viewport resize repaint.
  - Parkour routes (`vault` onto low/upper/right crates, `drop`), `slide`, walk vs. run speed ratio, and boundary collisions.
  - Combat spacing (`brace`), hit detection, out-of-range misses, special cooldowns, pause menu & reference artwork images.
  - Rig Inspector (`V`), `Test impact` (`B`) 3D ragdoll activation, floor/obstacle collision, and recovery back to standing `idle`.
