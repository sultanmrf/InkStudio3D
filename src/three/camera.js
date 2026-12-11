import * as THREE from 'three';

const FRONT_DIRECTION = new THREE.Vector3(0, 0, 1);
const BACK_DIRECTION = new THREE.Vector3(0, 0, -1);
const RESET_DIRECTION = new THREE.Vector3(0.35, 0.12, 1).normalize();

export function createCamera(aspect = 1) {
  const camera = new THREE.PerspectiveCamera(45, Math.max(aspect, 0.1), 0.01, 100);
  camera.position.set(0, 1.5, 4);
  return camera;
}

export function getFitDistance(camera, size, padding = 1.35) {
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(camera.aspect, 0.1));
  const heightDistance = size.y / (2 * Math.tan(verticalFov / 2));
  const widthDistance = size.x / (2 * Math.tan(horizontalFov / 2));

  return Math.max(heightDistance, widthDistance, size.z, 0.5) * padding;
}

export function createCameraPresets(camera, controls, size, center) {
  const target = center.clone();

  function makeView(direction) {
    return {
      target: target.clone(),
      position: target.clone().addScaledVector(direction, getFitDistance(camera, size)),
    };
  }

  function applyView(direction) {
    const view = makeView(direction);

    camera.up.set(0, 1, 0);
    camera.position.copy(view.position);
    controls.target.copy(view.target);
    camera.lookAt(view.target);
    controls.update();
  }

  return {
    target,
    front: () => applyView(FRONT_DIRECTION),
    back: () => applyView(BACK_DIRECTION),
    reset: () => applyView(RESET_DIRECTION),
    getView(view) {
      if (view === 'front') return makeView(FRONT_DIRECTION);
      if (view === 'back') return makeView(BACK_DIRECTION);
      return makeView(RESET_DIRECTION);
    },
  };
}
