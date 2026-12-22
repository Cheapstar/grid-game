# CLOCK OUT / After Hours
## From the playable prototype to a complete local demo

**Authoritative development roadmap · 22 December 2026**
The existing checkout is ahead of the Corner Office entry in [the checkpoint](../../RIG_CHECKPOINT.md). Preserve the staged work. Keep the adjacent art folder intact. This plan governs architecture and acceptance. The checkpoint records results and pending checks, and [README](../../README.md) describes operation.

![Interior and terrace](art/interior.png)

**Pitch** · The team is packing up when management assigns overtime. A developer can land exactly two good punches. After that, he needs a tie, a laptop or an exit route. A player who never lands a punch should still be able to win.

**First playable release** · One continuous office floor, all twelve selectable staff, a short overtime announcement, solo against bots, local versus, optional corporate incidents, score, result and rematch. Preserve training. Prove a complete duel before scaling to teams. Extra districts stay deferred. The separate 1v1 milestone below supersedes the previous deferral of remote play.

## Current online milestone · Clock Out 1v1

[Clock-Out-1v1.md](../Clock-Out-1v1.md) supersedes the earlier online team and Night Market proposals for this milestone. Keep offline training, the complete local roster and the sprite roadmap. The new default screen offers an invite-only Developer versus CEO duel and a direct practice link. Use the shared 60 Hz simulation, two punches versus boxing, one shared mug, both office thresholds and local roof visibility. Exclude bots, incidents, faction abilities and paired teleportation online.

Gate A covers the baseline and SDK pins. B requires deterministic escrow conservation. C requires actual devnet delegation, referee events, return and settlement. D–F cover two-wallet recovery, network play, disconnects, durable submissions and independent receipt checks. G requires a manually verified remote duel and a separate refund. Local implementation can proceed while deployment is separate. No gate requiring live evidence can pass on simulated transport. See [operations](../../README.md#clock-out-1v1) and [evidence](../../RIG_CHECKPOINT.md).

## Migration order and acceptance

**Superseded** · Building the level first, solving and skinning every character in production, rendering a live model to a target per fighter, binding painted garments during gameplay, hiding a detachable mesh at runtime and automatically running full Chromium checks are retired decisions. The rig remains permanent authoring infrastructure. The world retains Three.js, 3D coordinates, Rapier and the elevated camera. Sections 02–06 describe gameplay to preserve, verify and continue in phase 7.

| Phase | Work and exit evidence |
|---|---|
| 0 | Inspect code, update this plan and profile the live baseline. Record CPU and bundle evidence separately from pending user-run browser measurements. |
| 1 | Refine Software Developer against worker, employee and action sheets. Verify lean silhouette, natural limbs, expressive eyes and mouth, shirt brushwork, angular cel planes, restrained ink, exaggerated anticipation and follow-through at normal distance and X. Keep original art unchanged. |
| 2 | Prove repeatable one-command transparent orthographic bakes. Verify eight views, crops, pivots, events, cache hits, changed-clip invalidation and interrupt/resume on worker idle, gait and a strike. |
| 3 | Draw directional frames in world space. Validate all eight headings, stride, pauses, hit stop, variable frame durations, scale and smooth 60 Hz motion. Verify the production module graph excludes authoring code. |
| 4 | Verify hit and miss synchronization, carry, transfer and release on both sides, gear loss, shadows, reflections, knockdown, air arcs, room depth, roof masks and split view. Existing training and match mechanics must pass. |
| 5 | Compare the same warm scene with two and six fighters. Require convincing in-game likeness and measured improvement within the memory budget. Reject comparisons using missing frames. |
| 6 | Migrate all twelve via the same source registry and exporter. Review every guard, outfit, distinct kit, recovery and training combination, including back views. No renderer edits per new ID. |
| 7 | Resume remaining connected floor, individual combat, equipment, incident and team work below. Preserve progress already in the checkout. |

### Permanent production workflow

1. Keep source in `frontend/src/character/` and `frontend/src/characters/`. Edit profile, guard, wardrobe, registered paint, move keys, gait, IK and interpolation there. Use `frontend/src/rules.js` and gameplay profiles for timing. Validate the authoring rig with Node motion checks. Keep development access to the live model for comparisons.
2. After the source art pass, the user can explicitly invoke the standalone tool in `frontend/tools/sprite-baker/` from the repository root. Start with `npm run bake -- --character worker --animation idle`. Try `--resolution 192 --fps 12` then 18 and 24 fps at 192 and 256 pixels for one clip. Once budget and quality pass, `npm run bake -- --character worker` selects one fighter and `npm run bake -- --all` selects the roster. Never run these as part of a build or test.
3. Use one explicit development Chromium/WebGL context, one worker, one character and one animation at a time. Pose the original model and render eight 45° views with fixed orthographic framing. Read transparent pixels directly from the target. Trim alpha bounds, record original coordinates, deduplicate exact pixel matches, pack padded pages and publish versioned metadata under `frontend/public/sprites/characters/`. Cache by source content, selected clip, art, settings and tool version. Persist each frame incrementally outside public. Repeat the same command after interruption. Publish only complete animations. Report progress and peak memory, release textures, geometry, materials, targets and browser resources. Avoid retaining frame sets in RAM.
4. Runtime consumes only gameplay profiles, simplified collisions, lightweight materials, active atlases and metadata. Each animation identifies the clip and facing, frame start and duration, page and rectangle, original dimensions and trim offset, ground pivot, left/right wrist and foot, equipment sockets, events and hit/recovery times. Coordinates use top-left image pixels. Subtract the original ground pivot before applying world scale. Keep movement, hit checks, release, recovery and cooldown at 60 Hz. Select visual frames using simulation phase and distance for gait. Sample contact and prop events exactly even between regular frame boundaries. Never drive damage from an image or delay simulation for a download.
5. Verify in the running game. Keep changes and measured results in the checkpoint. Missing production assets are a migration gap. A successful build alone cannot satisfy the visual or performance gates.

### Current implementation and release status

The first source pass, offline tool and sprite path are in the repository. The user has yet to run a bake or compare the result in-game. No character has passed the visual migration gate. Phase 7 work already in the checkout includes the two thresholds, room masks, lineup, scored play, role kits, incident scheduler and bots. Retain these during migration.

- Use `npm run dev` for source review. Use `npm run dev:sprites` to check a published clip. In training, X zooms, Z slows time and V shows live pivots or sprite sockets. Restart or reload after publishing. Keep both head and foot space in view.
- The baker loads the existing profile and kit. Choose a training ID such as `punch`, follow-up such as `hookKick`, kit ID such as `skill0`, miss such as `skill0Miss` where authored, or a gait such as `walkCarry`. The selection automatically includes alternate clothing for detachable gear. Add future profiles in the registry, kit and source paint tables. Never add a renderer branch for an individual fighter.
- Keep gameplay anchors in `frontend/src/sprites/contacts.json` under version control. The CLI refreshes the selected profile. Use `npm run contacts` to recalibrate all guard, strike and interaction points without rendering. Run `npm run test:sprites` to detect drift. The capsule controller uses these points even if a texture is still loading.
- `frontend/tools/sprite-baker/cli.js` accepts `--resolution 192|256` and integer `--fps 12..24`. Set `CHROMIUM_PATH` for an existing local executable when needed. The renderer uses one target with three times the nominal guard resolution on each axis for overscan. Measure actual crops and padding. Ctrl+C stops at a work boundary. Rerun with identical settings to reuse `.sprite-cache/` records and finished content versions. Only the user invokes Chromium. The CLI shares a lock with browser tests and profiling.
- Deliver `frontend/public/sprites/characters/<id>/index.json` with the versioned clip JSON and PNG pages it points to. At 23° elevation, direction 0 looks downstage and 2 looks right. The direction array indexes facing. Sample starts are normalized and durations are seconds. Crop and socket pixels share an untrimmed origin. Place each rectangle relative to the ground pivot and divide offsets by pixels per metre before applying world scale.
- `npm run build` selects sprite modules at build time. The production graph check rejects live deformation and offline tools. Knockdown uses one temporary Rapier body and fall/recovery art derived from the slip. Compare trajectory and timing against the live 13-body physics reference. A simple collision figure covers missing frames. Any fallback during measurement is a release gap.
- `npm run profile:cpu` compares browser-free simulation only. For user-run frame measurements build with `npm run build:live`, then run `npm run profile:browser`. Repeat after `npm run build` with complete sprite assets. Use `TEAM_SIZE=1` and `TEAM_SIZE=3` separately. Compare the seed-1 1440 × 900 runs after warmup, flag fallback frames, record the results and finish with the sprite build.

### Texture and profiling budget

Start at 192 pixels and 12 fps. A square guard-sized RGBA8 second across eight views costs 13.5 MiB at 192/12, 27 MiB at 192/24, 24 MiB at 256/12 and 48 MiB at 256/24 before padding. Measure actual cropped pages separately. Provisional limit 96 MiB resident character pages across six fighters (16 MiB each on average), excluding world textures. Use at most 1024² per page (4 MiB without mipmaps), load active pages lazily, share and evict inactive ones. Compare PNG transfer bytes with decoded RGBA and evaluate GPU compression after checking alpha edges. Deduplicate identical trims. Disable directional mirroring unless clothing, handedness, sockets, text and attack arcs all survive. Do not mass-produce maximum settings.

For manual comparisons use the same machine, browser, resolution, roster, seed, inputs, room, warmup and 60-second interval. Record median and p95 frame time, FPS, calls, bodies, resident textures and growth over ten restarts. Target 60 FPS. Measure before expanding beyond six. Keep offline time, CPU simulation cost and GPU frame time separate.

### WSL safety and regression protocol

Verify script and import chains before execution. Default `npm test` must stay Node-only. Safe groups are `npm run test:unit`, `npm run test:physics`, `npm run test:motion` and `npm run test:sprites`. Safe direct checks include `npm run build`, `node tests/motion.mjs`, `node tests/gait.mjs` and `git diff --check`. Keep all browser tests. Only the user invokes `npm run test:browser`, `npm run test:full`, browser profiling or Chromium baking, separately. Agents must never launch Playwright or Chromium, run browser benchmarks or bulk bakes, generate screenshots, previews or recordings, or alter Windows/WSL configuration. Never overlap browser testing and baking. Record unrun checks as pending manual validation.

## 01 / Protect the work already done

| Checkpoint evidence | What to preserve |
|---|---|
| Live reference with 29 bones, 25 pivots and 13 Rapier bodies | Keep offline hierarchy, skinning, shared ink and paint matrices, hand sockets and authored controls. Hands and shoes are rigid. Review back views and clipping in extreme poses locally. |
| Worker and 11 staff variants, 204 fighter/technique combinations tested | Keep worker ID, roster IDs, portraits, guards, wardrobe and full training move library. Separate match permissions from training access. |
| Current modelScale 0.84 | Keep world size and contact alignment. Historical alley reference is about 101 pixels, 12% at 16:9 and 14% ultrawide. Check the new room against doors and desks before changing zoom. |
| Rooftop shader and animated world | Preserve patched empty floor, parallax, weather, delayed thunder, paper motion, shadows, reduced motion and rail boundaries. Keep the floor stationary under player feet. |
| CEO CPU partner, local mode, punching bag, shared camera | Preserve retaliation, selection, reset and bag in training. Keep the bag disabled in competitive matches. |
| C grabs or throws, Q smashes | Preserve wrist contact, laptop, mug, plant, flight, debris, reset and ownership. Keep large furniture static initially. |
| Two open doors, independent rooms, human-driven roof reveals | Coupled E travel and side lane superseded. Preserve traversal and held gear. |
| Parkour removed | No standalone jump, vault, slide, drop or crates. Authored aerial attacks and the G mishap retain their trajectories. |

Read local Agents.md and README.md first. Inspect git status and diffs. Preserve uncommitted user artwork and code. Never clean, hard-reset or re-scaffold. Use existing JavaScript, Vite, npm and test conventions. No framework migration. Keep the source concept PNGs, especially CharacterArt.png, RooftopArena.png and the four roster sources. Reference illustrations in this pack do not replace registered textures.

## 02 / Continuous level and roof regression targets

![Exterior with roof present](art/exterior.png)

**Map authority** · The opening image fixes room adjacency and cubicles. The exterior image fixes the closed roof and sightlines. Use the same two doorway coordinates for both states. Illustrations vary in perspective. Do not crossfade two full screenshots or trace separate collision networks. The legacy side view is superseded. The current arena, floor art, navigation and game modules already implement a connected floor. Treat the construction sequence below as verification targets.

1. Keep terrace coordinates as the anchor. Survey current rail, glass and furniture bounds in frontend/src/arena.js and frontend/src/game.js. Put both open thresholds, the interior extent, static footprints, room volumes, spawn pads and prop anchors into one arena definition. Draw the outlines in a debug toggle. Use that data for rendering, physics and bot routing.
2. Walk one fighter inside while the CEO stays outside. Throw a mug back through the doorway. Check floor contact, depth, clipping and camera follow. Check this before extending the room.
3. Build the office with modular floor, low cubicle partitions, glass, separate cutaway roof sections and simple solid furniture. Reuse the painted skyline and light treatment. Split visible props from scenery so a picked-up laptop leaves no duplicate. Keep the cafe table, couch, planters, wet tiles and continuous railing. No stairs.
4. Use two open passages between terrace and office. Connect through staggered aisles, with one path past the printer and another past the meeting room. Allow two capsules to pass in main routes. Test corner clearance with the widest silhouette. Use desk clutter for character without blocking every path.
5. Put a glass meeting room at the back with round table, whiteboard, chairs and display. Give it a clear doorway. At rear left keep a compact restroom with a privacy turn, stall doors and sinks. No oversized clearings. Minimize collision detail around small props.
6. Outdoors keep the roof up. On entering the office fade the local roof and obstructing front walls over roughly 300 ms. Treat restroom and meeting room separately. Use different entry and exit thresholds to prevent flicker. In shared local play reveal the union of rooms occupied by human players. Bots alone never trigger a reveal. Keep colliders active during fades. Use an outline when furniture masks a fighter.
7. Keep one elevated camera orientation. Follow the human with a dead zone in solo, framing nearby threats. In local mode frame both humans, clamp to map bounds and limit zoom. If opposite corners make faces unreadable, test a distance-triggered split view before sacrificing free movement. Keep controls screen-relative through doors.

**Gate** · Two players can separate, exchange a thrown item across the office boundary, circle through the other doorway, enter each room and reunite without reload, snapping, reset or lost ownership. Walk into every corner and sprint diagonally along glass. Replace obsolete room-switch assertions with these checks. Retain regression coverage for carried items.

## 03 / Make a match worth replaying

The rules below are tuning proposals. Keep them in one configuration file. Preserve existing motion timing, hit distances and controls until playtests justify changes.

- **Entry.** Training, Solo or Local. Choose side, fighter and incidents. Preserve portrait selection, backtick, brackets, Enter and R in their current contexts. Lock roster changes during scored play. Use the existing bindings from README for both players. Keep T, X, Z, V and G available in training. Keep the walkable doors.
- **Opening.** At 5:59 bags are packed. At 6:00 a notification reads “Just a quick task before you leave.” The manager closes the meeting room door behind them. The developer rolls up his sleeves. Skip to a three-count. Spawn at authored clear spots near the desks. Rematch skips the skit.
- **Duel.** First to three KOs or highest score after 90 seconds. **Team target.** 3v3, first to seven or highest score after 90 seconds. Solo controls one fighter plus five bots. Local supports opposite sides with four bots. Equal roster representation means three men and three women per faction. For exact parity per side offer 2v2, then consider 4v4 after profiling.
- **Resolution.** Start with 100 HP, three-second respawn and one-second protection ending on attack. No friendly damage. Resolve contacts together before awarding scores. One credit per victim, last valid enemy hit for environmental KOs within three seconds. At a tie run 20 seconds sudden death, first unequal score after a full tick wins, otherwise draw. Never softlock on simultaneous KOs.
- **UI.** Team score and time above, local marker, distinct team shapes, health, held item, cooldown and brief incident notice. Preserve the arena view. Pause on lost focus, clear held inputs, offer mute and reduced motion. Results show winner, KOs, prop KOs and rematch.
- **Simulation.** Preserve the existing physics step. Feed human and CPU commands into the same validation path. Track action phase, active limb, hit recipients, equipment, protection and recovery per fighter. Score from simulation events once. Audio, poses and particles consume results. Dispose listeners, world bodies and pending effects on reset.

## 04 / Author twelve personalities on the shared offline rig

![Worker art target](art/worker.png)

Read frontend/src/characters/roster.js, worker/clips.js, worker/techniques.js, profile.js, animator.js, rig.js, wardrobe.js and staff-paint.js in their actual checkout locations. Extend the existing character profile with move permissions, pose overrides, equipment sockets and recovery clips. Author timing against sampled contact poses. Keep simulation geometry consistent. Do not duplicate the rig per fighter.

**Only three trained fighters** · Graphic Designer, Operations Manager and CEO. They recover cleanly. The others gain reach, disruption, mobility or prop advantages. Make their desperation visible during anticipation and misses. Never randomly ignore a valid input for a joke.

| Role | Three identity actions for the demo | Weakness or tell |
|---|---|---|
| Software Developer | Straight, right hook, frantic tie whip | Only the first two look competent. Tangled recovery on miss. |
| Unpaid Intern | Blind slap, backpack swing, stumbling headbutt | Fast retreat, long stumble. |
| Graphic Designer | Roundhouse, flying side kick, precise chamber return | Strong spacing, exposed landing. |
| Accountant | Backhand, calculator toss, binder slam | Rolls up sleeve before slow overhead. |
| Sales Executive | Haymaker, belly bump, diving splash | Loud windup and prone miss. |
| Customer Support | Double slap, headset swing, coffee splash | Wide disruption, one cup per pickup. |
| Engineering Manager | Shove, shoulder charge, desk heave | Slow turn. Use a loose chair for the heave until movable desks exist. |
| HR Manager | Smiling slap, handbag swing, shoe throw | Uneven gait after losing a shoe. |
| CEO | Jab, slip counter, one-handed uppercut | Timing dependent, limited range. |
| Operations Manager | Grip, foot sweep, directional shoulder throw | Must close distance. Let interrupted grabs release safely. |
| Finance Director | Retreating jab, briefcase swing, paper distraction | Low sustained pressure. |
| Project Manager | Pointing jab, tablet swing, running slap | Committed forward momentum. |

Start with Developer versus CEO, then Designer versus Operations Manager. Add HR and Intern to prove equipment transfer and panic movement. Complete the remaining six in pairs. Give every character a distinct signature and recovery before adding more attacks. Keep ordinary movement, a basic attack and a fallback when equipment is gone. The concept sheets show poses, not guaranteed anatomical continuity. Correct stray limbs, duplicated accessories and broken contacts on the rig.

### Equipment and chaotic wins

Extend frontend/src/office-props.js. Each item has one stable ID, owner or world location, socket, durability and state. Use equipped → held → airborne → loose → held, or broken → cleanup. Taking off a shoe selects the sock variant or removes a separate shoe layer. Throwing it creates one recoverable object. Either side can retrieve it. Keep the second shoe visible. Resolve simultaneous grabs once. On KO drop held items and settle equipment before respawn so nothing duplicates. Reset restores the initial inventory.

First support existing objects plus tie, backpack and shoe. Add a rolling chair with capped speed, wall braking and one hit per target per launch. Keep shards and paper cosmetic. Show a clear pickup cue. Preserve Q smash and C throw. Add a contextual equipment action only after checking both control sets for conflicts. Demonstrate a win entirely from objects. Verify self-hit grace, blocked throws, missed strikes and impact attribution.

## 05 / Corporate Chaos

The [twelve character specials](../../README.md#local-scored-specials) supersede the two shared faction moves in local scored matches. Preserve the Developer’s radial Rage Quit and CEO’s Mandatory Meeting pull. Keep the 12-second cooldown, wall and dodge checks, equipment independence and incidents-off support. Show a compact team-colored announcement for every completed cast. Check simultaneous announcements and team-only eligibility.

Authored pratfalls supersede dynamic ragdoll physics in gameplay. The existing capsule sweeps against the world during launch, hang, impact and rebound. Keep the ragdoll and recovering identifiers for atlas compatibility. Validate the cartoon timing in both builds and check the floor contacts and return to stance in-game.

Use a seeded scheduler. Offer an incidents-off mode. Allow one incident at a time, no repeats until the eligible pool cycles, first after 15 seconds, at least 20 seconds between events, none during sudden death. Keep a forced-event option for tests. Cancel effects on reset, KO and result.

| Incident | First implementation | Fairness check |
|---|---|---|
| Corporate Affair | In team play a secretly paired adult man and woman from opposite sides meet, lower their fists and sneak off for four seconds. “Private meeting accepted.” | Use eligible bots first. Remove one per side, award no KO, return safely. Never force human controls off. |
| 70-Hour Work Week | Employees slump briefly. Coffee appears in reachable aisles and grants a short sprint burst. “Work-life balance has been discontinued.” | Cap slowdown, keep attacks responsive and expire all modifiers. |
| FIRED! | A manager telegraphs a red stamp. A tagged employee carries a cardboard box, drops it and returns with boosted knockback. | Dodgeable, no deletion from match, no instant KO. |
| Pizza Party / Client Call | Later add throwable healing slices and an awkward one-handed manager stance. | Add only after the first three pass repeat and cleanup tests. |

## 06 / Teams and release gates

Bots navigate the same doors and solids. Start with walkable waypoints around desk corners and route around the meeting table. Score distance, blocked sightlines, allies already attacking, reachable props and escape space. Use reaction delays and seeded choices. Avoid crowding one victim. Replan on stuck detection. Do not teleport. Pick safe respawn pads away from enemies. Verify a bot can pursue through either doorway and abandon an unreachable item.

**Phase 7 verification order** · The checkout already contains rules, lineup, navigation, kits, team modes and the first three incidents. Audit gaps before extending them.

| Order | Work unit | Evidence required before moving on |
|---|---|---|
| 0 | Inventory and reproduce checkpoint | Record dirty files, local test results, baseline frame cost and current binding map. |
| 1 | One door, then full connected floor | Independent players, local roof masks, prop continuity and two usable routes. |
| 2 | Developer vs CEO complete duel | Both sides playable, working overtime intro, score, ending and ten consecutive restarts. |
| 3 | Distinct kits and item loop | All 12 selectable. Retain 204 training combinations. Verify each signature hit, miss and recovery. One item-only victory. |
| 4 | Teams and incidents | Exercise 20 seeded bot matches, both factions, overtime and each incident forced and naturally eligible. Record stalls and score distributions. |
| 5 | Polish and handoff | Production build runs locally, no missing art, readable HUD, stable controls, reduced motion, audio mute, documented known gaps. |

If time runs short, keep the complete duel, one connected floor and four polished contrasting kits. Leave unfinished fighters available in training. Cut extra incidents, breakable furniture and larger teams first. Report scope honestly.

Retain knee volume and seam tests, painted UVs, support wrist, gait, 201-pose sampling, collisions, selection and switching, shadow alignment, stationary floor, local inputs and CPU response. Cover both threshold directions, cross-room throws, repeated door crossings, score ties, abandoned gear and pause during incidents. Review in the game with X, Z and V. No screenshots, recordings or previews. Log failures and measured results in the existing checkpoint. The supplied record reports prior passes and a Vite bundle warning. Recheck both.

## 07 / After the demo

Keep local mode. Extract serializable inputs, authoritative match events, seeded incidents and stable entity IDs as features are written. Later run the simulation on a server with server-validated commands, ownership and cooldowns. Test two clients, snapshot interpolation, reconciliation, reconnect and bot takeover. Verify concurrent pickup and KO disputes under packet delay before expanding rooms or ranking.

Extend the roster with more individual moves and back-view paint. Revisit environmental destruction, alternate modes, additional corporate incidents and new maps only after testing replayability. Treat the skyline as a layered backdrop. Keep the existing shader work. Extra locations below are future art directions.

## 08 / Art book and implementation index

The two opening panoramas govern layout. Use the following details for materials, poses and props. Older office studies show shared desks. Replace them with cubicles. The original rooftop image is the texture reference, not the final indoor layout. Do not bake illustrated fighters into scenery.

### Rooftop surface and lighting

![Rooftop surface and lighting](art/rooftop.png)

### Office props and staggered aisles

![Office props and staggered aisles](art/office.png)

### Restroom stalls and privacy wall

![Restroom stalls and privacy wall](art/restroom.png)

### Glass thresholds and terrace furniture

![Glass thresholds and terrace furniture](art/threshold.png)

### Developer, Intern and Designer

![Developer, Intern and Designer](art/employees1.png)

### Accountant, Sales and Support

![Accountant, Sales and Support](art/employees2.png)

### Engineering, HR and CEO

![Engineering, HR and CEO](art/managers1.png)

### Operations, Finance and Project

![Operations, Finance and Project](art/managers2.png)

### Employee actions I

![Employee actions I](art/actions1.png)

### Employee actions II

![Employee actions II](art/actions2.png)

### Management actions I

![Management actions I](art/actions3.png)

### Management actions II

![Management actions II](art/actions4.png)

### Sprint, trip and recovery

![Sprint, trip and recovery](art/run.png)

### Punch timing and overshoot

![Punch timing and overshoot](art/punches.png)

### Grounded kicks

![Grounded kicks](art/kicks.png)

### Rotational kicks

![Rotational kicks](art/rotation.png)

### Aerial kicks

![Aerial kicks](art/air.png)

### Future district • Underground Parking

![Future district • Underground Parking](art/garage.png)

### Future district • Night Market

![Future district • Night Market](art/market.png)

### Early style reference • Neon Bar

![Early style reference • Neon Bar](art/bar.png)

