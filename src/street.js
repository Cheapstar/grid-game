import * as THREE from 'three';
import streetUrl from './alley.png';

// The backdrop is painted in the same orthographic projection as the collision map.
// Only the lit pavement ripples. Windows, lettering and the curb stay still.
export async function street(scene) {
  const texture = await new THREE.TextureLoader().loadAsync(streetUrl);
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const uniforms = {
    plate: { value: texture },
    clock: { value: 0 },
    windup: { value: 0 },
    flash: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthWrite: false,
    vertexShader: `
      varying vec2 coords;
      void main() {
        coords = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D plate;
      uniform float clock, flash, windup;
      varying vec2 coords;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(34.1, 91.7))) * 365.86);
      }
      float pool(vec2 p, vec2 center, vec2 spread){
        vec2 d = (p - center) / spread;
        return exp(-dot(d,d));
      }
      void main() {
        vec2 p = vec2(coords.x, 1.-coords.y)*vec2(1672.,941.);
        vec2 uv = clamp(coords, vec2(.011,.001),vec2(.989,.999));
        float wet = smoothstep(0.,45.,p.y-min(.58*p.x-70.,-.93*p.x+1660.));
        // Exclude the stall, sign, lanterns, and painted girders from the water.
        wet *= 1.-smoothstep(0.,.75,pool(p,vec2(491.,308.),vec2(124.,102.)));
        wet *= 1.-smoothstep(.01,.6,pool(p,vec2(1115.,442.),vec2(43.,66.)));
        wet *= smoothstep(0.,55.,abs(p.y+.58*p.x-700.)) + smoothstep(574.,701.,p.x);
        wet = min(wet,1.)*smoothstep(240.,325.,p.y);
        float f = hash(floor(vec2(p.x*.04,p.y*.68)));
        float flicker = sin(3.*clock+f*27.+p.y*.8);
        uv.x += wet*(.0003*flicker+.00019*sin(clock*4.+p.y*1.8));
        vec3 col = texture2D(plate,uv).rgb;
        col *= 1.+wet*.11*flicker;
        float light = .31 + .08*sin(clock*1.7) + .06*sin(clock*5.2);
        col += vec3(1.,.31,.05)*light*(
           pool(p,vec2(539.,387.),vec2(46.,44.))+
           pool(p,vec2(428.,447.),vec2(47.,41.))+
           pool(p,vec2(307.,517.),vec2(63.,55.))+
           pool(p,vec2(622.,81.),vec2(52.,116.))*.43);
        col += vec3(.98,.22,.58)*(.19+.06*sin(5.*clock))*pool(p,vec2(805.,232.),vec2(54.,30.));
        // Fleeting rings of water, stable in street space while the camera pans.
        vec2 cell = p / vec2(65.,31.);
        float seed = hash(floor(cell));
        float t = fract(clock*(.44+seed*.62)+seed*21.);
        float radius = length(fract(cell)-.3-.43*vec2(seed,fract(seed*32.)));
        col += vec3(.58,.9,.99)*wet*(1.-smoothstep(.0,.026,abs(radius-t*.24)))
             * (1.-t)*.19 * step(.47,seed);
        col *= 1.-windup*.39;
        col += vec3(1.,.72,.27)*flash*.10;
        col *= smoothstep(-.035,.02,coords.y);
        gl_FragColor = vec4(col,1.);
      }`
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1672, 1040), material);
  // Extend the bottom into the dark HUD gradient for movement at the south curb.
  const uv = wall.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    if (uv.getY(i) === 0) uv.setY(i, 1 - 1040 / 941);
  }
  wall.position.set(836, -520, -1);
  scene.add(wall);

  const count = 640;
  const lines = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
  lines.setAttribute('position', positions);
  const colors = new THREE.BufferAttribute(new Float32Array(count * 6), 3);
  lines.setAttribute('color', colors);
  const drops = Array.from({ length: count }, (_, i) => {
    const size = Math.random();
    colors.setXYZ(i * 2, .05, .13, .18);
    colors.setXYZ(i * 2 + 1, .64, .85, .94);
    return { x: Math.random()*1772, y: Math.random()*1070, size };
  });
  const rain = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: .24, depthTest: false, blending: THREE.AdditiveBlending,
  }));
  rain.frustumCulled = false;
  rain.renderOrder = 3000;
  scene.add(rain);

  return (game, windup) => {
    const time = game.time;
    uniforms.clock.value = time;
    uniforms.windup.value = windup;
    uniforms.flash.value = Math.max(0, (game.hit - .93) / .07);
    drops.forEach(({x, y, size}, i) => {
      const line = 6 + size * size * 20;
      const v = (y + time * (465 + size * 505)) % 1070;
      const u = x - v * .079;
      positions.setXYZ(i*2, u, -v, 1);
      positions.setXYZ(i*2+1, u - line * .079, -v - line, 1);
    });
    positions.needsUpdate = true;
  };
}
