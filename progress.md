Original prompt: Okay now get this closer to the specified background and character_artstyle. Use internet to get Skills.md and references whatever you need and get me the prototype as specified.

Desktop focus requested. Using the archived OpenAI develop-web-game SKILL.md as a testing reference. Local Playwright is already installed. The cleaned street plate in src/alley.png was derived from background.png. Original images stay available for comparison. Worker and props use articulated inked drawings, with the camera and Rapier colliders aligned to the new plate.

The full-screen desktop build now has a moving rain and reflection layer, an articulated worker, a reactive punching bag, two climbing routes, and eight action buttons. Overtime sends papers flying and Reject flattens the bag with a rubber stamp. The arrow and WASD controls use the current camera projection.

Reviewed the game skill's screenshots and state dumps for jumping, punching and Reject. Fixed the initial camera argument, constrained the wet pavement shader around dry objects, corrected point-blank attack spacing and kept resize and painting in one frame. The browser suite exercises normal playback plus deterministic frame steps and catches a cleared buffer after resizing. Both desktop sizes and the production build pass. Local captures and the silent WebM gameplay sample are in test-results/.

The prototype uses an illustrated street with a fixed viewing angle. Upper building levels remain scenery. Mobile play is outside this pass.
