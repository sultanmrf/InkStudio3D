import * as THREE from 'three';
import { getFitDistance } from './camera.js';

const VIEW_DIRECTIONS = {
  front: new THREE.Vector3(0, 0.08, 1).normalize(),
  back: new THREE.Vector3(0, 0.08, -1).normalize(),
  left: new THREE.Vector3(1, 0.08, 0.22).normalize(),
  right: new THREE.Vector3(-1, 0.08, 0.22).normalize(),
};

export function createCameraFocus({ camera, controls, modelSize, cameraPresets }) {
  const desiredPosition = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const direction = new THREE.Vector3();

  let active = false;

  function start(position, target) {
    desiredPosition.copy(position);
    desiredTarget.copy(target);
    active = true;
  }

  function focusRegion(region, bounds) {
    if (!region || !bounds) return;

    const fullDistance = getFitDistance(camera, modelSize);
    const extent = Math.max(bounds.size.x, bounds.size.y, bounds.size.z);
    const scale = region.focus?.distanceScale ?? 1;
    const minimum = Math.max(controls.minDistance * 1.05, fullDistance * 0.32);
    const distance = THREE.MathUtils.clamp(
      extent * 3.4 * scale,
      minimum,
      fullDistance * 0.72,
    );

    direction.copy(VIEW_DIRECTIONS[region.view] || VIEW_DIRECTIONS.front);
    direction.y += region.focus?.elevation ?? 0;
    direction.normalize();

    desiredTarget.copy(bounds.center);
    desiredPosition.copy(bounds.center).addScaledVector(direction, distance);
    active = true;
  }

  function reset() {
    const view = cameraPresets?.getView?.('reset');
    if (!view) return;

    start(view.position, view.target);
  }

  function update(delta) {
    if (!active) return;

    const t = 1 - Math.exp(-6.5 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPosition, t);
    controls.target.lerp(desiredTarget, t);

    if (
      camera.position.distanceToSquared(desiredPosition) < 0.0004
      && controls.target.distanceToSquared(desiredTarget) < 0.0004
    ) {
      camera.position.copy(desiredPosition);
      controls.target.copy(desiredTarget);
      active = false;
    }
  }

  return {
    focusRegion,
    reset,
    cancel() {
      active = false;
    },
    update,
    isActive() {
      return active;
    },
  };
}
