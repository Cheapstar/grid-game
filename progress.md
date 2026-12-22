# Clock Out 1v1 · 22 December 2026

Local implementation and browser-free validation are recorded in the [checkpoint](RIG_CHECKPOINT.md). The compiled escrow, simulation, outbox restart, loopback WebSocket and WebTransport checks passed. The [runbook](README.md#clock-out-1v1) includes separate devnet and recovery scripts. Deployment is deferred at the user's request. No live receipt or browser acceptance is claimed.

# Historical prototype notes

See [Plan.md](concept/Clock-Out-Plan-Art/Plan.md) for the current roadmap and [RIG_CHECKPOINT.md](RIG_CHECKPOINT.md) for migration progress. Earlier browser and capture practices below are retired. Follow the WSL constraints in [Agents.md](Agents.md).

Original prompt: Okay now get this closer to the specified background and character_artstyle. Use internet to get Skills.md and references whatever you need and get me the prototype as specified.

Desktop focus requested. Using the archived OpenAI develop-web-game SKILL.md as a testing reference. Local Playwright is already installed. The cleaned street plate in frontend/src/alley.png was derived from background.png. Original images stay available for comparison. Worker and props use articulated inked drawings, with the camera and Rapier colliders aligned to the new plate.

The full-screen desktop build now has a moving rain and reflection layer, an articulated worker, a reactive punching bag, two climbing routes, and eight action buttons. Overtime sends papers flying and Reject flattens the bag with a rubber stamp. The arrow and WASD controls use the current camera projection.

Reviewed the game skill's screenshots and state dumps for jumping, punching and Reject. Fixed the initial camera argument, constrained the wet pavement shader around dry objects, corrected point-blank attack spacing and kept resize and painting in one frame. The browser suite exercises normal playback plus deterministic frame steps and catches a cleared buffer after resizing. Both desktop sizes and the production build pass. Local captures and the silent WebM gameplay sample are in test-results/.

The prototype uses an illustrated street with a fixed viewing angle. Upper building levels remain scenery. Mobile play is outside this pass.
