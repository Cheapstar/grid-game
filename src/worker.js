// Artwork in local stage units. Poses use heights above the sole, positive up.
// Root (x, y), spine lean/length, chin tilt, then two knee/ankle/shoe pairs,
// two elbow/fist pairs and tie swing. Each shot is posed for a distinct silhouette.
const guard = [
  -4, 80, 13, 46, 8,
  -28, 42, -51, 9, -6,   39, 50, 41, 10, 0,
  -27, 91, 6, 106,       45, 100, 37, 127, -4,
]
const crouch = [
  -12, 58, 28, 42, 17,
  -29, 31, -51, 9, -6,    31, 44, 41, 10, 0,
  -30, 68, 3, 76,         43, 71, 36, 98, 27,
]
const leap = [
  0, 78, 11, 48, -8,
  -24, 39, -39, 5, 41,    30, 49, 37, 15, 25,
  -38, 98, -51, 120,      50, 117, 44, 152, -17,
]
const tuck = [
  -6, 71, 21, 47, 9,
  -14, 36, -54, 28, 64,   42, 86, 30, 46, 39,
  -40, 104, -69, 110,     51, 119, 46, 151, -65,
]
const falling = [
  1, 78, -4, 46, 4,
  -9, 39, -31, 13, 50,    40, 59, 44, 15, 16,
  -51, 136, -70, 159,     39, 132, 62, 160, -93,
]
const recoil = [
  -12, 74, -13, 50, -13,
  -37, 44, -51, 9, -6,     28, 46, 41, 10, -9,
  -63, 108, -78, 138,      28, 106, 45, 132, 40,
]
const jab = [
  8, 65, 37, 47, 13,
  -25, 34, -61, 11, 24,   55, 45, 51, 10, 0,
  76, 98, 141, 107,        9, 74,  0, 94, 31,
]
const highKick = [
  -13, 87, -27, 47, -9,
  -14, 47, -20, 9, -7,    59, 109, 132, 125, -70,
  -69, 139, -82, 167,     14, 144, 22, 174, -36,
]
const blast = [
  1, 62, 40, 48, 10,
  -38, 32, -73, 13, 36,   48, 49, 57, 10, 0,
  68, 82, 117, 92,        80, 110, 120, 120, 40,
]
const skid = [
  -16, 18, -38, 45, -12,
  17, 29, -9, 10, -1,    34, 16, 81, 11, -56,
  -71, 34, -91, 11,      18, 53, 53, 50, 119,
]
// Two extra channels pose the stamp's rotation and size relative to the far hand.
const stamped = [
  -1, 46, 52, 47, 23,
  -11, 10, -59, 22, 62,   47, 47, 51, 10, 0,
  19, 44, 35, 10,         88, 91, 150, 99, 51, 0, 1,
]
const clips = {
  jump: [
    [0, guard], [.085, crouch], [.195, leap], [.43, tuck], [.60, tuck],
    [.81, falling], [.918, crouch], [1, guard],
  ],
  vault: [
    [0, guard], [.1, crouch], [.22, leap], [.40, tuck],
    [.55, [0, 82, 64, 45, 35, -27, 57, -59, 72, 56, 43, 70, 17, 52, 77, 10, 75, 14, 40, 70, 81, 78, 51, -58]],
    [.70, [3, 75, 38, 48, 18, -19, 44, -55, 46, 55, 48, 57, 58, 23, 4, -11, 72, -23, 49, 72, 115, 93, 131, -76]],
    [.82, falling], [.914, crouch], [1, guard],
  ],
  drop: [
    [0, guard], [.18, leap], [.45, falling], [.62, falling],
    [.8, [-9, 39, 42, 41, 31, -32, 26, -51, 9, 0, 39, 40, 33, 9, 0, -26, 36, -5, 8, 55, 58, 65, 81, -8]],
    [1, guard],
  ],
  slide: [
    [0, guard], [.10, crouch], [.21, skid],
    [.72, [-12, 17, -20, 46, -10, 25, 30, -4, 10, 0, 41, 13, 88, 9, -67, -64, 36, -86, 11, 25, 59, 54, 69, 101]],
    [.9, crouch], [1, guard],
  ],
  punch: [
    [0, guard],
    [.22, [-21, 66, 0, 47, 16, -42, 44, -51, 9, -7, 24, 52, 41, 10, 0, -67, 88, -41, 80, 21, 100, 31, 129, 58]],
    [.345, jab],
    [.443, [7, 66, 36, 47, 12, -26, 35, -61, 12, 28, 56, 45, 51, 10, 0, 73, 99, 137, 108, 6, 78, -1, 96, 46]],
    [.60, [14, 63, 42, 45, 19, -19, 33, -52, 12, 19, 57, 41, 53, 10, 0, 54, 84, 109, 86, 2, 72, -4, 95, -24]],
    [.81, [-9, 81, 3, 49, -5, -35, 44, -51, 9, -7, 33, 52, 41, 10, 0, -44, 104, -11, 109, 45, 96, 32, 129, 54]],
    [1, guard],
  ],
  kick: [
    [0, guard], [.145, crouch],
    [.29, [-18, 78, 4, 45, 13, -26, 44, -25, 9, -7, 24, 95, 14, 56, 45, -50, 101, -27, 120, 35, 116, 25, 136, 22]],
    [.395, highKick],
    [.51, [-13, 88, -25, 49, -7, -14, 46, -20, 9, -7, 61, 101, 134, 113, -77, -72, 143, -81, 175, 13, 146, 24, 172, -7]],
    [.66, [-11, 84, -20, 48, -11, -18, 49, -21, 9, -9, 49, 98, 95, 61, -40, -60, 111, -84, 126, 21, 117, 44, 133, 42]],
    [.821, crouch], [1, guard],
  ],
  special: [
    [0, guard],
    [.13, [-9, 82, 2, 50, -15, -38, 44, -51, 9, -5, 31, 54, 41, 10, 0, -42, 151, -6, 182, 23, 152, 5, 181, 27]],
    [.29, [-14, 62, -7, 44, 15, -42, 43, -58, 9, -5, 33, 50, 46, 10, 0, -69, 93, -41, 75, -22, 81, -44, 85, 40]],
    [.42, [-20, 55, -11, 40, 16, -43, 42, -61, 9, -3, 31, 45, 48, 10, 0, -83, 83, -56, 65, -31, 69, -56, 76, 54]],
    [.50, blast],
    [.695, [4, 64, 37, 51, 9, -35, 31, -75, 13, 36, 49, 49, 57, 10, 0, 71, 82, 123, 94, 84, 114, 126, 122, 54]],
    [.784, recoil],
    [.893, [-7, 70, 23, 42, 18, -30, 42, -51, 9, -6, 38, 44, 41, 10, 0, -22, 72, -5, 56, 49, 75, 59, 60, 52]],
    [1, guard],
  ],
  stamp: [
    [0, [...guard, -21, 0]],
    [.094, [-8, 61, 26, 43, 16, -28, 33, -51, 9, -6, 35, 43, 41, 10, 0, -14, 70, 15, 86, 44, 76, 48, 85, 7, -25, 0]],
    [.18, [-12, 55, 18, 42, -5, -31, 33, -51, 9, -6, 32, 46, 41, 10, 0, -1, 77, 51, 95, 58, 78, 61, 104, 21, -56, .52]],
    [.25, [-12, 74, -10, 47, -14, -34, 37, -51, 9, -6, 29, 51, 42, 10, 0, -18, 142, 38, 159, 38, 126, 48, 159, -9, -128, .91]],
    [.31, [-12, 87, -19, 51, -19, -33, 48, -51, 9, -6, 24, 54, 45, 10, 0, -54, 163, -17, 193, 18, 161, -3, 194, -44, -184, 1]],
    [.421, [-17, 77, -28, 47, -13, -42, 44, -59, 9, -6, 22, 51, 47, 10, 0, -76, 154, -45, 177, -6, 155, -31, 182, 27, -208, 1.09]],
    [.469, [0, 85, 5, 50, -8, -29, 41, -60, 15, 27, 36, 55, 49, 10, 0, -48, 149, -16, 168, 62, 156, 74, 184, 49, -129, 1.08]],
    [.502, [4, 71, 27, 50, 7, -16, 29, -60, 19, 46, 42, 49, 50, 10, 0, -9, 90, 15, 73, 78, 122, 128, 149, 79, -65, 1.07]],
    [.535, stamped],
    [.63, stamped],
    [.701, [-8, 50, 41, 46, 13, -14, 11, -57, 21, 53, 40, 46, 48, 10, 0, 16, 47, 33, 10, 80, 72, 128, 103, 4, 16, .74]],
    [.788, [-15, 80, -21, 51, -22, -33, 44, -51, 9, -6, 21, 49, 43, 9, -4, -65, 117, -90, 150, 30, 121, 42, 156, -55, 70, 0]],
    [.87, [3, 68, 31, 44, 23, -21, 36, -51, 9, -6, 42, 48, 43, 10, 0, -23, 82, -48, 70, 68, 101, 90, 103, -78, 70, 0]],
    [.94, [-7, 82, 3, 47, -7, -31, 45, -51, 9, -6, 37, 53, 41, 10, 0, -39, 100, -8, 112, 44, 94, 43, 124, 29, 70, 0]],
    [1, [...guard, 70, 0]],
  ],
}

const rad = Math.PI / 180
const bell = t => Math.sin(Math.PI * t)
const pulse = (t, a, b) => t > a && t < b ? bell((t - a) / (b - a)) : 0
function pose({action, t = 0, time = 0, stride = 0, airborne}) {
  const clip = clips[action]
  if (clip) {
    const i = clip.findIndex(key => t <= key[0])
    if (i <= 0) return i === 0 ? clip[0][1] : guard
    const [start, a] = clip[i - 1], [end, b] = clip[i]
    const x = (t - start) / (end - start)
    const u = x*x*(3 - 2*x)
    return a.map((v, j) => v + (b[j] - v) * u)
  }
  if (airborne) return falling
  const run = action === 'run'
  if (run || action === 'walk') {
    const spread = run ? 44 : 28
    const bob = Math.cos(2 * stride)
    const hips = run ? 78 - 5 * bob : 85 - 2.3 * bob
    const step = offset => {
      const sin = Math.sin(stride + offset), cos = Math.cos(stride + offset)
      const lift = Math.max(0, cos)
      const x = spread * sin - (run ? 15 : 4) * lift
      const y = 9 + (run ? 38 : 18) * lift
      const bend = Math.sqrt(Math.max(0, 42 ** 2 - ((hips - y) ** 2 + x*x) / 4))
      return [x / 2 + bend, (hips + y) / 2 + sin*bend*.6, x, y, 65 * lift * (1 - sin) - 13 * Math.max(0, sin)]
    }
    const arm = (offset, side) => {
      const s = Math.sin(stride + offset)
      const root = (run ? 17 : 8) + 14 * side
      return [root - (run ? 36 : 28) * s, hips + 12 + 12*s*s, root + 15 - (run ? 46 : 42) * s, hips + (run ? 22 - 21*s : -6 - 12*s)]
    }
    return [0, hips, run ? 26 : 12, 47, run ? 6 : 3, ...step(0), ...step(Math.PI), ...arm(0, -1), ...arm(Math.PI, 1), (run ? 47 : 2) + bob * (run ? 15 : 9)]
  }
  const p = [...guard]
  const sway = Math.sin(time * 3.5), rise = Math.sin(time * 4.5)
  p[0] += 2*sway
  p[1] += 1.6*rise
  p[2] += 2*sway
  p[3] += .9*rise
  p[4] -= 2*sway
  p[16] += 2*rise
  p[17] += sway*2
  p[18] += Math.sin(time*4.5-.8)*2
  p[21] -= 2*sway
  p[22] += 2*rise
  p[23] += 7*Math.cos(time*3.5)
  return p
}

const ink = '#180f15'
const fabric = '#f3d8ae'
const fold = '#bd8e6b'
const shadow = '#91614f'
const gold = '#ffae58'
const skin = '#f5a566'
const cheek = '#ba5c3d'
const cloth = '#353239'
const dark = '#211c24'
const paths = new Map()
function path(d) {
  if (!paths.has(d)) paths.set(d, new Path2D(d))
  return paths.get(d)
}
function line(c, d, color = ink, width = 1) {
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke(path(d))
}
function paint(c, d, color, outline = 0) {
  c.fillStyle = color
  c.fill(path(d))
  if (outline) line(c, d, ink, outline)
}
// Move a local drawing from its pivot along the actual bone direction.
function link(c, x, h, u, v, length) {
  c.save()
  c.translate(x, -h)
  const rotation = Math.atan2(x - u, h - v)
  c.rotate(rotation)
  c.scale(1, Math.max(.1, Math.hypot(x-u,h-v)/length))
  return rotation
}

function leg(c, hipX, hipY, kx, ky, x, y, angle, near, moving) {
  // Keep the toe on the ground when the heel lifts in a lunge.
  const tip = Math.sin(angle * rad)
  y = Math.max(y, (tip > 0 ? 20 : -9) * tip + 8 * Math.cos(angle * rad))
  c.save()
  c.translate(x, -y)
  c.rotate(angle * rad)
  if (near && !moving && angle < 0) c.scale(-.88, 1)
  paint(c, 'M-8 -7 L7 -7 10 -3 C13 0 19 0 22 4 L22 8 Q16 11 4 9 L0 7 -1 9 -9 8 -10 2Z', '#231a1c', 2)
  paint(c, 'M-8 2 L1 4 6 6 21 6 21 8 6 8 0 6 -8 6Z', '#0e0c10')
  paint(c, 'M4 -3 Q10 0 8 4 L15 4 20 5 19 4 12 2 8 -3Z', '#463939')
  line(c, 'M13 2 L19 3 21 5', gold, 1.2)
  line(c, 'M5 1 L9 -2 M8 3 L12 0 M-7 4 L-2 4', '#956548', .85)
  c.restore()

  link(c, kx, ky, x, y, 40)
  paint(c, 'M-9 -2 Q-4 -10 9 -3 L9 5 6 27 9 32 8 35 10 38 Q5 43 -9 41 L-8 35 -10 33 -9 27 -10 12 -11 7Z', near ? cloth : '#2c2930', 2.2)
  paint(c, 'M-9 0 L8 -1 -3 6 0 12 -4 8 -6 30 3 34 -6 34 -8 40 -7 34 -9 32 -8 13Z', dark)
  paint(c, 'M5 9 L7 2 5 30 8 33 2 31Z M3 39 L8 37 6 40Z', '#48434a')
  line(c, 'M-6 1 L-2 6 4 2 M-8 30 L1 33 M7 35 L-3 37', ink, 1.1)
  line(c, 'M7 5 L5.7 15 M8 35 L9 38', '#cc8663', .8)
  c.restore()
  link(c, hipX, hipY, kx, ky, 43)
  paint(c, 'M-12 0 Q-13 -9 0 -9 Q12 -10 12 0 L10 17 11 37 Q10 44 7 46 L-9 44 -10 37 -11 11Z', near ? cloth : '#302c33')
  paint(c, 'M-12 0 Q-13 -9 2 -8 L4 2 -3 12 -5 31 -3 39 5 44 -8 43 -10 34Z', dark)
  paint(c, 'M-3 10 L6 5 7 21 9 34 4 37 5 32Z', near ? '#464149' : '#403a40')
  line(c, 'M-9 45 L-10 37 -11 14 Q-15 -7 -7 -8 M6 -8 Q12 -5 12 3 L10 24 11 38 Q11 43 9 45', ink, 2.15)
  line(c, 'M-3 42 L4 45 7 40 M-9 34 L-4 39 M10 4 L6 11', ink)
  line(c, 'M10 7 L9 22 M9 28 L10 36', '#b37a5d', .78)
  c.restore()
}

function belt(c, x, y, back) {
  c.save()
  c.translate(x, -y)
  paint(c, 'M-18 -5 Q-1 -8 17 -5 L18 7 13 15 2 11 -8 14 -19 10Z', cloth)
  paint(c, 'M-16 2 L17 3 14 10 6 8 10 12 0 8 -17 12 -12 9 -16 11Z', dark)
  line(c, 'M-18 -4 L-19 5 M16 -4 L17 5 M-7 17 L1 10 13 17', ink, 1.5)
  paint(c, 'M-17 -6 Q-3 -3 17 -6 L17 1 Q1 4 -18 1Z', '#22191b', 1.7)
  line(c, 'M-12 -5 L-13 2 M-1 -5 L-2 3 M14 -6 L14 1', '#6e5951', 2.3)
  if (!back) {
    paint(c, 'M3 -4 L11 -5 11 1 4 2Z', '#e4be73', 1)
    paint(c, 'M5 -3 L9 -3 9 0 5 0Z', ink)
    line(c, 'M-17 9 L-10 3 M8 3 L8 8 5 10')
  } else line(c, 'M-14 6 L-6 7 M6 7 L13 6')
  c.restore()
}

function shirt(c, x, y, lean, height, tie, back) {
  c.save()
  c.translate(x, -y)
  c.rotate(lean*rad)
  c.scale(1, height/46)
  paint(c, 'M-16 0 L-19 -6 -17 -11 -21 -34 Q-23 -42 -16 -44 L-6 -49 8 -48 19 -43 Q24 -39 21 -28 L18 -17 19 -11 17 -9 19 -4 15 0 Q5 2 1 0 L-6 2Z', fabric, 2.2)
  paint(c, 'M-20 -39 L-11 -40 -14 -21 -11 -27 -4 -14 -10 -18 -5 -10 -15 -14 -10 -7 3 -5 -4 -3 9 -2 15 -8 13 -15 17 -22 16 -36 21 -31 17 -18 18 -12 15 -9 17 -4 14 -1 2 0 -6 1 -14 -1 -18 -5 -16 -11Z', fold)
  paint(c, 'M-16 -12 L-10 -7 -17 -9 -16 -4 -8 -3 -5 0 -15 -1 -18 -6Z M4 0 L11 -3 10 -4 17 -8 15 -2Z', shadow)
  paint(c, 'M-12 -38 L-6 -43 5 -41 0 -21 -8 -24Z M1 -9 L9 -19 8 -14Z', '#ffe8bd')
  line(c, 'M-18 -12 L-9 -8 M-13 -6 L-4 -2 M2 -4 L6 -6 M10 -3 L17 -9 M13 -16 L16 -27 M-10 -34 L-8 -26', '#583530', .95)
  line(c, 'M-18 -41 L-9 -46 M20 -39 L20 -32', '#fff1c1', 1.5)
  if (back) {
    line(c, 'M-17 -33 Q0 -37 17 -33 M-3 -34 L-5 -21 M1 -34 L3 -20 M-8 -12 L2 -7 7 -9', '#885d47', 1.1)
    paint(c, 'M-11 -45 L-8 -51 8 -51 11 -45 Q2 -47 -11 -45Z', '#e4bc92', 1.5)
  } else {
    paint(c, 'M10 -28 L18 -29 17 -19 14 -17 10 -19Z', '#eec99c', .7)
    line(c, 'M10 -26 L18 -27 M6 -30 L6 -12 M-6 -39 L-1 -32', shadow, .75)
    paint(c, 'M-8 -46 L-7 -56 7 -55 10 -44 6 -36Z', skin, 1.3)
    paint(c, 'M-7 -52 L7 -52 9 -46 7 -42 1 -44Z', cheek)
    paint(c, 'M-7 -51 L6 -38 0 -34 -11 -45Z M8 -49 L5 -39 14 -35 12 -44Z', '#ffe0b1', 1.4)
    c.save()
    c.translate(5, -37)
    c.rotate(tie*rad)
    paint(c, 'M-2 2 L2 3 4 18 4 34 -1 40 -6 34 -4 19Z', '#942836', 1.7)
    paint(c, 'M-1 4 L1 5 -1 27 3 34 -1 38 -5 33 -3 19Z', '#5d1927')
    line(c, 'M2 11 L3 25 M2 32 L2 34', '#f06d45', 1.2)
    c.restore()
    paint(c, 'M1 -37 L5 -40 9 -37 7 -32 3 -32Z', '#91212d', 1.5)
  }
  c.restore()
}

function glasses(c, pop) {
  c.save()
  // The recoil sends his glasses up in the air before they settle back.
  c.translate(27 * pop, -35 * pop)
  c.rotate(-.45 * pop)
  c.scale(1 + pop*.55, 1 + pop*.7)
  if (pop) {
    paint(c, 'M-4 -1 L6 -1 5 4 Q1 6 -3 4Z M10 -1 L16 -2 15 3 Q13 4 11 3Z', '#c0e3d9')
    line(c, 'M-11 5 L-9 2 -5 1 M15 -2 L11 -5 8 -4', ink, 1.5)
    if (pop > .67) paint(c, 'M16 -10 L17 -5 21 -4 17 -3 16 2 15 -3 11 -4 15 -5Z', '#fffbd0')
  }
  line(c, 'M-8 1 L-4 1 M7 0 L10 0', ink, 2)
  line(c, 'M-5 -1 L6 -1 5 4 Q1 6 -3 4Z M10 -1 L16 -2 15 3 Q13 4 11 3Z', ink, 1.55)
  line(c, 'M-3 .2 L-2 3 M12 -.4 L12.5 1', '#fff7dc', 1)
  c.restore()
}

function head(c, x, y, angle, back, emotion, blink, pop) {
  c.save()
  c.translate(x, -y)
  c.rotate(angle*rad)
  // Hair behind the ears, flyaway strands catch the lamp light.
  paint(c, 'M-14 3 L-18 -4 Q-17 -15 -6 -16 L8 -16 16 -6 12 2 Q8 13 1 14 L-6 16 -5 13 -12 14 -11 11 -16 10 -15 7 -18 7Z', '#1f1b20', 1.8)
  if (!back) {
    paint(c, 'M-11 -5 Q-8 -14 6 -12 L14 -8 14 0 16 5 14 6 13 11 9 16 5 16 -4 12 -9 6Z', skin, 1.8)
    paint(c, 'M-10 -4 L5 -10 14 -7 14 -2 9 -4 7 -1 2 0 -2 3 -6 5 0 12 9 15 6 15 -3 11 -9 6Z', cheek)
    paint(c, 'M2 4 L7 1 9 4 8 5 1 6Z M11 7 L14 6 13 10Z', '#ffbd77')
    paint(c, 'M-8 6 Q-11 8 -14 2 Q-15 -4 -9 -2 L-7 2', skin, 1.3)
    line(c, 'M-12 1 Q-11 -1 -10 3 L-9 4', cheek, 1.8)
    line(c, 'M-12 0 L-10 1 -10 3')
    paint(c, 'M-4 -1 L6 -1 5 4 Q1 6 -3 4Z M10 -1 L16 -2 15 3 Q13 4 11 3Z', '#ffce90')
    if (pop) {
      paint(c, 'M-4 2 C-5 -5 6 -6 6 1 C6 8 -3 9 -4 2Z M9 2 C9 -4 16 -5 16 1 C16 7 9 7 9 2Z', '#fff5d3', 1)
      line(c, 'M3 0 L3 2 M13 0 L13 1', ink, 2)
    } else if (!blink) {
      paint(c, 'M-2 0 L4 1 Q2 5 -2 1Z M11 1 L15 0 14 2 12 2Z', '#fff1ca')
      paint(c, 'M1 0 L4 1 3 3 1 3Z M13 0 L15 0 14 2 13 2Z', ink)
      line(c, 'M-2 0 L4 1 M12 1 L15 0', ink, .92)
    } else line(c, 'M-2 2 L3 1 M11 2 L15 1', ink, 1.25)
    if (!pop) line(c, 'M-4 -4 L5 -2 M11 -3 L15 -5', ink, 1.85)
    line(c, 'M8 2 L10 6 8.5 6 M7 12 L10 12', '#8b402d', 1)
    if (pop) {
      paint(c, 'M5 11 Q4 8 8 8 Q12 8 11 12 Q8 17 5 11Z', '#55192a', 1.15)
    } else if (emotion === 'yell') {
      paint(c, 'M2 9 Q8 6 13 8 L11 14 Q6 14 2 9Z', '#4b1723', 1.25)
      paint(c, 'M4 9 Q7 7 12 8 L11 10Z', '#fff0c7')
      paint(c, 'M7 12 L11 11 10 13 8 13Z', '#ec7a56')
    } else if (emotion === 'grit') {
      paint(c, 'M2 10 L11 8 12 11 5 11Z', '#ffebce', 1)
    } else line(c, 'M4 10 L7 9 11 9', ink, 1.2)
  } else {
    paint(c, 'M-13 3 Q-18 1 -15 7 L-10 10 M13 2 Q20 -2 16 5 L12 9', skin, 1.5)
    paint(c, 'M-12 -7 L15 -9 13 7 9 12 8 9 5 15 -4 14 -5 12 -10 14 -9 10 -13 11Z', '#2c282c')
  }
  paint(c, 'M-10 2 L-13 -3 -18 1 -17 -4 -22 -3 Q-18 -5 -18 -9 L-21 -8 -16 -13 Q-15 -17 -8 -18 L-12 -19 Q-6 -22 -2 -19 Q-1 -23 6 -23 L3 -20 Q9 -17 14 -20 L12 -17 Q17 -15 20 -11 L16 -12 21 -5 16 -6 18 -2 11 -6 8 -11 Q8 -6 5 -2 L4 -6 -2 -2 0 -8 -7 -2 -7 3Z', '#252126', 1.85)
  paint(c, 'M-17 -8 L-12 -14 -12 -12 -7 -16 -9 -11 -6 -12 -11 -7 -10 -11Z M-5 -13 L0 -17 -1 -14 6 -16 0 -11 1 -14 -3 -10Z M9 -16 L14 -14 17 -10 13 -13 13 -10Z', '#44383a')
  line(c, 'M-17 -8 L-13 -13 M-7 -16 L-5 -17 M13 -15 L16 -13', '#bc7350', 1)
  line(c, 'M-5 -10 L-9 -4 M7 -12 L4 -6 M10 -13 L14 -7', '#140f15', 1.05)
  if (back) paint(c, 'M-13 -8 L13 -10 15 -4 11 5 10 1 6 7 -6 8 -8 0 -9 6Z', '#252126')
  else glasses(c, pop)
  c.restore()
}

function hand(c, open) {
  if (open) {
    paint(c, 'M-8 -4 L-4 -6 -3 -13 Q0 -17 1 -13 L1 -9 3 -16 Q6 -18 6 -14 L5 -9 8 -14 Q11 -14 10 -11 L8 -5 10 -9 Q14 -10 12 -6 L9 0 6 9 1 10 -5 8 -9 4Z', skin, 1.65)
    paint(c, 'M-8 -2 L-4 2 3 5 7 2 5 8 -2 8 -8 5Z', cheek)
    line(c, 'M-5 0 L0 -6 4 -5 M-1 -1 L4 4 M7 -4 L5 1', '#853829', 1)
    line(c, 'M6 -12 L5 -8 M9 -10 L7 -5', '#ffe391', .9)
  } else {
    paint(c, 'M-7 -4 L-4 -7 0 -7 2 -10 6 -9 7 -7 9 -6 9 -2 10 -1 9 4 7 5 5 8 0 8 -6 5Z', skin, 1.75)
    paint(c, 'M-5 1 L-1 3 7 0 7 4 4 7 0 7 -5 4Z', cheek)
    line(c, 'M1 -7 L2 -3 6 0 9 -2 M6 -7 L5 -4 7 -3 M1 2 L5 4 8 3 M0 4 L3 6', '#692a23', 1.15)
    paint(c, 'M-6 -3 L-3 -7 3 -7 5 -4 4 -2 0 -3 -2 0', '#ffb76d', 1.2)
    line(c, 'M1 -8 L4 -8 M8 -5 L8 -3 M8 0 L8 2', '#fff3b4', 1.3)
  }
}

// The seal is anchored at the fingers, with the rubber face 59 units below.
function seal(c, rotation, size) {
  c.save()
  c.rotate(rotation * rad)
  c.scale(size, size)
  // Turned lacquer handle and brass ferrule.
  paint(c, 'M-18 28 Q-8 18 -10 -5 C-31 -18 -22 -36 0 -36 C22 -36 31 -18 10 -5 Q9 18 18 28Z', '#be2125', 3)
  paint(c, 'M-17 27 Q-6 22 -8 -8 Q-23 -15 -18 -25 Q-13 -12 14 -16 Q10 -14 3 -13 L5 11 10 23 16 27Z', '#761725')
  paint(c, 'M-15 -28 Q-3 -39 13 -29 L8 -27 13 -26 -6 -23 -12 -24 -6 -27Z M5 -6 L8 -8 9 11 6 14Z', '#fc5535')
  line(c, 'M-12 -29 Q-6 -33 4 -32 M8 -31 L13 -29 M17 -24 L18 -21', '#ffe6a4', 2.5)
  paint(c, 'M-20 26 L-16 16 Q0 18 16 16 L20 26Z', '#e7953e', 2.1)
  line(c, 'M-12 19 L11 19 M-12 21 L-7 21', '#fff4ae', 2)
  // Inked rubber, bevelled wood block and a brass seal on the front face.
  paint(c, 'M-59 42 L59 42 59 55 55 59 -55 59 -59 55Z', '#271623', 3)
  paint(c, 'M-56 51 L56 51 55 57 -55 57Z', '#b11b2a')
  line(c, 'M-53 56 L35 56 M42 56 L54 56', '#ff5537', 2)
  paint(c, 'M-65 47 L-65 31 -55 23 55 23 65 31 65 47Z', '#d83724', 3.4)
  paint(c, 'M-62 34 L61 34 61 45 -62 45Z', '#92222a')
  paint(c, 'M-61 30 L-54 25 -19 25 -8 29 48 29 54 25 60 30Z', '#ff7540')
  paint(c, 'M-61 34 L-51 34 -58 45 -61 45Z M44 34 L54 34 46 45 36 45Z', '#b72a24')
  line(c, 'M-58 28 L-53 25 -30 25 M29 25 L50 25 M-62 33 L-57 33 M-61 44 L-21 44 M21 44 L61 44', '#ffcf73', 1.8)
  line(c, 'M-53 38 L-18 38 M18 38 L53 38', '#ed974e', 1.4)
  paint(c, 'M-12 36 A12 12 0 1 0 12 36 A12 12 0 1 0 -12 36Z', '#ffd074', 1.7)
  paint(c, 'M-8 36 A8 8 0 1 0 8 36 A8 8 0 1 0 -8 36Z', '#a32324')
  line(c, 'M-4 32 L4 40 M4 32 L-4 40', '#ffdc85', 3)
  c.restore()
}

function arm(c, x, y, ex, ey, hx, hy, near, size, open, sealAngle, sealSize) {
  // Fitted sleeve, broken creases at the elbow, doubled cuff.
  link(c, x, y, ex, ey, 32)
  paint(c, 'M-9 1 Q-7 -10 3 -8 Q10 -6 10 2 L8 15 9 21 7 23 10 30 Q7 35 -7 34 L-11 29 -8 16Z', near ? fabric : '#ebc398', 2)
  paint(c, 'M-9 1 L-7 4 -6 0 -3 9 2 17 -3 13 3 21 7 20 5 24 -1 29 9 28 6 33 -7 33 -10 29 -7 19 -4 21 -8 13Z', fold)
  line(c, 'M-8 13 L-5 19 M-3 26 L4 22 8 23 M-7 19 L-2 21 M6 4 L5 15', '#724738', 1)
  line(c, 'M-7 -2 Q-3 -8 2 -7 M7 -3 L9 2', '#ffeec2', 1.8)
  paint(c, 'M-11 24 L-4 25 1 24 9 22 10 28 9 31 Q-1 35 -10 33 L-12 29Z', '#ffdfa9', 1.7)
  paint(c, 'M-10 26 L-7 27 1 27 -6 30 -3 31 -10 31Z M8 26 L8 30 2 30Z', fold)
  line(c, 'M-7 26 L-2 28 M2 25 L6 25', '#71442d', .85)
  c.restore()

  const direction = link(c, ex, ey, hx, hy, 32)
  paint(c, 'M-6 -1 Q-4 -7 4 -5 Q9 -4 6 9 L4 24 5 30 -5 30 Q-9 12 -6 -1Z', skin, 1.85)
  paint(c, 'M-6 0 L-2 6 -3 3 0 15 3 26 -4 28 -6 10Z', cheek)
  line(c, 'M5 0 L4 13', '#ffdc87', 1.3)
  line(c, 'M-5 4 L-3 7 M3 14 L2 19', '#983e28', .8)
  if (near) {
    paint(c, 'M-6 21 L5 20 6 25 -6 26Z', '#312429', 1)
    paint(c, 'M-4 21 L-2 19 2 20 3 24 0 26 -4 25Z', '#edbf73', 1.35)
    paint(c, 'M-2 21 L1 21 1 24 -2 24Z', '#645037')
  }
  c.restore()
  c.save()
  c.translate(hx, -hy)
  if (sealSize) seal(c, sealAngle, sealSize)
  c.rotate(direction + Math.PI/2)
  c.scale(size, size)
  hand(c, open)
  c.restore()
}

function accents(c, action, t) {
  if (action === 'stamp') {
    c.globalAlpha *= pulse(t, .448, .585)
    paint(c, 'M-65 -247 C77 -307 202 -240 206 -76 L184 -133 188 -97 Q162 -284 -65 -247Z', '#fff0bc')
    paint(c, 'M-7 -267 Q195 -297 213 -91 Q184 -283 -7 -267Z M112 -204 Q150 -181 158 -113Z', '#ff6e42')
    line(c, 'M61 -258 Q212 -236 219 -106 M112 -217 Q151 -193 164 -136', '#ffd379', 2)
  } else if (action === 'punch') {
    c.globalAlpha *= pulse(t, .29, .62)
    paint(c, 'M-42 -108 Q56 -177 135 -129 Q174 -104 110 -68 Q144 -101 128 -107 L137 -107 Q107 -163 -42 -108Z', '#ffe8b8')
    paint(c, 'M-25 -123 Q50 -166 115 -141 Q48 -162 -25 -123Z M133 -90 L151 -106 Q145 -93 133 -90Z', '#fffbea')
  } else if (action === 'kick') {
    c.globalAlpha *= pulse(t, .30, .62)
    paint(c, 'M32 -12 Q133 -42 133 -131 L139 -108 145 -120 Q139 -46 32 -12Z', '#ffeabf')
    line(c, 'M64 -18 Q144 -56 149 -114', '#ffe594', 1.3)
  } else if (action === 'special' || action === 'slide') {
    c.globalAlpha *= action === 'special' ? pulse(t, .45, .745) : pulse(t, .15, .78)
    c.translate(0, action === 'special' ? -71 : 0)
    paint(c, 'M-123 -20 L23 -23 -18 -18Z M-121 -31 L-57 -35 8 -33Z M-138 -43 L-22 -44 -56 -40Z', '#ffcb81')
  }
}

export function drawWorker(c, state) {
  const {action, t = 0, time = 0, back = false} = state
  const [x, y, lean, height, tilt, nkx, nky, nx, ny, nf, fkx, fky, fx, fy, ff,
    nex, ney, nhx, nhy, fex, fey, fhx, fhy, tie, sealAngle, sealSize = 0] = pose(state)
  const moving = action === 'run' || action === 'walk'
  const away = back && moving
  const punch = action === 'punch' ? pulse(t, .265, .575) : 0
  const blast = action === 'special' ? pulse(t, .44, .757) : 0
  const pop = action === 'special' ? pulse(t, .741, .942) : 0
  const kick = action === 'kick' ? pulse(t, .33, .62) : 0
  const open = blast > .1
  const sn = Math.sin(lean * rad), cs = Math.cos(lean * rad)
  const sx = x + (height - 9) * sn, sy = y + (height - 9) * cs
  const near = () => arm(c, sx-15*cs, sy+15*sn - 5*(blast+punch), nex, ney, nhx, nhy, true, 1 + punch*.8 + blast, open)
  const far = () => arm(c, sx+15*cs, sy-15*sn, fex, fey, fhx, fhy, false,
    1 + .95*blast + .6*sealSize, open || (action === 'slide' && t > .17 && t < .84), sealAngle, sealSize)
  const shout = kick || blast || (action === 'stamp' && t > .44 && t < .68)
  const expression = shout ? 'yell' : punch || sealSize || action === 'run' ? 'grit' : 'guard'
  c.save()
  c.lineJoin = c.lineCap = 'round'
  c.save()
  accents(c, action, t)
  c.restore()
  const winding = action === 'special' && t > .205 && t < .451
  if (!winding) far()
  leg(c, x+9, y-4, fkx, fky, fx, fy, ff, false, moving)
  leg(c, x-9, y-4, nkx, nky, nx, ny, nf, true, moving)
  belt(c, x, y-3, away)
  shirt(c, x, y, lean, height, tie, away)
  head(c, x + height*sn + 2, y + height*cs + 15, tilt, away, expression, time%4.7 > 4.58, pop)
  if (winding) far()
  near()
  c.restore()
}
