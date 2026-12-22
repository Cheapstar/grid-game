import * as THREE from 'three';
import { bindWorkerPaint, loadWorkerPaint } from '../characters/worker/paint.js';
import { bindStaffPaint } from '../characters/staff-paint.js';
import { Humanoid3D } from './humanoid3d.js';
import { RigOverlay3D } from './rig-overlay.js';
import { STAGE_DEPTH } from './rig.js';
import { dress } from './dress.js';
import { releaseModel } from './dispose.js';
import { project, modelScale, pitch, px } from '../game.js';
import { ellipse } from '../effects.js';

export async function createActors(scene, renderer, sprite) {
  const workerPaint = await loadWorkerPaint();
  const charScene = new THREE.Scene();
  const charCamera = new THREE.OrthographicCamera(-2.25, 2.25, 2.9, -0.85, 0.1, 30);
  function tilt(angle) {
    charCamera.position.set(STAGE_DEPTH.x * Math.cos(angle) * 10,
      Math.sin(angle) * 10, STAGE_DEPTH.z * Math.cos(angle) * 10);
    charCamera.lookAt(0, 0, 0);
    charCamera.updateMatrixWorld();
  }
  tilt(pitch);

  const charRT = new THREE.WebGLRenderTarget(720, 600, {
    // Filter fine ink and facial features as the camera pulls back.
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    samples: renderer.capabilities.isWebGL2 ? 2 : 0,
  });
  charRT.texture.colorSpace = THREE.SRGBColorSpace;

  const charWidthPx = 4.5 * px;  // 360 px
  const charHeightPx = 3.75 * px; // 300 px
  const charBaselinePx = 2.9 * px; // 232 px
  const workerMesh = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: charRT.texture, transparent: true, depthTest: false, depthWrite: false }),
  );
  workerMesh.scale.set(charWidthPx, charHeightPx, 1);
  workerMesh.center.set(0.5, 1 - charBaselinePx / charHeightPx);
  const rivalRT = charRT.clone();
  const rivalMesh = workerMesh.clone();
  rivalMesh.material = workerMesh.material.clone();
  rivalMesh.material.map = rivalRT.texture;
  scene.add(workerMesh, rivalMesh);
  let opponent;

  // GPU wet-tile reflection sampling the live 3D character texture directly.
  const reflectionUniforms = {
    uTex: { value: charRT.texture },
    uTime: { value: 0 },
    uAlpha: { value: 0.24 },
  };
  const reflectionMat = new THREE.ShaderMaterial({
    uniforms: reflectionUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uTex;
      uniform float uTime, uAlpha;
      varying vec2 vUv;
      void main() {
        float yFromFoot = 1.0 - vUv.y;
        float srcY = mix(68.0 / 300.0, 290.0 / 300.0, yFromFoot);
        float ripple = sin(yFromFoot * 52.0 + uTime * 4.5) * (0.004 + yFromFoot * 0.012);
        vec4 c = texture2D(uTex, vec2(vUv.x + ripple, srcY));
        float fade = (1.0 - smoothstep(0.15, 0.95, yFromFoot)) * uAlpha;
        gl_FragColor = vec4(c.rgb * 0.85, c.a * fade);
      }`,
  });
  const reflectionMesh = new THREE.Mesh(new THREE.PlaneGeometry(charWidthPx, charHeightPx * 0.62), reflectionMat);
  const rivalReflection = new THREE.Mesh(reflectionMesh.geometry, new THREE.ShaderMaterial({
    uniforms: { uTex: { value: rivalRT.texture }, uTime: { value: 0 }, uAlpha: { value: 0 } },
    vertexShader: reflectionMat.vertexShader, fragmentShader: reflectionMat.fragmentShader,
    transparent: true, depthTest: false, depthWrite: false,
  }));
  scene.add(reflectionMesh, rivalReflection);

  function reflect(mesh, floor, height, game) {
    mesh.visible = height < 90;
    if (!mesh.visible) return;
    mesh.position.set(floor.x, -floor.y - charHeightPx * .31 - height * .3, 0);
    mesh.renderOrder = floor.y - .1;
    mesh.material.uniforms.uTime.value = game.time;
    mesh.material.uniforms.uAlpha.value = (game.indoor ? .14 : .24) * (1 - height / 90);
  }

  let currentCharId = null;
  let humanoid = null;
  const rigOverlay = new RigOverlay3D();
  charScene.add(rigOverlay.group);

  let lastTime = -1;
  let lastRigVisible = false;
  const extras=[];
  function drawExtras(game){
    for(let i=2;i<Math.max(game.fighters.length,extras.length+2);i++){
      const f=game.fighters[i];
      let entry=extras[i-2];
      if(!entry){
        const rt=new THREE.WebGLRenderTarget(432,360);
        rt.texture.colorSpace=THREE.SRGBColorSpace;
        const mesh=workerMesh.clone();
        mesh.material=workerMesh.material.clone();
        mesh.material.map=rt.texture;
        scene.add(mesh);
        entry=extras[i-2]={rt,mesh,shade:sprite(scene,114,44,22,1)};
        entry.shade.draw(c=>ellipse(c,0,0,48,13,'#01070991'));
      }
      entry.mesh.visible=entry.shade.mesh.visible=!!f && (!f.respawn || f.ragdoll) && !f.absent;
      if(entry.id!==f?.character.id){
        releaseModel(entry.model, workerPaint);
        entry.id=f?.character.id;
        entry.model=null;
        if(f){
          const {character}=f;
          const model=entry.model=new Humanoid3D(character.profile);
          model.root.visible=false;
          model.root.scale.setScalar(modelScale);
          charScene.add(model.root);
          if(character.id==='worker')bindWorkerPaint(model,character.profile,workerPaint);
          else new THREE.TextureLoader().load(character.portrait.sheet,tex=>{
            if(model!==entry.model)return tex.dispose();
            tex.colorSpace=THREE.SRGBColorSpace;
            bindStaffPaint(model,character.id,tex);
          });
        }
      }
      if(!entry.mesh.visible)continue;
      const p=project(f.pos);
      const floor=project({...f.pos,y:0});
      entry.shade.place(floor,floor.y-.1);
      entry.mesh.position.set(p.x,-p.y,0);
      entry.mesh.renderOrder=floor.y+.11;
      const model=entry.model;
      model.root.rotation.y=f.displayYaw;
      model.applyPose(f.skeleton);
      dress(model,f);
      model.root.visible=true;
      renderer.setRenderTarget(entry.rt);
      renderer.clear();
      renderer.render(charScene,charCamera);
      model.root.visible=false;
    }
  }
  function ensureCharacter(character, second = false) {
    if (second ? opponent?.id === character.id : currentCharId === character.id) return;
    let model = second ? opponent?.model : humanoid;
    releaseModel(model, workerPaint);
    model = new Humanoid3D(character.profile);
    if (character.id === 'worker') bindWorkerPaint(model, character.profile, workerPaint);
    else if (character.portrait) {
      // Keep procedural cloth visible while the selected sheet decodes.
      const selected = model;
      new THREE.TextureLoader().load(character.portrait.sheet, texture => {
        if (selected !== (second ? opponent?.model : humanoid)) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        bindStaffPaint(model, character.id, texture);
        lastTime = -1;
      });
    }
    charScene.add(model.root);
    if (second) {
      opponent = { id: character.id, model };
      model.root.visible = false;
      return;
    }
    humanoid = model;
    currentCharId = character.id;
    lastTime = -1;
  }


  function draw(game, showRig, priority) {
    ensureCharacter(game.character);
    ensureCharacter(game.rival.character, true);
    const p = project(game.pos);
    const groundPos = project({...game.pos,y:0});
    const under = Math.max(0,groundPos.y-p.y);
    const f = game.rival;
    const {model} = opponent;
    const floor = project({...f.pos,y:0});
    const rival = project(f.pos);
    reflect(rivalReflection, floor, Math.max(0, floor.y - rival.y), game);
    rivalMesh.position.set(rival.x,-rival.y,0);
    rivalMesh.renderOrder = floor.y + (f.move?.power ? .14 : .08);
    model.root.rotation.y = f.displayYaw;
    model.root.scale.setScalar(modelScale);
    model.applyPose(f.skeleton);
    dress(model,f);
    humanoid.root.visible = false;
    const overlay = rigOverlay.group.visible;
    rigOverlay.group.visible = false;
    model.root.visible = true;
    renderer.setRenderTarget(rivalRT);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(charScene, charCamera);
    model.root.visible=false;
    drawExtras(game);
    renderer.setRenderTarget(null);
    renderer.setClearColor('#02090d', 1);
    model.root.visible = false;
    humanoid.root.visible = true;
    rigOverlay.group.visible = overlay;
    workerMesh.position.set(p.x, -p.y, 0);
    workerMesh.renderOrder = priority + 0.1;

    if (lastTime !== game.time || game.time === 0 || lastRigVisible !== showRig) {
      const squash = Math.sin(game.landing * Math.PI) * 0.055;
      humanoid.root.rotation.y = game.displayYaw;
      humanoid.root.scale.set(modelScale * (1 + squash * 0.35), modelScale * (1 - squash), modelScale * (1 + squash * 0.35));
      humanoid.applyPose(game.skeleton);
      dress(humanoid,game);

      rigOverlay.group.rotation.y = game.displayYaw;
      rigOverlay.group.scale.copy(humanoid.root.scale);
      rigOverlay.update(humanoid.rig.positions, {
        visible: showRig,
        ragdoll: game.ragdoll,
        recovering: game.recovering,
      });

      const prevTarget = renderer.getRenderTarget();
      const prevAlpha = renderer.getClearAlpha();
      renderer.setRenderTarget(charRT);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(charScene, charCamera);
      renderer.setRenderTarget(prevTarget);
      renderer.setClearColor('#02090d', prevAlpha);

      lastTime = game.time;
      lastRigVisible = showRig;
    }

    reflect(reflectionMesh, groundPos, under, game);

    return [workerMesh, rivalMesh, ...extras.map(e=>e.mesh)];
  }
  function finish() {
    reflectionMesh.visible &&= workerMesh.visible;
    rivalReflection.visible &&= rivalMesh.visible;
    for (const e of extras) e.shade.mesh.visible &&= e.mesh.visible;
  }
  return {draw, finish, roots:[charScene], stats:()=>({backend:'live'})};
}
