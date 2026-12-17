import * as THREE from 'three';
import { RIG_BONES, RIG_JOINTS } from './rig.js';

const END_EFFECTORS = new Set(['head', 'leftWrist', 'rightWrist', 'leftToe', 'rightToe']);

// Renders the 17-joint / 16-bone canonical 3D skeleton directly in 3D space
// when the Rig inspector (V) is toggled on.
export class RigOverlay3D {
  constructor() {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.joints = {};
    this.bones = {};

    const sphereGeo = new THREE.SphereGeometry(0.028, 10, 8);
    const rootGeo = new THREE.OctahedronGeometry(0.044, 0);
    const endGeo = new THREE.SphereGeometry(0.022, 8, 6);

    for (const id of RIG_JOINTS) {
      const mat = new THREE.MeshBasicMaterial({
        color: id === 'pelvis' ? '#ffe084' : END_EFFECTORS.has(id) ? '#fff9e9' : '#88edff',
        depthTest: false,
      });
      const mesh = new THREE.Mesh(
        id === 'pelvis' ? rootGeo : END_EFFECTORS.has(id) ? endGeo : sphereGeo,
        mat,
      );
      mesh.renderOrder = 200;
      this.joints[id] = mesh;
      this.group.add(mesh);
    }

    const lineGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 6);
    for (const bone of RIG_BONES) {
      const mat = new THREE.MeshBasicMaterial({
        color: bone.structural ? '#4ab5c7' : '#88edff',
        transparent: bone.structural,
        opacity: bone.structural ? 0.65 : 0.95,
        depthTest: false,
      });
      const mesh = new THREE.Mesh(lineGeo, mat);
      mesh.renderOrder = 199;
      this.bones[bone.id] = { mesh, bone, mat };
      this.group.add(mesh);
    }
  }

  update(pose, { visible = false, ragdoll = false, recovering = false } = {}) {
    this.group.visible = visible && !!pose?.joints;
    if (!this.group.visible) return;

    const mainColor = recovering ? '#a4eb70' : ragdoll ? '#ff9154' : '#88edff';
    const structColor = recovering ? '#75c452' : ragdoll ? '#d46b42' : '#4ab5c7';

    for (const id of RIG_JOINTS) {
      const p = pose.joints[id];
      const mesh = this.joints[id];
      if (!p || !mesh) continue;
      mesh.position.set(p.x, p.y, p.z);
      if (id === 'pelvis') {
        mesh.material.color.set(ragdoll ? '#ff6039' : '#ffe084');
      } else if (!END_EFFECTORS.has(id)) {
        mesh.material.color.set(mainColor);
      }
    }

    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    for (const { mesh, bone, mat } of Object.values(this.bones)) {
      const a = pose.joints[bone.from];
      const b = pose.joints[bone.to];
      if (!a || !b) continue;
      dir.set(b.x - a.x, b.y - a.y, b.z - a.z);
      const len = dir.length();
      if (len < 1e-4) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5);
      mesh.scale.set(bone.structural ? 0.65 : 1, len, bone.structural ? 0.65 : 1);
      mesh.quaternion.setFromUnitVectors(up, dir.divideScalar(len));
      mat.color.set(bone.structural ? structColor : mainColor);
    }
  }
}
