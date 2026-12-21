import * as THREE from 'three';

// Three.js supplies bone matrices only for the skinned garment and limb
// meshes. Rigid accessories still share these materials.
const SKIN_VERTEX = /* glsl */ `
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
`;

const CEL_VERTEX = /* glsl */ `
  #include <skinning_pars_vertex>
  #ifdef PAINT_LAYER
    attribute vec3 artUV;
    varying vec3 vArtUV;
  #endif
  varying vec3 vViewNormal;
  varying vec3 vLocal;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    #ifdef PAINT_LAYER
      vArtUV = artUV;
    #endif
    vLocal = position;
    vec3 transformed = position;
    vec3 objectNormal = normal;
    ${SKIN_VERTEX}
    vViewNormal = normalize(normalMatrix * objectNormal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
  }
`;

// Keep the dry brush pattern bound to each surface. Screen-space grain would
// swim across the clothes as the character turns in the alley.
const CEL_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uShadowColor;
  uniform vec3 uDeepShadowColor;
  uniform vec3 uLightDir;
  uniform vec3 uWarmRimColor;
  uniform vec3 uCoolRimColor;
  uniform vec3 uInkColor;
  uniform float uThreshold;
  uniform float uHatchStrength;
  uniform float uUseMap;
  uniform sampler2D uMap;
  #ifdef PAINT_LAYER
    uniform sampler2D uPaint;
    varying vec3 vArtUV;
  #endif

  varying vec3 vViewNormal;
  varying vec3 vLocal;
  varying vec2 vUv;

  float fleck(vec2 p) {
    vec3 h = fract(p.xyx * vec3(.1031, .1030, .0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.x + h.y) * h.z);
  }

  float wash(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(fleck(i), fleck(i + vec2(1,0)), f.x),
               mix(fleck(i + vec2(0,1)), fleck(i + vec2(1)), f.x), f.y) - 0.5;
  }

  void main() {
    vec3 n = normalize(vViewNormal);
    vec2 paper = vec2(vLocal.x + vLocal.z * .63, vLocal.y - vLocal.z * .48);
    vec2 bristles = mat2(.86, .51, -.51, .86) * paper;
    float swatch = wash(bristles * vec2(13., 42.));
    float tooth = wash(bristles * vec2(61., 228.));
    float dab = swatch * .095 + tooth * .035;
    // Facet the light plane while keeping the painted normals continuous.
    vec3 facet = floor(n * 7.0 + .5) / 7.0;
    float light = dot(mix(n, facet, .54), uLightDir) + dab;
    float aa = clamp(fwidth(light) * .48, .008, .052);
    float lit = smoothstep(uThreshold - aa, uThreshold + aa, light);
    float mid = smoothstep(-.54 - aa, -.54 + aa, light);
    vec3 pigment = uColor;
    if (uUseMap > .5) {
      vec4 tex = texture2D(uMap, vUv);
      pigment = mix(uColor, tex.rgb, tex.a);
    }

    // Flat cels with a small dark accent on the underside. Keep the
    // interior of each shape at one value as the surface curves away.
    vec3 shade = mix(uDeepShadowColor, uShadowColor, mid);
    vec3 shadow = pigment * min(vec3(1), shade / max(uColor, vec3(.002)));
    vec3 col = mix(shadow, pigment, lit);
    float grain = fleck(floor(paper * 460.)) - .5;
    col *= 1.0 + (swatch * .19 + tooth * .12 + grain * .075) * uHatchStrength;
    float dry = smoothstep(.20, .45, tooth + .35 * swatch);
    col = mix(col, uInkColor, (1.0 - lit) * dry * .19 * uHatchStrength);

    #ifdef PAINT_LAYER
      // Preserve the brushwork and shadows from the illustration. A second
      // lighting gradient on top would round out the painted planes.
      vec3 paint = texture2D(uPaint, vArtUV.xy).rgb;
      float coverage = smoothstep(-.02, .48, vArtUV.z);
      col = mix(col, paint, coverage);
    #endif

    // Sparse strokes of reflected sky and lantern color, inside the ink.
    float edge = n.z + swatch * .23;
    float stroke = 1.0 - smoothstep(.12, .18, edge);
    float cool = smoothstep(.75, .84, dot(n.xy, vec2(-.82, .57)));
    float warm = smoothstep(.80, .89, dot(n.xy, vec2(.97, .24)));
    col = mix(col, uCoolRimColor, stroke * cool * .38);
    col = mix(col, uWarmRimColor, stroke * warm * .48);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const OUTLINE_VERTEX = /* glsl */ `
  #include <skinning_pars_vertex>
  attribute vec3 aSmoothNormal;
  uniform float uThickness;
  varying vec3 vEdge;
  void main() {
    vec3 transformed = position;
    vec3 objectNormal = length(aSmoothNormal) > 0.01 ? normalize(aSmoothNormal) : normalize(normal);
    ${SKIN_VERTEX}
    vec4 p = modelViewMatrix * vec4(transformed, 1.0);
    vEdge = normalize(normalMatrix * objectNormal);
    // Brush pressure is heavier beneath the chin, cuffs and fabric folds.
    float pressure = 1.0 - .24 * vEdge.y;
    p.xyz += vEdge * pressure * uThickness * length(modelMatrix[1].xyz);
    gl_Position = projectionMatrix * p;
  }
`;

const OUTLINE_FRAGMENT = /* glsl */ `
  uniform vec3 uInkColor;
  varying vec3 vEdge;
  void main() {
    vec3 n = normalize(vEdge);
    float sky = smoothstep(.89, .97, dot(n.xy, vec2(-.78, .62)));
    float neon = smoothstep(.90, .98, dot(n.xy, vec2(.98, .20)));
    vec3 reflected = sky * vec3(.038, .085, .115) + neon * vec3(.36, .054, .016);
    gl_FragColor = vec4(uInkColor + reflected, 1.0);
    #include <colorspace_fragment>
  }
`;

// Computes smooth averaged normals per quantized vertex position so inverted-hull
// ink outlines never crack along sharp box corners or UV seams.
export function addSmoothOutlineNormals(geometry) {
  if (geometry.attributes.aSmoothNormal) return geometry;
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const accum = new Map();

  const keyFor = i => `${Math.round(pos.getX(i) * 2000)}_${Math.round(pos.getY(i) * 2000)}_${Math.round(pos.getZ(i) * 2000)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = keyFor(i);
    let v = accum.get(k);
    if (!v) {
      v = [0, 0, 0];
      accum.set(k, v);
    }
    v[0] += norm.getX(i);
    v[1] += norm.getY(i);
    v[2] += norm.getZ(i);
  }

  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = accum.get(keyFor(i));
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    out[i * 3] = v[0] / len;
    out[i * 3 + 1] = v[1] / len;
    out[i * 3 + 2] = v[2] / len;
  }
  geometry.setAttribute('aSmoothNormal', new THREE.BufferAttribute(out, 3));
  return geometry;
}

export function createSlamDunkMaterial({
  color,
  shadowColor,
  deepShadowColor,
  inkColor = '#140d12',
  warmRim = '#ff6428',
  coolRim = '#5ba8d0',
  threshold = 0.2,
  hatchStrength = 0.68,
  map = null,
}) {
  const base = new THREE.Color(color);
  const shad = shadowColor ? new THREE.Color(shadowColor) : base.clone().multiplyScalar(0.72);
  const deep = deepShadowColor ? new THREE.Color(deepShadowColor) : shad.clone().multiplyScalar(0.58);
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: base },
      uShadowColor: { value: shad },
      uDeepShadowColor: { value: deep },
      // Key light from upper screen-right & camera-front so front faces read cleanly with crisp cel shadows.
      uLightDir: { value: new THREE.Vector3(0.35, 0.81, 0.60).normalize() },
      uWarmRimColor: { value: new THREE.Color(warmRim) },
      uCoolRimColor: { value: new THREE.Color(coolRim) },
      uInkColor: { value: new THREE.Color(inkColor) },
      uThreshold: { value: threshold },
      uHatchStrength: { value: hatchStrength },
      uUseMap: { value: map ? 1 : 0 },
      uMap: { value: map },
    },
    vertexShader: CEL_VERTEX,
    fragmentShader: CEL_FRAGMENT,
  });
}

export function createInkOutlineMaterial(thickness = 0.011, inkColor = '#120b0f') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uInkColor: { value: new THREE.Color(inkColor) },
    },
    vertexShader: OUTLINE_VERTEX,
    fragmentShader: OUTLINE_FRAGMENT,
    side: THREE.BackSide,
  });
}

export function createOutlinedMesh(geometry, material, outlineMat) {
  addSmoothOutlineNormals(geometry);
  const group = new THREE.Group();
  const main = new THREE.Mesh(geometry, material);
  group.add(main);
  if (outlineMat) {
    const outline = new THREE.Mesh(geometry, outlineMat);
    group.add(outline);
  }
  return group;
}
