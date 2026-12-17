import * as THREE from 'three';

const CEL_VERTEX = /* glsl */ `
  varying vec3 vViewNormal;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// The First Slam Dunk / Takehiko Inoue NPR fragment shader:
// hard-edged 2/3-tone cel shadow, screen-locked cross-hatching & paper grain inside shadows,
// and warm/cool Neon Alley rim accents.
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

  varying vec3 vViewNormal;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec3 N = normalize(vViewNormal);
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 L = normalize(uLightDir);
    float ndotl = dot(N, L);

    vec3 baseCol = uColor;
    vec4 tex = vec4(0.0);
    if (uUseMap > 0.5) {
      tex = texture2D(uMap, vUv);
      baseCol = mix(baseCol, tex.rgb, tex.a);
    }

    // Stepped 2-tone + deep core cel shading.
    float cel = smoothstep(uThreshold - 0.085, uThreshold + 0.085, ndotl);
    float core = smoothstep(uThreshold - 0.55, uThreshold - 0.32, ndotl);

    // Paper grit & crisp G-pen diagonal cross-hatching inside shadow regions.
    vec2 sc = gl_FragCoord.xy;
    float grain = hash12(floor(sc * 0.75)) - 0.5;
    float diagA = sin((sc.x * 0.72 + sc.y * 0.92) * 0.62 + grain * 0.9);
    float diagB = sin((sc.x * 0.88 - sc.y * 0.68) * 0.62 + grain * 0.9);
    float hatchPrimary = smoothstep(0.68, 0.88, diagA);
    float hatchCross = smoothstep(0.72, 0.90, diagB);

    vec3 shadow = mix(uDeepShadowColor, uShadowColor, core);
    if (uUseMap > 0.5 && tex.a > 0.05) {
      vec3 texTint = tex.rgb / max(uColor, vec3(0.08));
      shadow *= mix(vec3(1.0), clamp(texTint, 0.15, 1.35), tex.a * 0.82);
    }
    float hatchAmt = uHatchStrength * ((1.0 - cel) * hatchPrimary * 0.38 + (1.0 - core) * hatchCross * 0.34);
    shadow = mix(shadow, uInkColor, clamp(hatchAmt, 0.0, 0.68));

    // Keep the inked shadow cut and model curved forms within each band.
    vec3 col = mix(shadow, baseCol, cel) * (0.85 + 0.22 * ndotl + grain * 0.025);
    float sheen = max(dot(N, normalize(L + V)), 0.0);
    col += vec3(1.0, 0.84, 0.7) * (0.018 * pow(sheen, 12.0) + 0.024 * smoothstep(0.965, 0.99, sheen));

    // Crisp rim light accents separating dark silhouette from Neon Alley rain.
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);
    float warmMask = smoothstep(0.10, 0.62, max(dot(N, normalize(vec3(-0.68, 0.72, 0.16))), 0.0));
    float coolMask = smoothstep(0.12, 0.62, max(dot(N, normalize(vec3(0.85, -0.28, -0.2))), 0.0));
    col += uWarmRimColor * fresnel * warmMask * 0.35;
    col += uCoolRimColor * fresnel * coolMask * 0.23;

    // Preserve pure dark ink drawn directly into texture map (eyes, brows, seams).
    if (uUseMap > 0.5 && tex.a > 0.5 && max(tex.r, max(tex.g, tex.b)) < 0.16) {
      col = tex.rgb;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

const OUTLINE_VERTEX = /* glsl */ `
  attribute vec3 aSmoothNormal;
  uniform float uThickness;
  void main() {
    vec3 n = length(aSmoothNormal) > 0.01 ? normalize(aSmoothNormal) : normalize(normal);
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    p.xyz += normalize(normalMatrix * n) * uThickness * length(modelMatrix[1].xyz);
    gl_Position = projectionMatrix * p;
  }
`;

const OUTLINE_FRAGMENT = /* glsl */ `
  uniform vec3 uInkColor;
  void main() {
    gl_FragColor = vec4(uInkColor, 1.0);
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
  warmRim = '#ff8a47',
  coolRim = '#68e8ff',
  threshold = 0.27,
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
      // Key light from upper screen-left & camera-front so front faces read cleanly with crisp cel shadows.
      uLightDir: { value: new THREE.Vector3(-0.48, 0.74, 0.56).normalize() },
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
