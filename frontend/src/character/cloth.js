import * as THREE from 'three';

// Patterns wrap the lofts from the back seam at 0/100 through the front at 50.
// Heights run top to hem. The left trouser leg mirrors the right leg's pattern.
export function paintedTexture(part, palette, pattern) {
  const pants = part === 'thigh' || part === 'shin';
  const base = { forearm: palette.skin, shoe: palette.shoe }[part]
    ?? (pants ? palette.pants : palette.shirt);
  const shade = pants ? palette.pantsShadow : palette.shirtShadow;
  const deep = pants ? palette.pantsDeep : palette.shirtDeep;
  const glint = pants ? '#b58b70' : '#ffe0ad';
  const ink = palette.ink;

  const paper = document.createElement('canvas');
  paper.width = part === 'shirt' ? 1024 : 512;
  paper.height = 512;
  const c = paper.getContext('2d');
  c.scale(paper.width / 100, paper.height / 100);
  c.fillStyle = base;
  c.fillRect(0, 0, 100, 100);
  function paint(color, path, opacity = 1) {
    c.globalAlpha = opacity;
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }

  // Split the brush into a loaded core and irregular bristles. Use a local
  // seed so rebuilding the material always produces exactly the same strokes.
  let seed = 4703;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function brush(color, opacity, x, y, tx, ty, width) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(ty - y, tx - x));
    const length = Math.hypot(tx - x, ty - y);
    c.fillStyle = color;
    c.globalAlpha = opacity * 0.75;
    c.beginPath();
    c.moveTo(0, -width * 0.35);
    c.lineTo(length * 0.3, -width * 0.46);
    c.lineTo(length, 0);
    c.lineTo(length * 0.16, width * 0.4);
    c.fill();
    for (let i = 0; i < 32; i++) {
      const v = random() - 0.5;
      c.globalAlpha = opacity * (0.25 + 0.6 * random());
      const start = length * (random() * 0.46 - 0.13);
      const extent = length * (0.5 + random() * 0.6 - Math.abs(v));
      c.fillRect(start, v * width, extent - start, 0.08 + random() * 0.21);
      c.fillRect(extent + random(), v * width, 0.34 + random() * 0.6, 0.24);
    }
    c.restore();
  }

  // Short dry pen marks at the ends of hard creases.
  function hatch(x, y, dx, dy, count) {
    c.save();
    c.fillStyle = ink;
    c.translate(x, y);
    for (let i = 0; i < count; i++) {
      const f = 0.25 + 0.65 * Math.sin(Math.PI * i / count) + 0.2 * random();
      c.globalAlpha = 0.22 + 0.33 * random();
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(dx * f, dy * f);
      c.lineTo(0.17 + random() * 0.23, random() * 0.5);
      c.fill();
      c.translate(part === 'shirt' ? 0.44 : 0.8, random() * 0.7 - 0.58);
    }
    c.restore();
  }

  if (part === 'forearm') {
    // Taper two washes over the pronator and the long ridge of the ulna.
    const low = palette.skinShadow;
    paint(low, 'M0 0H100V17L86 12 80 34 72 19 64 45 61 22 47 15 25 53 28 36 9 31 0 66Z', .73);
    paint(palette.skinDeep, 'M21 11L46 9 21 26 31 15ZM79 10L92 8 82 27ZM8 33L18 43 13 68Z', .48);
    paint(low, 'M0 28L15 39 22 55 46 88 21 70 0 91ZM45 100L47 83 31 50 50 67 48 53 66 29 63 58 81 86 66 79 67 100Z', .72);
    paint(palette.skinDeep, 'M0 49L20 72 11 67 0 83ZM58 88L54 64 69 83Z', .43);
    paint('#ffddac', 'M31 22L45 19 37 29 42 28 29 42 35 30ZM78 39L87 33 83 59Z', .75);
    brush('#ffcc97', .85, 26, 57, 39, 40, 3.2);
    brush('#a94631', .62, 21, 58, 31, 75, 5.5);
    brush('#ffe6b9', .70, 79, 27, 84, 75, 3);
    brush('#a3412f', .55, 78, 70, 66, 60, 5);
    hatch(13, 34, 2.5, 2, 5);
    hatch(66, 53, 2, 3.4, 3);
  } else if (part === 'shoe') {
    // The shoe loft runs heel to toe. Its top crosses the UV seam.
    for (let side = 0; side < 2; side++) {
      c.save();
      if (side) { c.translate(100, 0); c.scale(-1, 1); }
      paint(ink,'M0 29Q19 27 27 13L20 30 30 41 19 55 20 38 8 44 0 38Z',.94);
      paint(ink,'M0 64Q18 59 32 58L30 56Q10 58 0 63ZM7 96L16 66 21 81 30 74 28 100H0Z',.78);
      paint('#cc9170','M0 13L5 14 17 29 4 23 7 20 0 18Z',.70);
      paint('#f6c18c','M2 15L7 16 9 20 6 19ZM11 25L16 27 17 29Z',.89);
      brush('#ae8267',.8,18,18,24,38,4);
      brush('#e0ab7a',.78,11,52,22,57,2.4);
      brush('#735748',.95,24,65,29,85,3.5);
      c.restore();
    }
  } else if (part === 'shirt') {
    // Broken shoulder highlights stay readable from the reverse angles.
    paint(shade, 'M0 20L12 38 5 30 10 53 0 39Z M100 12L88 39 96 31 92 47 100 37Z', .65);
    brush(glint, .82, 1, 16, 12, 32, 3.6);
    brush(glint, .78, 99, 9, 90, 29, 3.1);
    // A taut yoke and an open pleat on the back.
    paint(shade, 'M0 1H23L16 9 20 19 6 15 10 28 4 22 5 54 0 41ZM100 1H78L83 14 96 18 93 40 98 33 100 41Z');
    paint(deep, 'M0 17L4 21 5 46 2 39ZM100 17L96 21 94 43 97 37Z', 0.75);
    paint(ink, 'M0 16L21 13 16 14 0 16.8ZM100 16L82 14 100 16.8ZM2 19L3 33 2.9 29Z');
    brush(glint, 0.46, 5, 18, 13, 46, 3);
    brush(shade, 0.5, 94, 47, 82, 66, 4);
    brush(glint, 0.34, 99, 52, 88, 75, 7);

    // Shoulder seams, underarm compression and shadows under the collar.
    paint(shade, 'M18 6L27 2 38 9 35 20 31 16 36 46 43 51 36 50 31 66 16 56 23 43Z');
    paint(deep, 'M21 23L32 41 30 31 38 56 32 51 29 61 26 50 18 58 24 42Z', 0.85);
    paint(shade, 'M80 2L65 9 68 24 64 41 60 53 67 46 63 66 78 57 74 47 83 34Z');
    paint(deep, 'M69 25L65 51 71 44 74 54 81 32 73 41Z');
    paint(ink, 'M29 8Q34 20 34 32Q34 18 29 6ZM70 8Q65 14 66 29Q67 15 70 7ZM30 32L33 48 31 45Z');
    paint(deep, 'M36 5L63 6 56 27 54 22 51 35 46 20 43 27Z');
    paint(ink, 'M43 4L56 5 50 26 47 17Z');
    brush(glint, 0.58, 36, 13, 39, 34, 2.1);
    brush(glint, 0.42, 60, 14, 64, 27, 4.2);
    brush(shade, 0.72, 39, 19, 41, 45, 1.7);
    hatch(28, 40, 1.6, -6, 8);
    hatch(71, 44, -1.4, -5, 7);

    // An asymmetric pull toward the belt, with a hard shadow under each ridge.
    paint(shade, 'M0 86V74L19 63 6 65 20 53 34 60 45 48 38 67 50 56 32 80 44 77 41 89Z');
    paint(deep, 'M11 75L25 67 21 63 31 67 35 64 29 73 27 70ZM27 82L45 64 36 77Z');
    paint(ink, 'M18 70L25 66 22 64 27 67ZM32 79L44 66 36 76Z');
    paint(shade, 'M100 86V74L78 59 91 64 75 48 68 66 56 75 63 74 55 82Z');
    paint(deep, 'M100 81L87 77 70 67 72 72 64 79 78 75Z');
    paint(ink, 'M64 80L72 72 70 76ZM85 65L74 56 80 60Z');
    paint(deep, 'M0 86L26 79 37 83 60 78 76 84 100 86V100H0Z');
    brush(glint, 0.6, 32, 81, 43, 71, 2.6);
    brush(glint, 0.7, 70, 59, 54, 71, 2.2);
    brush(shade, 0.45, 44, 42, 38, 59, 3);
    brush(ink, 0.52, 44, 79, 51, 72, 2.5);
    hatch(35, 77, 2, -8, 11);
    hatch(52, 80, 1.8, -5, 7);

    // The pocket itself is a raised panel. Its lower edge casts this shadow.
    paint(shade, 'M54 35L61 37 61 49 58 55 54 51Z');
    paint(deep, 'M54 49L58 51 61 46 61 49 58 53Z');
    paint(ink, 'M51.4 13L51.6 50 51 69 52 75 51.3 84 51.5 75 50.6 69Z');
    for (const y of [32, 48, 64, 79]) {
      c.beginPath();
      c.ellipse(50.3, y, 0.64, 1.28, 0, 0, 2 * Math.PI);
      c.fillStyle = deep;
      c.fill();
      c.fillStyle = glint;
      c.fillRect(50, y - 0.8, 0.45, 0.5);
    }
  } else if (part === 'sleeve') {
    // The shoulder catches the light. Paint the deepest folds just above
    // the rolled cuff, with a few short brush marks along the top edges.
    paint(shade, 'M0 2L15 14 23 41 15 36 19 50 31 65 0 59ZM100 2L71 19 77 31 63 55 72 56 91 34 100 38Z');
    paint(deep, 'M0 28L20 50 7 46 17 59 0 56ZM100 28L92 47 79 56 100 54Z', 0.9);
    paint(shade, 'M26 18L38 36 39 49 32 39 33 58ZM42 21L49 50 53 39 50 58 44 48Z');
    paint(ink, 'M30 15L40 28 45 48 39 29ZM68 25L60 48 63 43Z');
    paint(shade, 'M0 56L24 49 40 60 29 61 45 76 33 74 22 83 0 94ZM100 56L77 47 61 55 76 54 53 70 61 68 72 83 100 94Z');
    paint(deep, 'M8 68L27 57 36 66 25 61ZM14 82L30 69 44 78 30 75ZM56 68L76 54 89 57 73 60 65 70ZM82 64L94 75 70 76Z');
    paint(ink, 'M12 68L27 57 32 62 26 60ZM15 81L30 69 29 72ZM58 68L76 54 68 63ZM72 76L90 74 86 77Z');
    brush(glint, 0.54, 20, 14, 25, 42, 6);
    brush(glint, 0.6, 30, 51, 12, 60, 4);
    brush(glint, 0.82, 30, 66, 17, 75, 2);
    brush(glint, 0.6, 72, 49, 55, 59, 3.6);
    brush(deep, 0.8, 51, 57, 43, 31, 2.7);
    brush(glint, 0.62, 83, 35, 71, 46, 5.5);
    hatch(22, 65, 2.8, -6, 9);
    hatch(76, 56, -2.5, 8, 7);
  } else if (part === 'thigh') {
    // Pocket opening and tension lines across the moving hip.
    paint(shade, 'M0 0H100V25L69 19 54 28 31 19 4 30 0 25Z');
    paint(deep, 'M10 26L31 13 27 23 18 21ZM32 15L78 31 51 26ZM38 24L74 35 61 35Z');
    paint(ink, 'M26 26L32 11 31 17ZM41 19L74 29 53 24Z');
    brush(glint, 0.34, 34, 21, 53, 27, 3);
    brush(deep, 0.6, 31, 26, 42, 32, 2.7);
    paint(shade, 'M0 20L14 12 24 57 22 74 36 69 24 87 0 83ZM100 20L66 22 42 40 59 38 70 72 64 91 100 83Z');
    paint(deep, 'M34 28L73 36 51 37ZM43 40L73 36 77 51 65 40ZM58 49L83 67 66 60Z', 0.96);
    paint(ink, 'M24 24L26 44 25 63 25 42ZM48 29L49 53 48 71 48.4 54Z');
    brush(glint, 0.1, 36, 38, 44, 70, 12);
    brush(glint, 0.17, 33, 32, 27, 56, 3.5);
    brush(shade, 0.68, 55, 71, 52, 39, 5);
    hatch(31, 19, -4, 8, 8);
    hatch(48, 33, -3.5, 6, 9);
    // Keep the top of the knee unbroken over the joint.
    paint(shade, 'M0 62L26 74 38 70 28 80 40 88 22 86 28 98 0 100ZM100 62L67 74 61 64 64 80 50 87 74 97 100 100Z');
    paint(deep, 'M3 78L27 76 19 82 34 87 18 85ZM75 69L82 83 55 86Z');
    brush(glint, 0.27, 19, 70, 37, 65, 2.7);
    brush(deep, 0.72, 64, 76, 51, 72, 3);
    hatch(21, 78, 2, -6, 10);
    hatch(63, 76, -5, -6, 7);
  } else if (part === 'shin') {
    // The pressed front ridge runs from the knee into the break at the shoe.
    paint(shade, 'M0 0H32L41 19 28 34 31 44 22 67 32 79 0 93ZM100 0H64L51 18 76 24 59 38 47 83 74 64 100 93Z');
    paint(deep, 'M0 11L35 23 19 27 34 28 4 43 16 37 0 55ZM100 11L61 23 78 27 54 41 77 34 100 55Z');
    paint(shade, 'M27 67L47 23 38 55 44 48 38 67 46 75 36 82Z');
    paint(ink, 'M22 25L28 46 24 66 27 46ZM47 26L45 40 35 57 44 40Z');
    brush(glint, 0.16, 37, 38, 25, 71, 8);
    brush(glint, 0.26, 42, 51, 48, 21, 2);
    brush(deep, 0.65, 55, 32, 51, 58, 3);
    paint(shade, 'M0 73L20 66 37 75 29 77 42 86 75 72 100 73V100H0Z');
    paint(deep, 'M10 83L29 75 39 86 27 81ZM19 96L37 86 56 90 62 79 87 87 74 84 80 98 40 94Z');
    paint(ink, 'M21 97L36 87 28 94ZM63 79L86 88 66 83Z');
    brush(glint, 0.26, 33, 84, 53, 79, 3.4);
    brush(glint, 0.18, 19, 69, 36, 73, 2.8);
    hatch(29, 28, -4, 9, 8);
    hatch(55, 91, 5, -8, 11);
  }

  if (pattern === 'pinstripe') {
    c.globalAlpha = .46;
    c.fillStyle = '#e6b286';
    for (let i=1; i<100; i+=4) c.fillRect(i, 0, .24, 100);
  } else if (pattern === 'quilt') {
    c.globalAlpha = .63;
    c.strokeStyle = ink;
    c.lineWidth = .6;
    for (let i=-100; i<101; i+=12) {
      c.beginPath();
      c.moveTo(i, 0); c.lineTo(i+100, 100);
      c.moveTo(i, 100); c.lineTo(i+100, 0);
      c.stroke();
    }
  } else if (pattern === 'piping' && pants) {
    c.globalAlpha = 1;
    c.fillStyle = '#df8b2b';
    c.fillRect(26, 0, 1.1, 100);
  }
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
