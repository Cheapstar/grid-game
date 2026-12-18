// Parent first, with named attachment points. The two bones at each hinge
// share a pivot but have different frames for bending and preserving volume.
const parents = { pelvis: null, spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck' };
for (const side of ['left', 'right']) {
  for (const [parent, chain] of [
    ['chest', ['Clavicle', 'UpperArm', 'Elbow', 'Forearm', 'Twist', 'Hand', 'Knuckles']],
    ['pelvis', ['Thigh', 'Knee', 'Shin', 'Foot', 'Toe']],
  ]) {
    chain.forEach((name, i) => { parents[side + name] = i ? side + chain[i - 1] : parent; });
  }
}
export { parents };
Object.freeze(parents);
export const boneNames = Object.freeze(Object.keys(parents));
// Overlapping elbow and knee pivots get one marker apiece.
export const jointNames = boneNames.filter(id => !/(Forearm|Shin)$/.test(id));
export const connections = jointNames.slice(1).map(to => ({
  from: parents[to], to, id: to, structural: /Clavicle|Twist|spine/.test(to),
}));

