import * as THREE from 'three';
import { BODY_REGIONS } from '../data/bodyRegions.js';

const HITBOX_COLOR = 0xc9a77c;

function getRootLocalBounds(root) {
  root.updateWorldMatrix(true, true);

  const inverseRoot = root.matrixWorld.clone().invert();
  const relativeMatrix = new THREE.Matrix4();
  const bounds = new THREE.Box3();

  root.traverse((child) => {
    if (!child.isMesh || child.userData.isRegionHitbox) return;

    if (!child.geometry.boundingBox) {
      child.geometry.computeBoundingBox();
    }

    relativeMatrix.multiplyMatrices(inverseRoot, child.matrixWorld);
    const childBounds = child.geometry.boundingBox.clone().applyMatrix4(relativeMatrix);
    bounds.union(childBounds);
  });

  return bounds;
}

export function createRegionSelection({ camera, canvas, modelRoot, onTap }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const localBounds = getRootLocalBounds(modelRoot);

  if (localBounds.isEmpty()) {
    throw new Error('Cannot create body region hitboxes for a model without geometry.');
  }

  const localSize = localBounds.getSize(new THREE.Vector3());
  const localCenter = localBounds.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  const hitboxes = new Map();
  const pickableMeshes = [];

  group.name = 'Body Region Hitboxes';
  modelRoot.add(group);

  let selectedId = null;
  let debugEnabled = false;
  let pointerStart = null;
  let activePointerCount = 0;

  BODY_REGIONS.forEach((region) => {
    const center = new THREE.Vector3(
      localCenter.x + region.hitbox.center[0] * localSize.x,
      localBounds.min.y + region.hitbox.center[1] * localSize.y,
      localCenter.z + region.hitbox.center[2] * localSize.z,
    );
    const size = new THREE.Vector3(
      region.hitbox.size[0] * localSize.x,
      region.hitbox.size[1] * localSize.y,
      region.hitbox.size[2] * localSize.z,
    );
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    geometry.computeBoundingBox();

    const material = new THREE.MeshBasicMaterial({
      color: HITBOX_COLOR,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `Region: ${region.label}`;
    mesh.position.copy(center);
    mesh.renderOrder = 10;
    mesh.userData.isRegionHitbox = true;
    mesh.userData.regionId = region.id;
    mesh.userData.region = region;

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({
        color: HITBOX_COLOR,
        transparent: true,
        opacity: 0,
        depthTest: false,
      }),
    );
    edges.scale.setScalar(1.012);
    edges.visible = false;
    edges.renderOrder = 11;
    mesh.userData.edges = edges;
    mesh.add(edges);

    group.add(mesh);
    hitboxes.set(region.id, mesh);
    pickableMeshes.push(mesh);
  });

  function applyVisuals() {
    hitboxes.forEach((mesh, id) => {
      const isSelected = id === selectedId;
      const edges = mesh.userData.edges;

      mesh.material.colorWrite = isSelected || debugEnabled;
      mesh.material.opacity = isSelected ? 0.07 : debugEnabled ? 0.025 : 0;
      mesh.material.depthTest = !isSelected;
      edges.visible = isSelected || debugEnabled;
      edges.material.opacity = isSelected ? 0.88 : debugEnabled ? 0.42 : 0;
    });
  }

  function select(id) {
    const mesh = hitboxes.get(id);
    if (!mesh) return null;

    selectedId = id;
    applyVisuals();
    return mesh.userData.region;
  }

  function clear() {
    selectedId = null;
    applyVisuals();
  }

  function getSelected() {
    return selectedId ? hitboxes.get(selectedId).userData.region : null;
  }

  function getBounds(id) {
    const mesh = hitboxes.get(id);
    if (!mesh) return null;

    modelRoot.updateWorldMatrix(true, true);
    const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    return {
      center: box.getCenter(new THREE.Vector3()),
      size: box.getSize(new THREE.Vector3()),
    };
  }

  function getIntersections(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return [];

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    return raycaster.intersectObjects(pickableMeshes, false);
  }

  function pick(event) {
    const intersections = getIntersections(event);
    if (intersections.length === 0) return null;

    const mesh = intersections[0].object;
    return select(mesh.userData.regionId);
  }

  function pickHitAt(pointerEvent) {
    const hits = getIntersections(pointerEvent);
    if (hits.length === 0) return null;
    return hits[0];
  }

  function handlePointerDown(event) {
    activePointerCount += 1;
    if (activePointerCount !== 1 || !event.isPrimary) return;

    pointerStart = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
    };
  }

  function handlePointerUp(event) {
    activePointerCount = Math.max(0, activePointerCount - 1);

    if (!pointerStart || event.pointerId !== pointerStart.id || activePointerCount > 0) {
      pointerStart = null;
      return;
    }

    const distance = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y);
    const duration = performance.now() - pointerStart.time;
    pointerStart = null;

    if (distance <= 7 && duration <= 600) {
      if (onTap) onTap(event);
      else pick(event);
    }
  }

  function handlePointerCancel() {
    activePointerCount = Math.max(0, activePointerCount - 1);
    pointerStart = null;
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerCancel);

  return {
    select,
    clear,
    getSelected,
    getBounds,
    getModelBounds: () => localBounds.clone(),
    pickAt: pick,
    pickHitAt,
    getIntersectionsAt(event) {
      return getIntersections(event).map((intersection) => ({
        id: intersection.object.userData.regionId,
        distance: intersection.distance,
      }));
    },
    setDebug(enabled) {
      debugEnabled = enabled;
      applyVisuals();
    },
    update(elapsedTime) {
      if (!selectedId) return;

      const mesh = hitboxes.get(selectedId);
      const pulse = Math.sin(elapsedTime * 4) * 0.12;
      mesh.userData.edges.material.opacity = 0.82 + pulse;
      if (debugEnabled) mesh.material.opacity = 0.07 + pulse * 0.16;
    },
  };
}
