// All masks and paths use top-left pixel coordinates in RooftopArena.png.
uniform sampler2D plate, floorPatch;
uniform vec2 size, pan, lightning;
uniform bool connected;
uniform float clock, breeze, windup, hit;
varying vec2 coords;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float pool(vec2 p, vec2 center, vec2 radius) {
  vec2 d = (p - center) / radius;
  return exp(-dot(d, d));
}

float stroke(vec2 p, vec2 a, vec2 b, float width) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / dot(ab, ab), 0., 1.);
  return 1. - smoothstep(width - .45, width + .45, length(p - a - t * ab));
}

// Anchor the trunks at their planters. The taller tips trail the main
// branch and clusters of leaves flutter on a shorter period.
vec2 foliage(vec2 p, vec2 root, vec2 span, float phase) {
  vec2 branch = (p - root) / span;
  float height = clamp(-branch.y, 0., 1.);
  float mask = smoothstep(0., .78, height)
    * (1. - smoothstep(.78, 1.04, abs(branch.x - height * .38)))
    * (1. - smoothstep(.87, 1.08, height - min(0., branch.y + 1.)));
  float sway = breeze + .28 * sin(clock * 1.4 + branch.y * 4. + phase);
  float tip = sin(5.7 * clock + p.x * .094 + p.y * .046 + phase);
  return mask * vec2((.013 * span.y) * sway + .62 * tip, .8 * branch.x * sway + .37 * tip);
}

// The highest clouds travel farthest relative to the camera. Fade out
// the offset before the office eaves, glass rail, tree and frame edges.
float panorama(vec2 p) {
  float eaves = max(p.x - 722., 111. + .066 * min(p.x, 722.) - p.y);
  float rail = 243. + .071 * (p.x - 710.) - p.y;
  float border = min(min(p.x, size.x - p.x), 3. * p.y);
  float tree = 1. - smoothstep(.06, .41, pool(p, vec2(1274., 243.), vec2(100., 65.)));
  return smoothstep(0., 49., min(eaves, min(rail, border))) * tree;
}

// Following pairs of lamps on the turning flyover and the roads below.
vec3 traffic(vec2 p, vec2 a, vec2 b, float bend, float speed, float seed) {
  float t = (p.x - a.x) / (b.x - a.x);
  if (t <= 0. || t >= 1.) return vec3(0.);
  float y = mix(a.y, b.y, t) + bend * t * (1. - t);
  vec2 d = vec2(p.x, p.y - y);
  float fade = smoothstep(0., .12, min(t, 1. - t));
  float head = fract((d.x - speed * clock) / 28. + seed);
  float tail = fract((d.x + .84 * speed * clock) / 21. + seed);
  vec2 h = vec2((head - .5) * 28., d.y - 1.15);
  vec2 r = vec2((tail - .5) * 21., d.y + 1.25);
  float lamps = pool(h, vec2(0.), vec2(2.3, .88)) + .28 * pool(h, vec2(2., 0.), vec2(5., 2.3));
  float brake = pool(r, vec2(0.), vec2(2.5, .93)) + .3 * pool(r, vec2(0.), vec2(4., 2.));
  return fade * (vec3(.95, .91, .7) * lamps + vec3(.94, .09, .02) * brake);
}

vec3 flight(vec3 color, vec2 p, float phase, float altitude, float direction, float scale) {
  vec2 d = (p - vec2(830. + direction * (phase - .5) * 1750., altitude - phase * 19.)) / scale;
  d.x *= direction;
  if (abs(d.x) > 23. || abs(d.y) > 14.) return color;
  d.y += d.x * .04;
  float hull = stroke(d, vec2(-11., 0.), vec2(11., 0.), 1.18);
  hull = max(hull, stroke(d, vec2(-10., 0.), vec2(-14., -5.), .99));
  hull = max(hull, stroke(d, vec2(3., 0.), vec2(-6., 5.), .85));
  hull = max(hull, stroke(d, vec2(2., 0.), vec2(-6., -3.), .76));
  color = mix(color, vec3(.024, .093, .144), hull);
  color += vec3(.45, .58, .63) * stroke(d, vec2(-8., -.7), vec2(10., -.7), .45);
  color += vec3(1., .86, .57) * pool(d, vec2(11., -.5), vec2(2., 1.3));
  float pulse = pow(max(0., cos(clock * 4.6)), 12.);
  color += vec3(1., .16, .05) * (.35 + pulse) *
    (pool(d, vec2(-14., -5.), vec2(1.4)) + .43 * pool(d, vec2(-14., -5.), vec2(4.)));
  return color;
}

vec3 city(vec3 color, vec2 p) {
  if (p.y < 110.) {
    color = flight(color, p, fract(clock / 39. + .42), 73., 1., 1.);
    color = flight(color, p, fract(clock / 53. + .87), 91., -1., .64);
  }
  if (p.y > 182. && p.y < 256.) {
    color += traffic(p, vec2(848., 198.), vec2(912., 216.), -19., 19., .27);
    color += traffic(p, vec2(812., 236.), vec2(875., 229.), -6., 24., .6);
    color += traffic(p, vec2(983., 237.), vec2(1019., 231.), 7., 16., .1);
  }
  if (p.y > 48.) {
    // Group existing amber windows by suite. The original window shapes
    // stay intact, even on buildings with irregular window spacing.
    vec2 room = floor(p / vec2(16., 7.));
    float seed = hash(room);
    float lit = smoothstep(.12, .42, color.r - color.b) * smoothstep(.31, .72, color.g);
    float dark = smoothstep(.32, .39, sin(6.28 * seed + clock * (.35 + seed * .46)));
    color = mix(color, vec3(.044, .13, .19), .88 * dark * lit * step(.35, hash(room + 72.)));
  }
  return color;
}

// A single broad cloud discharge with a faint branching channel. Keep
// the strongest light behind the towers and a soft wash on the tiles.
vec3 storm(vec2 p, vec3 color, float sky) {
  float flash = lightning.y;
  if (flash < .001) return color;
  vec2 d = p - vec2(lightning.x, 0.);
  float haze = pool(d, vec2(0., 80.), vec2(372., 145.));
  float channel = 0.;
  if (p.y < 121. && abs(d.x) < 90.) {
    float n = d.y * .12;
    float kink = 12. * sin(n) + 3. * sin(3.7*n) + 1.2 * sin(9.1*n);
    float line = abs(d.x + .28 * d.y + kink);
    float fork = abs(d.x - .64 * d.y + 48. + kink * .54);
    channel = exp(-line * .26) + .4 * exp(-fork * .47) * step(53., d.y);
    channel *= smoothstep(14., 44., d.y) * (1. - smoothstep(87., 121., d.y));
  }
  float reflection = pool(p, vec2(lightning.x, 541.), vec2(187., 285.));
  return color + vec3(.55, .74, 1.) * flash *
    (sky * (.15 + haze * .5 + channel) + .11 * reflection + .035);
}

void main() {
  vec2 p = coords * size;
  float sky = panorama(p);
  vec2 q = p - pan * sky * (.63 + .53 * (1. - smoothstep(38., 152., p.y)));
  if (p.x < 335. && p.y > 329.) {
    vec2 sway = foliage(p, vec2(65., 744.), vec2(170., 381.), 1.);
    // Shelter the wall behind the sparse top of the foreground tree.
    vec3 leaf = texture2D(plate, vec2(coords.x, 1. - coords.y)).rgb;
    q -= sway * mix(.14 + .86 * smoothstep(.17, .49, leaf.r - leaf.b), 1., smoothstep(440., 510., p.y));
  }
  if (p.x > 1110. && p.y < 332.) q -= foliage(p, vec2(1222., 324.), vec2(139., 147.), 3.);
  vec2 uv = vec2(q.x / size.x, 1. - q.y / size.y);
  vec3 col = texture2D(plate, uv).rgb;
  // Only the floor beneath the two reference figures and their reflections
  // needs the empty plate. Preserve the original art elsewhere.
  if (p.x > 553. && p.x < 1123. && p.y > 382. && p.y < 827.) {
    vec2 edge = min(p - vec2(553., 382.), vec2(1123., 827.) - p);
    float coverage = smoothstep(0., 51., edge.x) * smoothstep(0., 26., edge.y);
    col = mix(col, texture2D(floorPatch, uv).rgb, coverage);
  }
  if (sky > 0.) col = mix(col, city(col, q), sky);
  if (p.x < 714. && p.y > 175. && p.y < 759.) {
    // Two independently switched banks of fluorescent lights behind glass.
    float dimA = smoothstep(.45, .53, sin(.57 * clock - 1.4));
    float dimB = smoothstep(.67, .77, sin(.44 * clock - 2.6));
    float a = pool(p, vec2(335., 249.), vec2(63., 110.));
    float b = pool(p, vec2(535., 244.), vec2(65., 93.));
    float warmth = smoothstep(.06, .54, col.r - col.b);
    float glow = dimA * (a + .55 * pool(p, vec2(342., 483.), vec2(45., 167.)))
               + dimB * (b + .53 * pool(p, vec2(540., 449.), vec2(55., 164.)));
    glow *= smoothstep(175., 198., p.y) * (1. - smoothstep(699., 759., p.y));
    col = mix(col, vec3(.055, .11, .147), glow * (.24 + warmth * .66));
  }
  col = storm(p, col, sky);
  col *= 1. - windup * .39;
  col += vec3(1., .72, .27) * hit * .10;
  // Blend only the distant sky and the obsolete office behind the new
  // footprint. Never fade the walking surface, trees or near glass rail.
  float coverage = 1.;
  if (connected) {
    coverage = smoothstep(0., 67., p.y);
    coverage *= mix(smoothstep(0., 95., size.x - p.x), 1., smoothstep(236., 308., p.y));
    float officeEdge = max((p.x - 706.) / 118., (p.y - 275.) / 44.);
    coverage *= smoothstep(0., 1., officeEdge);
  }
  gl_FragColor = vec4(col, coverage);
}
