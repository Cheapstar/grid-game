# Changelog

Notable project updates are recorded here.

## 2026-12-21

- Expanded roof access to the terrace edges. Added the Corner Office and a shared camera that lowers and follows both fighters inside.
- Added local two-player sparring and a CPU opponent that retaliates in the office. Both fighters can carry, throw and smash mugs, laptops and potted plants. Throws can miss or cause a ragdoll knockdown.
- Added pickup, overhand throw and overhead smash clips, wrist contact, debris, impact sounds and walk footfalls. Added tests for weight transfer and opposite arm swing across the roster.

- Removed the Parkour controls, standalone jump, vault, drop, slide and all three crates. The rooftop is open for movement and combat around the punching bag. Aerial attacks retain their takeoff and landing.
- Moved free training to Rooftop Arena. The camera and collision boundaries follow the terrace.
- Added skyline parallax, drifting papers, swaying trees, distant aircraft and traffic, office light changes, lightning and delayed thunder. Reduced motion keeps the environment still.

- Added the 11 remaining Clock Out fighters to free training. Software Developer stays the default.
- Added a two-row roster with portraits from the four design sheets. Click the portrait or press backtick to choose a fighter. The bracket keys cycle through the lineup.
- Added individual guard poses, body proportions, hairstyles, faces, outfits and accessories. Sleeve and trouser folds use paint from the sheets.
- Added checks for guard recovery, paint coordinates, outfit skinning, roster controls and target contact across the lineup.

## 2026-12-19

- Added a T move list with 16 attacks and a player-triggered trip and slip
  sequence from the five worker pose sheets. The original J and K combos
  remain available.
- Updated sprint compression, knee drive, flight and arm swing. Revised
  punch follow-through and high-kick recovery.
- Added continuous interpolation through passing poses, hand support for
  inverted moves, gravity-driven aerial strikes and tests for landing,
  contact, joint continuity and controls.
- Reduced the worker's world scale from 1.24 to 0.84, keeping the wider
  camera framing. Foot placement and melee reach use the updated scale.
  Resized the P1 label, shadows, splashes and special-move effect origins.
- Added a guard-height regression check in alley coordinates, alongside
  the desktop framing checks.
- Flattened the lighting over painted areas, narrowed the rim highlights
  and varied the outline weight. Added texture filtering for small details
  at the new camera distance.
- Widened the worker's guard and reshaped the sleeves, shirt, collar, tie,
  trousers and shoes. Adjusted the head position and wrist angles.
- Mapped brushwork from [CharacterArt.png](concept/CharacterArt.png) onto
  the 3D clothing, forearms, shoes and hair. The original surface materials
  cover the reverse view.
- Added a cast shadow that follows the pose. The cyan floor ring now
  appears with the V rig inspector.
- Corrected knee volume and added regression checks for the guard's
  proportions, paint coverage and texture alignment across the knees.

## 2026-12-18

- Replaced the worker’s rigid body-part renderer with a 29-bone Three.js
  skeleton. Shirt, neck, sleeves, arms and trousers now deform with the
  same weights for paint and ink. Hands and props follow named sockets.
- Updated the rig inspector to show the deformation pivots and added checks
  for the hierarchy, wrist alignment, skin weights and knee seams.

- Matched the worker more closely to [CharacterArt.png](concept/CharacterArt.png)
  with a two-fist resting silhouette, swept hair, sculpted hands, painted
  fabric and leather, and cool and warm edge lighting.
- Reframed the desktop camera for a guard about one quarter of the screen
  height. Retained the existing collision scale and strike reach.

- Expanded the worker's illustrated anime-style 3D character presentation with
  cel-shaded lighting, inked silhouettes, cloth detail, and expressive facial
  poses, while retaining full 3D turning and movement.
- Added authored punch, hook-punch, high-kick, and turning hook-kick timelines,
  plus planted-foot walk/run cycles guided by the concept sketches.
- Improved pose interpolation and strike contact tracking, and added focused
  gait, joint-continuity, hit-timing, and browser behavior checks.
- Added `Agents.md` as a contributor reference for the rig, animation workflow,
  and validation commands.
