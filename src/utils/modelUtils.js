import * as THREE from 'three';

export function normalizeModel(root, { targetHeight = 2.1 } = {}) {
  root.updateWorldMatrix(true, true);

  const initialBounds = new THREE.Box3().setFromObject(root);
  if (initialBounds.isEmpty()) {
    throw new Error('The loaded model has no visible geometry.');
  }

  const initialSize = initialBounds.getSize(new THREE.Vector3());
  if (!Number.isFinite(initialSize.y) || initialSize.y <= 0) {
    throw new Error('The loaded model has no usable height.');
  }

  root.scale.multiplyScalar(targetHeight / initialSize.y);
  root.updateWorldMatrix(true, true);

  const scaledBounds = new THREE.Box3().setFromObject(root);
  const scaledCenter = scaledBounds.getCenter(new THREE.Vector3());

  root.position.x -= scaledCenter.x;
  root.position.y -= scaledBounds.min.y;
  root.position.z -= scaledCenter.z;
  root.updateWorldMatrix(true, true);

  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  const bounds = new THREE.Box3().setFromObject(root);

  return {
    object: root,
    bounds,
    center: bounds.getCenter(new THREE.Vector3()),
    size: bounds.getSize(new THREE.Vector3()),
  };
}
