# Versus — After Hours

A desktop office brawler with solo, local team battles and training, based on [Concept.md](concept/demo/Concept.md). Choose Practice offline to start beside the punching bag on the Rooftop Arena. Try a punch, then a kick, then Overtime. Press **Z** for half speed to see the windup, the contact frame and the worker scrambling to catch his glasses.

## Repository layout

| Area | Contents |
| --- | --- |
| [frontend](frontend/README.md) | Browser game, shared combat simulation, sprite assets and offline baker |
| [server](server/README.md) | Rust room transport, Node service, referee and operator commands |
| [program](program/README.md) | Solana escrow program and shared JavaScript client |

Run npm and Cargo commands from the repository root. The root owns the dependency locks, [integration tests](tests/), [environment template](.env.example), [concept art and roadmap](concept/Clock-Out-Plan-Art/Plan.md) and build outputs.

## Run locally

Install dependencies with `npm ci` and launch with `npm run dev`. Open the URL printed by Vite in a desktop browser with WebGL 2. The root URL opens the wallet lobby. Use `/?practice` for the original game. Development and production both use the live 3D characters by default. No wallet or server is required for practice. Use `npm run dev:sprites` for sprite playback. The default build needs no baked sprites.

## Clock Out 1v1

See [deployment.md](deployment.md) for the manual Render Docker, Cloudflare Pages and Solana Devnet setup, including the referee secret file and proxy settings.

The [duel specification](concept/Clock-Out-1v1.md) covers a devnet-only test. The repository includes no public deployment, test mint address or signing keys. Without configuration, the lobby shows deployment status on Connect Wallet. Practice remains available. See the [progress record](RIG_CHECKPOINT.md) for checks still pending.

### Browser-free local checks

Use Node 24, npm, Rust with Cargo, and Solana's `cargo-build-sbf` (tested with 4.4.0 and platform tools v1.57). Run one command at a time after `npm ci`. These commands need no wallet, running game, devnet deployment or sprite bake.

```sh
npm run test:escrow
npm run test:duel
npm run test:transport
cargo check --locked -j 1 --workspace
npm run build
git diff --check
```

* Escrow builds the Anchor program for SBF v0 with fresh in-memory test identities in `target/local-test`. LiteSVM executes initialization, classic SPL transfers and ordered reports. Tests simulate the delegation boundary and exercise lost confirmation, restart and refunds with no gameplay account. Never deploy the test binary.
* Duel uses the actual Rapier game with the lightweight gameplay profiles, signed challenges, single-use tickets and a temporary SQLite database. Transport uses temporary loopback sockets, a self-signed in-memory QUIC identity and Rust clients. It requires permission to bind TCP and UDP.
* `npm run test:unit`, `test:physics`, `test:motion` and `test:sprites` still cover local play. Keep browser runs separate and user-invoked.

### Separate devnet setup

Only perform these steps for a separately authorized devnet deployment. Keep the game on the fixed [Solana devnet](https://solana.com/docs/references/clusters) and US MagicBlock devnet endpoint. There is no network selector. All keys must be dedicated test keys outside the checkout and any served directory. Do not use a personal wallet or real assets. No command funds keys automatically.

1. Copy `.env.example` to ignored `.env`. Use dedicated Solana CLI test keypairs for the program, admin, mint, referee, two rehearsal players and optional recovery payer. Set `VITE_CLOCK_PROGRAM`, `VITE_CLOCK_MINT` and `CLOCK_ADMIN` to their public addresses. Use absolute key file paths in the corresponding server-only fields. Never put secrets in VITE variables. Use the CLI's `solana-keygen pubkey /absolute/path` to read each public key. Supply free devnet SOL to the deployment admin, referee, players and any recovery payer for network fees and rent. Keep the program key outside the repo as well.
2. In a trusted shell, load your own settings and build a separate binary with the exact deployment identities. The default compile-time placeholder has no configured operator.

```sh
set -a
. ./.env
set +a
export CLOCK_PROGRAM_ID="$VITE_CLOCK_PROGRAM"
cargo build-sbf --manifest-path program/clock-out/Cargo.toml --arch v3 -j 1
```

3. The deployment operator separately deploys `target/deploy/clock_out.so` to devnet under that exact program address. Do not use Cargo's auto-generated keypair. Confirm the executable and the selected MagicBlock validator are accessible. Then `npm run clock -- initialize` creates the dedicated classic SPL mint and immutable config atomically. The mint has zero decimals and no freeze authority. The referee mints free test tokens. The clients check devnet genesis, the configured program, config PDA, rules version, token program and mint. The server checks its signer. See the [MagicBlock example](https://github.com/magicblock-labs/magicblock-examples/blob/788f335995f744d69cb31c773ce261b9649957a4/counter/anchor/programs/public-counter/src/lib.rs) and [checked transfers](https://solana.com/docs/tokens/basics/transfer-tokens).
4. With the service stopped, rehearse each case separately. Each run uses two disposable players, mints a fresh 100 CLOCK allocation to each, locks exactly 10 apiece and reports public references. The timeout rehearsal deliberately waits the full base deadline without using the ER. A failed run can leave a pending match. Check its address before starting another run.

```sh
npm run clock -- rehearse win
npm run clock -- rehearse draw
npm run clock -- rehearse forfeit
npm run clock -- rehearse timeout
```

### Run after configuration

Start `npm run room` from the project root. In a second terminal run `npm run dev -- --port 5173 --strictPort` and visit `http://localhost:5173`. Use two distinct browser profiles with injected Solana wallets supporting connect, signMessage and signTransaction. Set wallets to devnet. For [Render hosting](deployment.md#6-deploy-the-room-on-render), set `CLOCK_RENDER_PROXY=1` on Render and `VITE_CLOCK_FORCE_WS=1` when building the frontend.

For direct hosting use HTTPS on the game site, that exact origin without a trailing slash for CLOCK_ORIGIN, an HTTPS room origin in VITE_CLOCK_SERVER, CLOCK_BIND on port 443, and a valid certificate chain and private key via CLOCK_CERT and CLOCK_TLS_KEY. Rebuild the client when changing public settings. Expose TCP and UDP 443 at the room host. [WebTransport](https://developer.mozilla.org/en-US/docs/Web/API/WebTransport) carries inputs and snapshots in datagrams and control messages in a reliable stream. WSS is the fallback. Plain WS is restricted to loopback development. Test both paths manually on the actual host, including UDP blocked.

The Tokio service owns HTTP, WS and QUIC. A child Node process runs the shared JS simulation and chain worker over private pipes. Start one service per deployment with persistent `.clock/` storage. SQLite retains watched matches, ordered ER submissions, signatures and faucet limits. A restart resumes reconciliation. An unrecoverable active fight is voided. The base timeout remains available independently.

**Player path** · Connect and sign a short-lived origin-bound challenge. Claim 100 free CLOCK once per wallet per hour. Lock 10 and share the invite. The host can cancel until another wallet joins. The join window is 120 seconds. Both players press Ready after the game loads. Use WASD or arrows, Shift, Space to jump, Tab to squat, J/K for punches, L for the CEO's uppercut, C to grab or throw, Q to smash. The Developer and CEO start on the terrace and can walk into the office. First to three KOs or the lead at 90 seconds wins. A tie gets 20 seconds of sudden death. The winner receives 20 CLOCK gross, +10 net. The loser nets −10. Platform fee is zero. A rematch requires new approvals.

**Trust and deadlines** · The referee controls simulation ticks, hits and disconnect reports. It can misreport them or withhold the result. The program enforces sequencing, recipient, amount and deadline. A gameplay disconnect after kickoff gets 15 seconds to reconnect, then a sole missing player forfeits. Both absent or ambiguous failure means void or timeout. A wallet disconnect alone does not report a forfeit. The worker submits ordered scores to the ER. Only the Duel PDA is delegated. Escrow and vault remain on base. A terminal ER result is provisional until committed, undelegated and resolved on base. After 10 minutes from funding, any unresolved pot is refundable even after a provisional win. Draws and voids return 10 per funded seat. Network fees and rent are separate. No redemption, real prizes or cash-out. This trusted demo is unsuitable for real-value wagers.

**Independent recovery** · Reopen the invite or select history. The client reads the finalized escrow and checks the program instruction and inner checked token transfer for each displayed receipt. Use the settle or refund buttons if the worker is unavailable. An expired funded match needs a transition and one refund per seat. Any payer can also run the following without Rust or an ER connection. Set the public program and mint in `.env` plus CLOCK_PAYER_KEY for recovery. Replace MATCH with the full escrow PDA. Recovery before open expiry by the host cancels that open match. After funding it can resolve a returned result or unlock an expired match. The verify command is read-only.

```sh
npm run clock -- verify MATCH
npm run clock -- recover MATCH
npm run clock -- verify MATCH
```

### Submission checks

The [Blitz form](https://build.magicblock.app/?stage=blitz) and [organizer listing](https://luma.com/9psgd8hp) identify the Play the Market event. Check the live eligibility wording and deadline before submission. The planned evidence is the integration itself, including both deposits, live ER updates, returned match account and finalized payout, plus a separate refund. Include the wallet, playable site, accessible repository and pitch/demo. Review creativity, implementation depth and use of Solana. Availability of the form and eligibility remain unconfirmed.

## Play

Movement starts in a quick, low fighting shuffle with both fists up. Hold Shift to sprint. A swing traces the attacking limb in ink. Only confirmed contact adds the fan of brush strokes and small gold flash. Knockdowns use the same authored pedal, hang, splat, bounce and spring back to guard in both builds. Existing sprite libraries need updated walk variants, ragdoll and recovery frames. Hit effects are drawn at runtime.


Click the fighter portrait beside Rooftop Arena or press **backtick** to open the Clock Out roster. Use the arrow keys and Enter or click any portrait. Esc closes the roster without changing fighters. **[** and **]** cycle through the lineup during training. Changing fighters starts a fresh round. R returns both fighters to the roof and restores all breakable items.

| Employees | Management |
| --- | --- |
| Software Developer (default) | Engineering Manager |
| Unpaid Intern | HR Manager |
| Graphic Designer | CEO |
| Accountant | Operations Manager |
| Sales Executive | Finance Director |
| Customer Support | Project Manager |

Each fighter has a distinct guard and outfit. All twelve share the training controls below. Scored matches use three individual attacks per fighter.

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move through the roof and office in eight directions |
| C | Grab the nearest loose item or throw the one in hand |
| Q | Smash a nearby or held item |
| Enter | Toggle a second player on this keyboard |
| Shift | Hold while moving to run |
| Space | Jump once from the ground, or skip the match intro |
| Tab | Hold to squat in place and duck high hits. Release to stand |
| J / K | Straight punch / high kick |
| J J / K K | Follow with a left hook / spinning heel kick |
| T | Open the move list and click a technique to perform it |
| 1 / 2 / 3 | Jab / body cross / uppercut |
| 4 / 5 / 6 / 7 | Front push / side kick / back kick / low sweep |
| 8 / 9 / 0 / Y | Low kick / crescent / roundhouse / wheel kick |
| I / O / P | Flying side kick / drop kick / axe kick |
| H / N | Arena debug overlay / split kick. Select Butterfly kick from T |
| G | Trip, slip, fall and recover |
| L | Overtime, a palm blast with a flurry of paperwork |
| U | Reject, a giant rubber stamp slam |
| X | Toggle the close-up camera |
| Z / M | Toggle half speed / sound |
| V / B | Toggle rig overlay / test cartoon fall |
| R / F | Reset training / toggle fullscreen |
| Esc | Pause, review controls and artwork, or resume |

### Office and local play

Walk through either open glass doorway. Fighters can enter the office, meeting room or restroom independently. The roof reveals rooms occupied by human players. The CEO is the default training opponent. Choosing the CEO puts the Software Developer on the other side.

In scored play use J, K and L for the selected kit, E for gear and U for the character special. P2 uses End to jump, Delete to squat, comma, period and P for attacks, apostrophe for gear and O for the character special. Space skips the intro. The lineup offers incident and team settings.

### Local scored specials

Each fighter has one special with a 0.65-second warning and 12-second cooldown. A short team-colored callout names the caster and move. Specials work with incidents disabled. The online duel retains its separate input set.

| Employee | Special | Management | Special |
|---|---|---|---|
| Software Developer | Rage Quit pushes everyone in range on the opposing team | CEO | Mandatory Meeting pulls enemies to the cast point for 1.35 seconds |
| Unpaid Intern | Notice Period prevents stagger for 4 seconds while damage still applies | HR Manager | Performance Review lowers nearby opponents’ damage by 40% for 5 seconds |
| Sales Executive | Production Crash slams grounded targets for 28 damage | Project Manager | Deadline Extension adds 3 seconds to an active buff on the nearest eligible ally |
| Accountant | Coffee Overdose boosts movement and attack speed by 35% for 5 seconds | Engineering Manager | Micromanagement sends two miniature managers after opponents |
| Customer Support | Reply All hits each nearby enemy for 14 | Finance Director | Cost Cutting launches giant scissors for 23 damage |
| Graphic Designer | Work From Home leaves a cardboard decoy and hides the fighter for 2 seconds | Operations Manager | We're a Family splits incoming damage across vulnerable linked teammates for 5 seconds |

Deadline Extension and We're a Family require teammates. An unavailable cast costs no cooldown.


Try **C** by a mug, laptop or potted plant. After the pickup, press **C** again to throw or **Q** to slam it down. Throws aim at release, so a moving target can dodge. You can bring a held item through the door. Broken items stay broken until reset.

Press **Enter** for local play. P1 uses **WASD** and left Shift. P2 uses **arrows** and right Shift, **End** to jump, **Delete** to squat, **comma** to punch, **period** to kick, **slash** to grab or throw and **semicolon** to smash. Press **Enter** again to return to solo play.

Click any move on the bottom bar to try it. The Kick button also accepts a second press from the impact frame through recovery. The two specials share a 2.8 second recharge indicated by the five bars above the fighter. Stand beside the bag on the same row of tiles for a hit.

Scored fighters have 100 HP. A Developer straight deals 18, a CEO jab 14 and an uppercut 25. Throws deal 26, rolling chairs 31 and Rage Quit and Mandatory Meeting each deal 8. Duck high strikes and jump over sweeps. Body blows and rising uppercuts can still catch a squat. A jump lasts about 0.6 seconds with a short landing recovery. It does not grant invulnerability.

Start aerial kicks from the ground. Each shortcut includes the launch, strike and landing. Press X and Z to inspect a move in close-up at half speed. For the sprint mishap, run with Shift and press G. Normal running never triggers the fall automatically.

## Character production

[Plan.md](concept/Clock-Out-Plan-Art/Plan.md) is the authoritative roadmap and art index. See [RIG_CHECKPOINT.md](RIG_CHECKPOINT.md) for measurements and outstanding manual checks. All twelve fighters have source profiles and gameplay contact data. Run `npm run bake -- --all --plan` to check which clips are cached locally without opening a browser. Until a clip is available the sprite build draws a simple figure from its collision anchors. That figure does not represent the final art or animation.

| Command | Character path |
|---|---|
| `npm run dev` | Live authoring reference with the painted models, 29 bones, 25 pivots, IK, weighted skin, ink and authored falls. |
| `npm run dev:sprites` | Sprite gameplay with the same world and controls. Reload after publishing a clip. V in training marks sockets. |
| `npm run build` | Default production build with live 3D fighters. Excludes generated sprite atlases and the baker. |
| `npm run build:live` | Explicit live 3D build for compatibility. |
| `npm run build:sprites` | Optional sprite build. Includes published atlases and excludes live character modules. Both modes replace `dist/`, so run `npm run build` again to restore the default output. |

### Source and timing

Keep the [finalized illustrations](concept/Clock-Out-Plan-Art/art/) unchanged. The registered [worker paint](concept/demo/CharacterArt.png) and four staff sheets in `concept/demo/` supply the original texture samples and portraits. Add an ID, proportions, guard and wardrobe in [roster.js](frontend/src/characters/roster.js), paint registrations in [staff-paint.js](frontend/src/characters/staff-paint.js) and personal skills in [rules.js](frontend/src/rules.js). The [authoring modules](frontend/src/character/) handle guard substitution, animation interpolation, hand and foot IK, clothing and cel lighting. Keep the striker, follow-up, duration, flight, contact, stop and interaction times in [worker/profile.js](frontend/src/characters/worker/profile.js). Match the poses in [clips.js](frontend/src/characters/worker/clips.js) and [techniques.js](frontend/src/characters/worker/techniques.js). Verify reach, guard, wrist and knee seams. New roster members use the same renderer.

Run `npm run contacts` after editing gameplay anchors. This Node-only command samples guard points, strikes and item events into `frontend/src/sprites/contacts.json` without drawing frames. Commit that data with the source changes. The bake command also refreshes the selected character. Check for stale contacts with `npm run test:sprites`.

### User-invoked offline baking

Use a current Node 22.13+ or 24 installation and the existing Playwright development dependency. Set `CHROMIUM_PATH` to an installed Chromium executable if needed. **Only the user runs these commands.** Each may launch Chromium on a cache miss. Stop browser tests or profiling first. Start with one clip after reviewing the source model.

```sh
npm run bake -- --character worker --animation idle
npm run bake -- --character worker --animation punch --resolution 192 --fps 12
```

Compare the same single clip at 192 and 256 pixels with 12, 18 and 24 fps. Defaults are 192 and 12. Resolution measures a nominal 1.5 m guard. The camera has overscan for reaching limbs. Review in the game at normal scale and with X and Z. Check eight headings, contact, release and recovery. Measure page residency and quality before requesting broader production. Choose the smallest job that covers your game mode. Add `--plan` to any command to count missing and cached clips without writing files or starting Chromium.

| Command | Coverage |
|---|---|
| `npm run bake -- --pair` | Developer and CEO for the default scored Practice matchup and online duel |
| `npm run bake -- --matches` | All twelve fighters in scored games, including incidents and gear |
| `npm run bake -- --character worker` | One fighter including training |
| `npm run bake -- --all` | Full roster including training |

The scored options skip training-only attacks. Unpublished actions still show the fallback in training. The baker keeps eight directions, skips unreachable wardrobe combinations and uses grab and toss for projectile skills. Choosing a smaller job leaves existing published clips in place. Run `npm run build:sprites` after baking to include the new files in `dist/`.

The [baker](frontend/tools/sprite-baker/) uses a local Vite module server and one headless Chromium WebGL context independent of the game. It loads one model and one animation at a time. It renders transparent pixels to a target at 23° elevation, trims each frame and writes the tile and sockets incrementally to `.sprite-cache/`. It deduplicates identical crops and packs edge-padded PNG pages up to 1024². The log shows direction progress, PNG and decoded sizes, peak Node RSS and sampled process-tree RSS on Linux. Shared memory can be counted twice and GPU memory is excluded. Targets, models, textures and materials are released on changes and shutdown.

Use Ctrl+C and repeat the same command to resume. Cache keys cover the selected animation, profile, paint source, shared renderer, tool code, dependency lock and settings. After publishing each clip, the baker removes its temporary frame files. It reuses the finished metadata and PNG pages on subsequent runs. Shared changes can invalidate multiple clips. The last complete manifest stays available while a replacement is generated. Keep `frontend/public/sprites/characters/<id>/index.json` with the listed version directories, each containing `clip.json` and its numbered pages. Older versions can coexist locally. Publish the active versions together. Keep the intermediate cache out of source control.

### Playback and resources

In [frontend/src/sprites/](frontend/src/sprites/) the camera-relative facing index starts downstage at zero and advances in 45° steps toward screen right. Each direction has normalized sample times, durations in seconds, page rectangles and crop offsets. The pivot, left and right wrists, ankles and equipment anchors are top-left pixels in the original frame. Subtract the pivot and scale by world pixels per metre divided by the bake density. The current crop supplies the visible fighter, shadow, reflection and held-item placement. Alternate wardrobe clips cover tie, backpack and shoe changes. The animator selects gait by distance and attacks by simulation phase. The gameplay clock owns damage, event timing, flight and recovery even when a page is unavailable.

[Game](frontend/src/game.js) and [controller](frontend/src/character/controller.js) keep 60 Hz Rapier movement in the 3D environment. One collision capsule follows a timed knockback curve during each fall. Both builds use the existing ragdoll and recovering clip identifiers. The shared scene retains the [rooftop](frontend/src/rooftop.js), floor patch, weather, paper, lighting, camera, local split view, office props and human-driven roof reveals. The [building exterior](frontend/src/exterior.js) extends the painted terrace into connected windowed facades against a single seeded skyline. Both builds use the same world coordinates for the glass rail, slab edges and lower floors.

Start with a 96 MiB character page budget across six fighters. Reserve decoded RGBA bytes for in-flight pages, share textures, load current and imminent pages on demand and evict inactive pages. PNG reduces file size. One full 1024² page still costs 4 MiB decoded without mipmaps. Keep mirroring off for asymmetric outfits and attacks. Evaluate GPU compression against ink, transparent edges and socket accuracy before adoption.

## WSL-safe validation

Inspect scripts and imports before running checks. `npm test` runs the four lightweight Node groups sequentially. These checks and `npm run build` do not start a browser.

| Command | Coverage |
|---|---|
| `npm run test:unit` | Roster, guards and profile data |
| `npm run test:physics` | Rapier, doors, item contacts, collisions and room reveals |
| `npm run test:motion` | Motion, gait and technique sampling |
| `npm run test:sprites` | Metadata, anchors, crop and atlas math, page budget, sprite-mode arena, combat and recovery |
| `npm run profile:cpu` | Node-only six-fighter comparison with scripted movement and a seeded bot run |

Direct checks include `node tests/motion.mjs`, `node tests/gait.mjs` and `git diff --check`.

**Manual browser checks remain pending.** Only the user invokes `npm run test:browser` for Playwright, including the canvas skinning and WebGL rooftop checks, or `npm run test:full` for Node groups followed by the browser suite. Captures are disabled. Never overlap these commands, browser profiling or baking. They share a process lock. Agents must not launch Playwright or Chromium, run browser benchmarks or bulk bakes, generate screenshots, previews or recordings, or change Windows or WSL configuration. Review visuals directly in the running game.

For manual profiling run `npm run build` followed by `npm run profile:browser`. Repeat with `npm run build:sprites` and the same settings after publishing the relevant assets. Use `TEAM_SIZE=1` for duels and `TEAM_SIZE=3` for six fighters. Use the same browser, 1440 × 900 viewport, seed 1, warmup, inputs and 60 seconds. Record FPS, median and p95, calls, bodies, estimated textures, peak atlas usage and ten restarts. Flag fallback frames and early match endings before drawing conclusions. The profiler opens Chromium explicitly. It saves no captures.

The browser tests retain the frame-stepping pattern from the [archived Develop Web Game skill](https://github.com/openai/skills/blob/0ed635aad23fb73b98f75e0f99f407ffcaeba4ea/skills/.curated/develop-web-game/SKILL.md). In a user-opened `/?manual` session, `window.advanceTime(100)` advances 100 ms. `window.render_game_to_text()` and `window.__versus.stats()` expose state and resource counters.
