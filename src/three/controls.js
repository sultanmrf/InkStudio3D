import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getFitDistance } from './camera.js';

export function createControls(camera, domElement, target = new THREE.Vector3()) {
  const controls = new OrbitControls(camera, domElement);

  controls.target.copy(target);
  controls.enableRotate = true;
  controls.enableZoom = true;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.85;
  controls.minPolarAngle = THREE.MathUtils.degToRad(15);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(165);
  controls.minDistance = 1;
  controls.maxDistance = 12;
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.ROTATE,
  };
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_ROTATE,
  };
  controls.update();

  return controls;
}

export function configureControlsForModel(camera, controls, size, center) {
  const distance = getFitDistance(camera, size);

  controls.target.copy(center);
  controls.minDistance = distance * 0.4;
  controls.maxDistance = distance * 3.5;
  controls.update();
}

export function zoomCamera(camera, controls, factor) {
  const offset = camera.position.clone().sub(controls.target);
  const distance = THREE.MathUtils.clamp(
    offset.length() * factor,
    controls.minDistance,
    controls.maxDistance,
  );

  camera.position.copy(controls.target).add(offset.setLength(distance));
  controls.update();
}
