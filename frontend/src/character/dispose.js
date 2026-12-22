export function releaseModel(model, sharedTexture) {
  if (!model) return;
  model.root.removeFromParent();
  const resources = new Set([model.rig.skeleton]);
  model.root.traverse(part => {
    if (!part.isMesh) return;
    resources.add(part.geometry);
    resources.add(part.material);
    for (const {value} of Object.values(part.material.uniforms ?? {})) {
      if (value?.isTexture && value !== sharedTexture) resources.add(value);
    }
    if (part.material.map) resources.add(part.material.map);
  });
  for (const resource of resources) resource.dispose();
}
