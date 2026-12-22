# Worker rig checkpoint

The starting checkout has extensive uncommitted work including the user's artwork and the previous art pass. Preserve it. The user runs the game locally and does not want previews.

## 2026-12-22 · Scored specials and authored falls

The [local scored roster](README.md#local-scored-specials) now has one special per fighter and a compact on-screen announcement per completed cast. Team-only casts require eligible allies. The online duel input set remains unchanged. Live and sprite gameplay share one swept collision capsule for authored knockdowns, with a brief hold, two floor contacts and recovery. The legacy ragdoll identifiers remain in clip metadata. Earlier dynamic fall descriptions are superseded.

Node checks cover all twelve casts, damage sharing, buffs, summons, cooldowns and the fall curve. Both builds passed. Browser checks of timing, visual readability, attachments and simultaneous announcements remain pending manual validation. No sprite generation or captures ran.

## 2026-12-22 · Clock Out 1v1

[Scope](concept/Clock-Out-1v1.md) · [Local tests and operator commands](README.md#clock-out-1v1) · [Roadmap](concept/Clock-Out-Plan-Art/Plan.md)

**A · Baseline** · Inspected the staged and unstaged local gameplay, existing sprite separation, instructions, README and prior checkpoint. Retained the office, rooftop, training, full local roster and source artwork. Added the missing Anchor, chain and service layers in this checkout. Pinned Anchor 1.2.2, MagicBlock SDK 0.20.2 on both sides, web3.js 1.98.4, SPL Token 0.4.15, wtransport 0.7.2 and LiteSVM 0.3.3. Read-only RPC checks identified devnet genesis `EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG` and US ER validator `MUS3hc9TCw4cGC12vHNoYcCGzJG1txjgQLZWVoeNHNd`. The [event form](https://build.magicblock.app/?stage=blitz) and [listing](https://luma.com/9psgd8hp) were reviewed. Confirm live availability, cutoff and eligibility separately.

**B · Local compiled program** · `npm run test:escrow` passed with disposable identities, actual SBF v0, Anchor initialization, classic SPL checked transfers and referee reports. The installed VM rejected the compiler's default v3 bytecode. Fixtures emulate the two delegation flags and Magic executable. The local test never executes a MagicBlock CPI. Checked 100/100 → 90/90 plus 20 in escrow → 110/90 or 90/110, restoration to 100/100, unsolicited dust, self/third join, expired join, serialized cancel/join orderings, forged referee and skipped/repeated reports, wrong accounts and result, premature/duplicate settlement, missing ATA and recreation, repeat refunds and timeout with a missing then late Duel. Simulated a lost response after payment, reopened SQLite, and observed one submission. The competing instructions were executed serially in the VM.

**C–F · Integrated locally, live acceptance pending** · The wallet lobby, history, receipt verifier, faucet, operator rehearsals, browser controls, transport, authoritative simulation and outbox are implemented. The Rust service runs shared Rapier and chain logic in a child Node process. The trusted referee supplies tick timing. `npm run test:duel` passed for challenges, replay prevention, reconnect, mug ownership and throw, KO freeze, forfeit, void, overtime, SQLite and receipt filtering with synthetic RPC data. Rust loopback WebSocket and WebTransport tests passed, including origin rejection, stream fragmentation and bidirectional datagrams. User requested separate deployment. No deployed program, mint, escrow, duel or transaction identifiers exist for this run. No devnet writes, funding, public hosting or submission.

**G · Validation** · Workspace check, Rust format check, production and live-reference Vite builds, working-tree diff check and separate unit, physics, motion and sprite groups passed. The staged diff still reports a pre-existing blank line at the end of Plan.md. The index was left unchanged. Vite warns about the large rendering chunk. Node reports experimental SQLite, optional bigint JS fallback and the existing Rapier initialization warning. The production graph excludes server and baker code. No browser, capture, browser benchmark or bulk bake was run. No new atlases. Production still uses the collision-figure fallback where art is missing.

**Pending manual checks** · Run the actual ER round trip, scripted win/draw/forfeit/timeout and recovery with the service stopped after separate setup. Record public addresses and signatures only. Two independent browser profiles on different networks must confirm both deposits, live ER reports, matching receipt after reload, account switch, session recovery, open cancellation, full refund, restart, fresh rematch, contested join, grace period, TCP and UDP 443, blocked UDP fallback, visual timing, prop attachment and roof reveals. Keep browser checks user-invoked under [Agents.md](Agents.md).

## 2026-12-21 · Offline sprite migration in progress

[Plan.md](concept/Clock-Out-Plan-Art/Plan.md) is authoritative. The entries below this update describe earlier builds. Their browser commands, capture practices, coupled office travel and production rig decisions are superseded. Preserve the staged source and finalized artwork. The checkout already has a connected office, human-driven roof reveals, training, local and solo matches, role kits, equipment, teams, navigation and three incidents.

**Implemented in code** · The source rig remains in the live development build and the independent baker. The Developer pass narrows cloth around the torso, arms and legs, retains IK lengths, and adjusts cel planes, ink, highlights, brows and fist accents. The baker handles sequential eight-view orthographic samples, cropped pages, sockets, event keys, versioned output and interruption checkpoints. The production module graph selects lightweight actors, a bounded atlas cache and contact profiles. It keeps 60 Hz movement and combat, prop handling, room masks and 3D world physics. See [README](README.md) for commands.

**Release status** · No rendered atlases have been generated. All twelve profiles have calibrated gameplay points. All twelve still need asset production and visual sign-off. Use `npm run dev` for the live source model. `npm run dev:sprites` and the production build show a simplified collision figure wherever frames are missing. Production knockdown uses a single dynamic body and slip-based fall and recovery artwork. The 13-body simulation stays available in the live reference. A seeded bot run diverged in score (live 3–0, sprite simulation 3–1 after 720 ticks). Review impact travel, positioning and match balance before release.

**Browser-free evidence** · On Node 24.5, the original six-bot simulation measured 1.009 ms median and 2.524 ms p95 per tick. After separation, `npm run profile:cpu` used seed 1, six fighters, 120 warmup and 600 measured ticks. In a controlled movement run with matching final coordinates, live measured 0.261 ms median and 0.620 ms p95. Sprite simulation measured 0.179 ms and 0.378 ms. The seeded bot workload measured 0.898/1.972 ms and 0.263/0.820 ms respectively. These are individual CPU runs. Bot outcomes differ and none of these figures measures rendering or browser FPS.

**Validation** · The four Node groups, motion and gait scripts, live comparison build, production graph check, standalone renderer module compilation and diff checks passed. All 23 finalized art references resolve and match the staged roadmap. Synthetic in-memory exporter checks cover interruption, reuse, deduplication and cache invalidation. Live and sprite main bundles measured 3,005.91 kB and 2,871.56 kB before gzip, excluding any generated pages. Vite still reports a large main chunk. Rapier emits its initialization deprecation warning.

**Pending user-only validation** · Review the Developer source, then try a single idle bake at 192 px and 12 fps. Check repeat, interruption/resume, actual memory, transparency, eight directions, contacts, gear and back views in-game. Compare 192/256 px and 12–24 fps before wider production. Skinning, WebGL rooftop, Playwright, manual frame profiling, final art review and roster migration remain pending. No Chromium, browser benchmarks, screenshots, previews, recordings or bulk baking were run. Keep these manual activities separate under the WSL rules in [Agents.md](Agents.md).

## Historical checkpoints

### Implemented

- Replaced the rigid renderer and old overlay graph with the hierarchy in frontend/src/character/hierarchy.js and the Three.js skeleton in frontend/src/character/skeleton.js. The 29 bones have 25 distinct pivots. The 13 Rapier bodies and the authored motion controls remain input sources.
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

- The desktop guard in `frontend/src/characters/worker/clips.js` has a lower pelvis, wider stance and closed fists. Keep the motion defaults separate. The camera, action durations and physics dimensions are unchanged.
- `humanoid3d.js` and `head.js` reshape the sleeves, cuff openings, shirt, tie, watch, trousers, shoes and neck-to-head proportions.
- `frontend/src/characters/worker/paint.js` maps the large left figure in `concept/CharacterArt.png` to the skinned garments and rigid accessories. Keep the PNG with the game. The shader blends the paint into the existing material on the reverse side. If the silhouette changes, check the fitting pose and garment spans in that module.
- `frontend/src/render.js` and `frontend/src/effects.js` project the pose onto the wet floor for the cast shadow. V also shows the original cyan ring.
- `tests/skinning.mjs` now verifies UV coverage and guard proportions. Reduced the depth and forward offset of the shared knee ring, retaining the original volume tolerance.

## Verified 2026-12-19

The fitting pass now skins the existing shared knee normals when calculating paint coverage. The thigh and shin sample the same texture coordinates and blend weights across their common edge. The browser suite passed after this change, including the new seam checks and the original volume checks. Motion, gait, the production build and `git diff --check` passed. Vite still warns about the JavaScript bundle size. No preview files were saved.

The art pass is ready for in-game review. The reverse view uses local materials because the large illustration only shows the front three-quarter view. If a new painted back view becomes available, add its registration in `frontend/src/characters/worker/paint.js`. This checkpoint is the only progress record.

## Smaller desktop framing and flatter paint, 2026-12-19

The user requested a smaller fighter and a more 2D appearance. `desktopZoom` in `frontend/src/render.js` frames the guard at about 18% of height on 16:9 and about 21% on the wider screen in the supplied screenshot. X retains the earlier close-up. The renderer filters the character texture at distance. The world scale, motion, contact distances and hitboxes are unchanged.

`cel-shader.js` keeps the painted regions flat, limits colored reflections to short edge strokes and varies ink weight under folds. The default line widths live in `humanoid3d.js`. The production build, motion, gait and Chromium tests passed, including four desktop framing checks in `tests/skinning.mjs`. No screenshots were saved.

## Fighter scale correction, 2026-12-19

The user found the worker oversized next to the storefront after the camera change. Kept the framing and reduced `modelScale` in `frontend/src/game.js` from 1.24 to 0.84. The worker is now 32% smaller relative to the alley. The resting guard measures about 101 alley pixels, or 12% of screen height at 16:9 and 14% at 2558 × 1184. These targets supersede the earlier camera-only figures.

Stride conversion, strike placement, rig overlay, cast shadow and reflection use the model scale. Adjusted the P1 label, contact shading, splash sizes and paperwork origins. Added a world-size check in `tests/skinning.mjs`. Production build, motion, gait, diff checks and the full Chromium suite passed with captures disabled.

## Pose sheet moves, 2026-12-19

The five numbered sheets now drive a revised sprint and strikes plus 16 additional attacks and a deliberate trip, slip and recovery. Press T for the clickable list. The new keys are documented in `README.md`. The player starts aerial attacks on the ground. G triggers the mishap and normal running stays uninterrupted. The smaller model scale remains 0.84.

- `frontend/src/characters/worker/techniques.js` builds the extra sequences using poses from `clips.js`. The shortcut, hit timing, attacking limb, launch and landing times live in `profile.js`.
- `animator.js` interpolates through passing keys and holds repeated values still. `rig.js` solves hand support for the sweep, wheel, landings and seated recovery. `controller.js` and `game.js` handle ballistic motion, contact and damage timing against the bag.
- `tests/techniques.mjs` samples 201 poses per new move, checking contact, guard return, limb lengths, clearance, hand support and continuity. The full Chromium suite passed with captures disabled, including direct inputs, the T list and all 17 moves in Rapier. Separate checks verified queued moves and misses from beyond reach. The production build and diff checks passed. Vite still warns about the bundle size.

No previews were made. Review timing in the game with X and Z. Adjust the authored keys if a silhouette needs revision. The wrist solver plants the wrist, with the fingers following as one open hand.

## Clock Out roster, 2026-12-21

The roster has six employees and six managers. Software Developer keeps the worker ID, original painted model and 0.84 scale. The other 11 use the shared 29-bone rig and moves with individual guards, proportions and outfits. Click the header portrait or press backtick to choose a fighter. Brackets cycle through fighters. A change starts a fresh training round and releases the previous world and model. R retains the selected fighter.

- `frontend/src/characters/roster.js` holds the guard targets, appearance settings and portrait crops. The four original employee and management PNGs in `concept/` must ship with the project.
- `frontend/src/character/wardrobe.js` builds the clothing and gear. `frontend/src/characters/staff-paint.js` attaches sleeve and trouser samples to the meshes. Faces and hair use `frontend/src/character/head.js`. The standing elbow directions in `rig.js` are optional and leave floor supports unchanged.
- The production build and Chromium suite passed with captures disabled. The suite covers all 204 fighter and technique combinations, selection, switching, paint coordinates and skinned jackets. A separate Rapier check verified ragdoll impact and recovery for all 12 fighters. Vite still warns about the JavaScript bundle size.

No previews were made. The new fighters share attack animations. Visual fidelity and clipping in extreme poses still need an in-game art review.

## Rooftop Arena, 2026-12-21

The arena uses `concept/RooftopArena.png` at 1660 × 948. The shader blends in the empty tiles from `frontend/src/rooftop-floor.png` where the original shows two fighters. The source image is unchanged. `frontend/src/game.js` traces the terrace around the office, desk, lounge, railings and planters. The existing training target, crates and 0.84 fighter scale remain.

`frontend/src/rooftop.js`, `frontend/src/rooftop.frag` and `frontend/src/roof-papers.js` animate the skyline, traffic, planes, office lights, trees, loose pages and storms. Sound includes delayed thunder. The desktop camera clamps to the new artwork. The previous street assets remain unused.

Production build, diff checks and Chromium passed with captures disabled. Tests include rooftop pixel changes, a stationary floor during parallax, reduced motion and both parkour routes. A separate run verified eight directions against the Rapier perimeter. Vite still reports the large JavaScript bundle warning.

## Open rooftop, 2026-12-21

Removed the Parkour group and the standalone jump, vault, drop and slide across all fighters. Removed the three crates, their Rapier colliders, ledge targeting and climb prompts. The bottom controls now show Movement, Combat and Specials. The punching bag and roof perimeter remain solid. Airborne attacks and the trip still use their own flight timing.

The production build, diff checks and Chromium suite passed with captures disabled. The browser checks exercise the former shortcuts and walk across the cleared floor in both directions. This supersedes the earlier climbing route checks.

## Corner Office and expanded roof, 2026-12-21

The terrace now reaches the front rail and side aisles. E by the glass doors or a click on Office moves both fighters into the side view. E at the right end or a click on Rooftop returns them. The shared camera follows both fighters indoors and in local play. The CEO is the default sparring partner. The CPU responds to attacks inside. Enter toggles local play. See README.md for both control sets.

C grabs and throws. Q smashes. Loose laptops, mugs and plants use right wrist contact, a fixed release direction, simulated flight and animated debris. Held objects travel between rooms. Reset restores the floor items. Large furniture stays in the painted backdrop. The office uses frontend/src/office.png. Simulation and rendering live in frontend/src/game.js, frontend/src/render.js and frontend/src/office-props.js.

Production build, diff checks and Chromium passed with captures disabled. The suite includes tests/arena.mjs, interaction timing for all twelve characters, CPU retaliation, local play, camera framing and walking weight transfer. A separate eight-direction sprint check reached the new perimeter. Vite still warns about JavaScript bundle size. The visual review remains with the user.
