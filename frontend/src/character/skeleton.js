import * as THREE from 'three';
import { pose3DToSkeleton } from './rig.js';
import { addSmoothOutlineNormals } from './cel-shader.js';
import { boneNames, parents } from './hierarchy.js';

const down = new THREE.Vector3(0, -1, 0);
const identity = new THREE.Matrix4();

// Cache character-space frames for the inspector and convert to parent-local
// transforms once per simulation pose. Bone matrices never include camera yaw.
export class CharacterSkeleton {
  constructor(root, profile) {
    this.root = root;
    this.bones = {};
    this.positions = {};
    this.rotations = {};
    this.indices = {};
    this.axis = new THREE.Vector3();
    this.inverse = new THREE.Quaternion();
    this.swing = new THREE.Quaternion();
    const ordered = boneNames.map((name, i) => {
      const bone = new THREE.Bone();
      bone.name = name;
      (this.bones[parents[name]] ?? root).add(bone);
      this.positions[name] = new THREE.Vector3();
      this.rotations[name] = new THREE.Quaternion();
      this.indices[name] = i;
      this.bones[name] = bone;
      return bone;
    });
    this.pose(pose3DToSkeleton({ pelvisPos: [0, 0, 0] }, profile));
    root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(ordered);
    this.rest = Object.fromEntries(boneNames.map(id => [id, this.positions[id].clone()]));
  }

  // Transport the upper segment's frame to the lower axis without rolling
  // the crook of the elbow when the hand turns over.
  hinge(upper, pivot, distal) {
    this.axis.subVectors(distal, pivot).normalize().applyQuaternion(this.inverse.copy(upper).invert());
    return this.swing.setFromUnitVectors(down, this.axis).premultiply(upper).normalize();
  }

  pose({ joints: j, orientations: o }) {
    const p = this.positions, q = this.rotations;
    p.pelvis.copy(j.pelvis);
    p.neck.copy(j.chest);
    p.spine.lerpVectors(p.pelvis, p.neck, .26);
    p.chest.lerpVectors(p.pelvis, p.neck, .66);
    p.head.copy(j.head);
    q.pelvis.copy(o.pelvis);
    q.chest.copy(o.chest);
    q.spine.slerpQuaternions(q.pelvis, q.chest, .48);
    q.head.copy(o.head);
    q.neck.slerpQuaternions(q.chest, q.head, .55);

    for (const s of ['left', 'right']) {
      const shoulder = p[s + 'UpperArm'].copy(j[s + 'Shoulder']);
      const elbow = p[s + 'Elbow'].copy(j[s + 'Elbow']);
      const hand = p[s + 'Hand'].copy(j[s + 'Wrist']);
      p[s + 'Clavicle'].lerpVectors(p.neck, shoulder, .23);
      p[s + 'Forearm'].copy(elbow);
      p[s + 'Twist'].lerpVectors(elbow, hand, .54);
      p[s + 'Knuckles'].copy(hand).addScaledVector(this.axis.subVectors(hand, elbow).normalize(), .096);

      const upper = q[s + 'UpperArm'].copy(o[s + 'UpperArm']);
      const wrist = q[s + 'Hand'].copy(o[s + 'Forearm']);
      const lift = this.hinge(q.chest, shoulder, elbow);
      q[s + 'Clavicle'].slerpQuaternions(q.chest, lift, .21);
      const fore = q[s + 'Forearm'].copy(this.hinge(upper, elbow, hand));
      q[s + 'Elbow'].slerpQuaternions(upper, fore, .5);
      q[s + 'Twist'].slerpQuaternions(fore, wrist, .54);
      q[s + 'Knuckles'].copy(wrist);

      p[s + 'Thigh'].copy(j[s + 'Hip']);
      p[s + 'Knee'].copy(j[s + 'Knee']);
      p[s + 'Shin'].copy(j[s + 'Knee']);
      p[s + 'Foot'].copy(j[s + 'Ankle']);
      p[s + 'Toe'].copy(j[s + 'Toe']);
      const thigh = q[s + 'Thigh'].copy(o[s + 'Thigh']);
      const shin = q[s + 'Shin'].copy(o[s + 'Shin']);
      q[s + 'Knee'].slerpQuaternions(thigh, shin, .5);
      q[s + 'Foot'].copy(o[s + 'Foot']);
      q[s + 'Toe'].copy(q[s + 'Foot']);
    }

    for (const name of boneNames) {
      const parent = parents[name], bone = this.bones[name];
      bone.position.copy(p[name]);
      bone.quaternion.copy(q[name]);
      if (parent) {
        this.inverse.copy(q[parent]).invert();
        bone.position.sub(p[parent]).applyQuaternion(this.inverse);
        bone.quaternion.premultiply(this.inverse);
      }
    }
  }

  // Author in bone-local metres. Both passes use the same geometry, bind
  // pose and weights so ink stays registered to the painted surface.
  skin(geometry, material, outline, origin, weights, label = origin) {
    const pos = geometry.attributes.position;
    const indices = new Uint16Array(pos.count * 4);
    const values = new Float32Array(pos.count * 4);
    for (let i = 0; i < pos.count; i++) {
      const influences = weights(pos.getY(i), pos.getX(i), pos.getZ(i));
      let total = 0;
      for (const [k, [id, w]] of influences.entries()) {
        if (k >= 4 || !(id in this.indices) || !(w >= 0)) throw Error('Invalid skin influence on ' + origin);
        indices[i * 4 + k] = this.indices[id];
        values[i * 4 + k] = w;
        total += w;
      }
      if (Math.abs(total - 1) > 1e-5) throw Error('Unnormalized skin weights on ' + origin);
    }
    const offset = this.rest[origin];
    geometry.translate(offset.x, offset.y, offset.z);
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(values, 4));
    addSmoothOutlineNormals(geometry);
    for (const mat of [material, outline]) {
      const mesh = new THREE.SkinnedMesh(geometry, mat);
      mesh.name = label + (mat === outline ? ' ink' : ' skin');
      mesh.bind(this.skeleton, identity);
      mesh.frustumCulled = false;
      this.root.add(mesh);
    }
  }
}
