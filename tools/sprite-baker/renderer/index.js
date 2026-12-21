import * as THREE from 'three';
import { characters } from '../../../src/characters/index.js';
import { withKit } from '../../../src/characters/kits.js';
import { bindWorkerPaint, loadWorkerPaint } from '../../../src/characters/worker/paint.js';
import { bindStaffPaint } from '../../../src/characters/staff-paint.js';
import { Humanoid3D } from '../../../src/character/humanoid3d.js';
import { CharacterAnimator } from '../../../src/character/animator.js';
import { dress } from '../../../src/character/dress.js';
import { releaseModel } from '../../../src/character/dispose.js';
import { yawFor } from '../../../src/sprites/animation.js';
import { pitch } from '../../../src/sprites/camera.js';
import { animations, poseAt, sockets } from '../metadata/index.js';
import { trim } from './trim.js';

const renderer = new THREE.WebGLRenderer({alpha:true});
renderer.setClearColor(0,0);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-2.25,2.25,3,-1.5,.1,30);
const depth = 10 * Math.cos(pitch) * Math.SQRT1_2;
camera.position.set(depth,10*Math.sin(pitch),depth);
camera.lookAt(0,0,0);
camera.updateMatrixWorld();
let model, character, animator, clips, target, data;

function release() {
  releaseModel(model);
  model = character = animator = clips = null;
  target?.dispose();
  target = data = null;
  renderer.renderLists.dispose();
}

async function select({id, resolution}) {
  release();
  character = withKit(characters[id]);
  clips = animations(character);
  model = new Humanoid3D(character.profile);
  animator = new CharacterAnimator(character.profile, character.clips);
  if (id === 'worker') bindWorkerPaint(model, character.profile, await loadWorkerPaint());
  else {
    const texture = await new THREE.TextureLoader().loadAsync(character.portrait.sheet);
    texture.colorSpace = THREE.SRGBColorSpace;
    bindStaffPaint(model,id,texture);
  }
  scene.add(model.root);
  // The guard occupies about 1.5 model metres. Overscan the limbs and prop.
  const size = resolution*3;
  target = new THREE.WebGLRenderTarget(size,size,{samples:2});
  target.texture.colorSpace = THREE.SRGBColorSpace;
  data = new Uint8Array(size*size*4);
}

function render({id,t,facing,variant}) {
  const pose = poseAt(animator,id,clips[id],t);
  model.root.rotation.y = yawFor(facing);
  model.applyPose(pose);
  const equipped = character.equipment==='backpack' ? variant : !variant;
  dress(model,{character, gear:{state:equipped ? 'equipped' : 'removed'}});
  renderer.setRenderTarget(target);
  renderer.render(scene,camera);
  renderer.setRenderTarget(null);
  const size = target.width;
  renderer.readRenderTargetPixels(target,0,0,size,size,data);
  const {bytes,...crop} = trim(data,size,size);
  const project = ({x,y,z}) => {
    const p = new THREE.Vector3(x,y,z).applyMatrix4(model.root.matrixWorld).project(camera);
    return [(1+p.x)*size/2,(1-p.y)*size/2];
  };
  let binary = '';
  for (let i=0; i<bytes.length; i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192));
  return {crop, sockets:sockets(pose.joints,project), rgba:btoa(binary)};
}

window.baker = {select, render, release, dispose() {
  release();
  renderer.dispose();
  renderer.forceContextLoss();
}};
