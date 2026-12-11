import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { BODY_REGIONS } from '../data/bodyRegions.js';

export const TATTOO_MOVE_STEP = 0.045;
export const TATTOO_ROTATE_STEP = Math.PI / 12;
export const TATTOO_SCALE_IN = 1.12;
export const TATTOO_SCALE_OUT = 0.89;

const SELECTED_COLOR = 0xffe0b8;
const NORMAL_COLOR = 0xffffff;

const VIEW_DIRECTIONS = {
  front: new THREE.Vector3(0, 0, 1),
  back: new THREE.Vector3(0, 0, -1),
  left: new THREE.Vector3(1, 0, 0),
  right: new THREE.Vector3(-1, 0, 0),
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getNormal(intersection) {
  return intersection.face.normal.clone().transformDirection(intersection.object.matrixWorld).normalize();
}

function makeBox(bounds) {
  return new THREE.Box3().setFromCenterAndSize(bounds.center, bounds.size);
}

export function createTattooManager({ camera, canvas, modelRoot, bodyMeshes, modelBounds, getRegionBounds }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const textureLoader = new THREE.TextureLoader();
  const textureCache = new Map();
  const textureUsage = new Map();
  const decals = new Map();
  const pickableMeshes = [];
  const group = new THREE.Group();

  group.name = 'Placed Tattoos';
  modelRoot.add(group);

  const modelSize = modelBounds.getSize(new THREE.Vector3());
  const modelCenter = modelBounds.getCenter(new THREE.Vector3());
  const rayOffset = Math.max(modelSize.x, modelSize.y, modelSize.z) * 3;
  let counter = 0;
  let selectedId = null;
  let previewMode = false;
  let selectionBeforePreview = null;

  function loadTexture(design) {
    if (textureCache.has(design.id)) {
      return Promise.resolve(textureCache.get(design.id));
    }

    return new Promise((resolve, reject) => {
      textureLoader.load(
        design.image,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.needsUpdate = true;
          textureCache.set(design.id, texture);
          textureUsage.set(design.id, 0);
          resolve(texture);
        },
        undefined,
        () => reject(new Error(`Cannot load tattoo image: ${design.image}`)),
      );
    });
  }

  function boundsFromBox(box) {
    return {
      center: box.getCenter(new THREE.Vector3()),
      size: box.getSize(new THREE.Vector3()),
    };
  }

  function placementBounds(regionId) {
    const region = BODY_REGIONS.find((item) => item.id === regionId);
    if (!region) return null;

    modelRoot.updateWorldMatrix(true, true);
    if (!region.placement) return getRegionBounds(regionId);

    const placement = region.placement;
    const center = new THREE.Vector3(
      modelCenter.x + placement.center[0] * modelSize.x,
      modelBounds.min.y + placement.center[1] * modelSize.y,
      modelCenter.z + placement.center[2] * modelSize.z,
    );
    const size = new THREE.Vector3(
      placement.size[0] * modelSize.x,
      placement.size[1] * modelSize.y,
      placement.size[2] * modelSize.z,
    );
    const box = new THREE.Box3().setFromCenterAndSize(center, size);
    return boundsFromBox(box.applyMatrix4(modelRoot.matrixWorld));
  }

  function traceSurface(origin, direction, bounds, normalHint, padding = 0.06) {
    modelRoot.updateWorldMatrix(true, true);
    raycaster.set(origin, direction);

    const box = makeBox(bounds).expandByScalar(padding);
    const intersections = raycaster.intersectObjects(bodyMeshes, false);

    for (const intersection of intersections) {
      if (!intersection.face || !box.containsPoint(intersection.point)) continue;

      const normal = getNormal(intersection);
      if (normal.dot(direction) > -0.06) continue;
      if (normalHint && normal.dot(normalHint) < 0.18) continue;

      return { intersection, normal };
    }

    return null;
  }

  function tangentsForView(view) {
    if (view === 'left' || view === 'right') {
      return {
        horizontal: new THREE.Vector3(0, 0, 1),
        vertical: new THREE.Vector3(0, 1, 0),
      };
    }
    return {
      horizontal: new THREE.Vector3(1, 0, 0),
      vertical: new THREE.Vector3(0, 1, 0),
    };
  }

  function findRegionSurface(regionId) {
    const region = BODY_REGIONS.find((item) => item.id === regionId);
    const bounds = placementBounds(regionId);
    if (!region || !bounds) return null;

    const hint = VIEW_DIRECTIONS[region.view] || VIEW_DIRECTIONS.front;
    const tangents = tangentsForView(region.view);
    const horizontalSize = Math.abs(tangents.horizontal.x) > 0 ? bounds.size.x : bounds.size.z;
    const fractions = [0, -0.35, 0.35, -0.7, 0.7];
    let best = null;
    let bestDistance = Infinity;

    for (const padding of [0.05, 0.12]) {
      for (const horizontal of fractions) {
        for (const vertical of fractions) {
          const target = bounds.center.clone()
            .addScaledVector(tangents.horizontal, horizontalSize * horizontal)
            .addScaledVector(tangents.vertical, bounds.size.y * vertical);
          const origin = target.clone().addScaledVector(hint, rayOffset);
          const surface = traceSurface(origin, hint.clone().negate(), bounds, hint, padding);
          if (!surface) continue;

          const distance = surface.intersection.point.distanceTo(bounds.center);
          if (distance < bestDistance) {
            best = surface;
            bestDistance = distance;
          }
        }
      }
      if (best) break;
    }

    return best;
  }

  function orientationFor(position, normal, roll) {
    const helper = new THREE.Object3D();
    helper.position.copy(position);
    helper.lookAt(position.clone().add(normal));
    helper.rotateZ(roll);
    helper.updateMatrixWorld(true);
    return new THREE.Euler().setFromQuaternion(helper.quaternion);
  }

  function rebuildGeometry(record) {
    modelRoot.updateWorldMatrix(true, true);

    const orientation = orientationFor(record.position, record.normal, record.rotation);
    const size = new THREE.Vector3(
      record.baseWidth * record.scale,
      record.baseHeight * record.scale,
      record.depth,
    );
    const geometry = new DecalGeometry(record.targetMesh, record.position, orientation, size);
    geometry.applyMatrix4(modelRoot.matrixWorld.clone().invert());

    record.mesh.geometry.dispose();
    record.mesh.geometry = geometry;
    record.geometry = geometry;
    record.orientation.copy(orientation);
  }

  function summarize(record) {
    return {
      id: record.id,
      designId: record.designId,
      regionId: record.regionId,
      position: record.position.toArray(),
      normal: record.normal.toArray(),
      rotation: record.rotation,
      scale: record.scale,
      opacity: record.opacity,
    };
  }

  function applySelectionColor(id) {
    decals.forEach((record, recordId) => {
      record.material.color.setHex(recordId === id ? SELECTED_COLOR : NORMAL_COLOR);
    });
  }

  function select(id) {
    if (!decals.has(id)) return null;

    selectedId = id;
    applySelectionColor(selectedId);
    return summarize(decals.get(id));
  }

  function clearSelection() {
    selectedId = null;
    applySelectionColor(null);
  }

  function getSelected() {
    return selectedId ? decals.get(selectedId) : null;
  }

  async function place(design, regionId) {
    const region = BODY_REGIONS.find((item) => item.id === regionId);
    const bounds = placementBounds(regionId);
    if (!region || !bounds) throw new Error(`Unknown body region: ${regionId}`);

    const surface = findRegionSurface(regionId);
    if (!surface) throw new Error(`No mannequin surface found for region: ${regionId}`);

    const texture = await loadTexture(design);
    const imageWidth = texture.image?.width || 512;
    const imageHeight = texture.image?.height || 512;
    const aspect = imageWidth / imageHeight;

    const tangentWidth = region.view === 'left' || region.view === 'right' ? bounds.size.z : bounds.size.x;
    const decalScale = region.placement?.decalScale ?? 1;
    let baseHeight = clamp(Math.min(bounds.size.y * 0.55, tangentWidth * 1.35) * decalScale, 0.035, 0.26);
    let baseWidth = baseHeight * aspect;
    const maxWidth = tangentWidth * 1.7 * decalScale;
    if (baseWidth > maxWidth) {
      baseWidth = maxWidth;
      baseHeight = baseWidth / aspect;
    }

    const depth = region.placement?.decalDepth ?? clamp(bounds.size.z * 0.28, 0.035, 0.12);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      color: NORMAL_COLOR,
      transparent: true,
      opacity: 1,
      alphaTest: 0.01,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.name = `Tattoo: ${design.name}`;
    mesh.renderOrder = 6 + counter;
    mesh.userData.isTattooDecal = true;

    const record = {
      id: `tattoo-${++counter}`,
      designId: design.id,
      regionId,
      targetMesh: surface.intersection.object,
      mesh,
      geometry: mesh.geometry,
      material,
      texture,
      position: surface.intersection.point.clone(),
      normal: surface.normal.clone(),
      orientation: new THREE.Euler(),
      baseWidth,
      baseHeight,
      depth,
      scale: 1,
      rotation: 0,
      opacity: 1,
    };
    mesh.userData.tattooId = record.id;

    rebuildGeometry(record);
    group.add(mesh);
    decals.set(record.id, record);
    pickableMeshes.push(mesh);
    textureUsage.set(design.id, (textureUsage.get(design.id) || 0) + 1);

    select(record.id);
    return summarize(record);
  }

  function move(id, horizontal, vertical) {
    const record = decals.get(id);
    if (!record || previewMode || horizontal === 0 && vertical === 0) return null;

    const bounds = placementBounds(record.regionId);
    if (!bounds) return null;

    const right = new THREE.Vector3(1, 0, 0).applyEuler(record.orientation).normalize();
    const up = new THREE.Vector3(0, 1, 0).applyEuler(record.orientation).normalize();
    const desired = record.position.clone()
      .addScaledVector(right, horizontal)
      .addScaledVector(up, vertical);
    const origin = desired.clone().addScaledVector(record.normal, rayOffset);
    const surface = traceSurface(origin, record.normal.clone().negate(), bounds, record.normal, 0.085);
    if (!surface) return null;

    record.position.copy(surface.intersection.point);
    record.normal.copy(surface.normal);
    rebuildGeometry(record);
    return summarize(record);
  }

  function resize(id, factor) {
    const record = decals.get(id);
    if (!record || previewMode) return null;

    record.scale = clamp(record.scale * factor, 0.5, 2.4);
    rebuildGeometry(record);
    return summarize(record);
  }

  function rotate(id, radians) {
    const record = decals.get(id);
    if (!record || previewMode) return null;

    record.rotation += radians;
    rebuildGeometry(record);
    return summarize(record);
  }

  function setOpacity(id, opacity) {
    const record = decals.get(id);
    if (!record || previewMode) return null;

    record.opacity = clamp(opacity, 0.1, 1);
    record.material.opacity = record.opacity;
    return summarize(record);
  }

  function remove(id) {
    const record = decals.get(id);
    if (!record || previewMode) return false;

    group.remove(record.mesh);
    record.geometry.dispose();
    record.material.dispose();

    const usage = (textureUsage.get(record.designId) || 1) - 1;
    if (usage <= 0) {
      record.texture.dispose();
      textureCache.delete(record.designId);
      textureUsage.delete(record.designId);
    } else {
      textureUsage.set(record.designId, usage);
    }

    decals.delete(id);
    const meshIndex = pickableMeshes.indexOf(record.mesh);
    if (meshIndex !== -1) pickableMeshes.splice(meshIndex, 1);

    if (selectedId === id) clearSelection();
    return true;
  }

  function pickDecalAt(event) {
    if (previewMode || pickableMeshes.length === 0) return null;

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hit = raycaster.intersectObjects(pickableMeshes, false)[0];
    if (!hit) return null;

    select(hit.object.userData.tattooId);
    return hit.object.userData.tattooId;
  }

  function setPreview(active) {
    previewMode = active;
    if (active) {
      selectionBeforePreview = selectedId;
      clearSelection();
    } else if (selectionBeforePreview && decals.has(selectionBeforePreview)) {
      select(selectionBeforePreview);
      selectionBeforePreview = null;
    }
  }

  function getDecalDebug(regionId) {
    const surface = findRegionSurface(regionId);
    if (!surface) return null;

    const point = surface.intersection.point;
    const trials = [];
    for (const depth of [0.02, 0.05, 0.1, 0.2, 0.4, 0.8]) {
      for (const flipped of [false, true]) {
        const normal = flipped ? surface.normal.clone().negate() : surface.normal;
        const orientation = orientationFor(point, normal, 0);
        const geometry = new DecalGeometry(surface.intersection.object, point, orientation, new THREE.Vector3(0.22, 0.22, depth));
        trials.push({ depth, flipped, vertexCount: geometry.attributes.position?.count || 0 });
        geometry.dispose();
      }
    }

    return {
      targetMesh: surface.intersection.object.name || '(unnamed)',
      sourceVertexCount: surface.intersection.object.geometry.attributes.position?.count || 0,
      point: point.toArray(),
      normal: surface.normal.toArray(),
      trials,
    };
  }

  function getSkeletonInfo() {
    const bones = [];
    modelRoot.updateWorldMatrix(true, true);
    modelRoot.traverse((object) => {
      if (!object.isBone) return;
      const position = new THREE.Vector3().setFromMatrixPosition(object.matrixWorld);
      bones.push({
        name: object.name,
        parent: object.parent?.name || null,
        position: position.toArray(),
      });
    });
    return bones;
  }

  function getSurfaceGrid(regionId, yValues, zValues) {
    const region = BODY_REGIONS.find((item) => item.id === regionId);
    if (!region) return [];

    const hint = VIEW_DIRECTIONS[region.view] || VIEW_DIRECTIONS.front;
    const direction = hint.clone().negate();
    modelRoot.updateWorldMatrix(true, true);
    const samples = [];

    for (const y of yValues) {
      for (const z of zValues) {
        const origin = new THREE.Vector3(hint.x * rayOffset, y, z);
        if (Math.abs(hint.z) > 0) origin.set(z, y, hint.z * rayOffset);
        raycaster.set(origin, direction);
        const hits = raycaster.intersectObjects(bodyMeshes, false).filter((intersection) => {
          if (!intersection.face) return false;
          const normal = getNormal(intersection);
          return normal.dot(direction) < -0.06 && normal.dot(hint) > 0.18;
        });
        const hit = hits[0];
        samples.push({
          y,
          z,
          point: hit ? hit.point.toArray() : null,
          normal: hit ? getNormal(hit).toArray() : null,
        });
      }
    }

    return samples;
  }

  function getDecalGeometryDebug(id) {
    const record = decals.get(id);
    if (!record) return null;

    modelRoot.updateWorldMatrix(true, true);
    record.mesh.updateWorldMatrix(true, false);
    record.geometry.computeBoundingBox();
    record.targetMesh.geometry.computeBoundingBox();

    const localBox = record.geometry.boundingBox;
    const worldBox = localBox.clone().applyMatrix4(record.mesh.matrixWorld);
    const targetBox = record.targetMesh.geometry.boundingBox.clone().applyMatrix4(record.targetMesh.matrixWorld);

    return {
      targetMesh: record.targetMesh.name || '(unnamed)',
      position: record.position.toArray(),
      normal: record.normal.toArray(),
      size: [record.baseWidth * record.scale, record.baseHeight * record.scale, record.depth],
      localBox: { min: localBox.min.toArray(), max: localBox.max.toArray() },
      worldBox: { min: worldBox.min.toArray(), max: worldBox.max.toArray() },
      targetBox: { min: targetBox.min.toArray(), max: targetBox.max.toArray() },
    };
  }

  function getProjectionDebug(regionId) {
    const region = BODY_REGIONS.find((item) => item.id === regionId);
    const bounds = placementBounds(regionId);
    if (!region || !bounds) return null;

    const hint = VIEW_DIRECTIONS[region.view] || VIEW_DIRECTIONS.front;
    const surface = findRegionSurface(regionId);

    return {
      bodyMeshCount: bodyMeshes.length,
      bounds: { center: bounds.center.toArray(), size: bounds.size.toArray() },
      direction: hint.clone().negate().toArray(),
      surface: surface ? {
        point: surface.intersection.point.toArray(),
        normal: surface.normal.toArray(),
      } : null,
    };
  }

  return {
    place,
    select,
    clearSelection,
    getSelected: () => {
      const record = getSelected();
      return record ? summarize(record) : null;
    },
    get: (id) => {
      const record = decals.get(id);
      return record ? summarize(record) : null;
    },
    getRecord: (id) => decals.get(id) || null,
    list: () => [...decals.values()].map(summarize),
    getResourceCounts: () => ({
      decals: decals.size,
      cachedTextures: textureCache.size,
      textureUsage: [...textureUsage.entries()],
    }),
    getProjectionDebug,
    getDecalDebug,
    getDecalGeometryDebug,
    getSurfaceGrid,
    getSkeletonInfo,
    move,
    resize,
    rotate,
    setOpacity,
    remove,
    pickDecalAt,
    setPreview,
  };
}
