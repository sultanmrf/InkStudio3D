import * as THREE from 'three';
import { BODY_REGIONS } from './data/bodyRegions.js';
import { getTattooDesign } from './data/tattoos.js';
import { createCamera, createCameraPresets } from './three/camera.js';
import { createCameraFocus } from './three/cameraFocus.js';
import { createControls, configureControlsForModel, zoomCamera } from './three/controls.js';
import { loadBodyModel, MODEL_URL } from './three/model.js';
import { createRenderer, resizeRenderer } from './three/renderer.js';
import {
  createTattooManager,
  TATTOO_MOVE_STEP,
  TATTOO_ROTATE_STEP,
  TATTOO_SCALE_IN,
  TATTOO_SCALE_OUT,
} from './three/tattooManager.js';
import { createRegionSelection } from './three/regionSelection.js';
import { createScene } from './three/scene.js';
import { createHeader } from './ui/header.js';
import { createSidePanel } from './ui/sidePanel.js';
import { createViewerControls } from './ui/viewerControls.js';
import { createViewerStatus } from './ui/viewerStatus.js';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';
import './styles/main.css';

const app = document.querySelector('#app');
const viewerStage = document.querySelector('#viewer-stage');
const canvas = document.querySelector('#viewer');
const headerMount = document.querySelector('#site-header');
const controlsMount = document.querySelector('#viewer-controls');
const statusMount = document.querySelector('#viewer-status-mount');
const panelMount = document.querySelector('#studio-panel');

if (!app || !viewerStage || !canvas || !headerMount || !controlsMount || !statusMount || !panelMount) {
  throw new Error('Viewer markup is missing required elements.');
}

const debugMode = import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug');
let lastFrameTime = performance.now();
const { scene } = createScene();
const camera = createCamera(viewerStage.clientWidth / viewerStage.clientHeight);
const renderer = createRenderer(canvas);
const controls = createControls(camera, canvas, new THREE.Vector3(0, 1, 0));

let presets = null;
let cameraFocus = null;
let regionSelection = null;
let tattooManager = null;
let modelRoot = null;
let selectedDesignId = null;
let previewMode = false;
let debugHitboxes = debugMode;

createHeader({ mount: headerMount });

const sidePanel = createSidePanel({
  mount: panelMount,
  onSelectRegion: (id) => selectRegion(id),
  onFullBody: () => clearSelection(),
  onChangeRegion: () => clearSelection({ returnToFullBody: false }),
  onSelectDesign: (id) => placeDesign(id),
  onTogglePreview: () => togglePreviewMode(),
  editorCallbacks: {
    onSelectTattoo: (id) => selectTattoo(id),
    onMove: (direction) => handleMove(direction),
    onResize: (direction) => handleResize(direction),
    onRotate: (direction) => handleRotate(direction),
    onOpacity: (value) => handleOpacity(value),
    onDelete: () => deleteSelectedTattoo(),
  },
});

const viewerStatus = createViewerStatus({ mount: statusMount });
const viewerControls = createViewerControls({
  mount: controlsMount,
  onView: (view) => {
    cameraFocus?.cancel();
    if (presets && typeof presets[view] === 'function') {
      presets[view]();
    }
  },
  onZoom: (direction) => {
    cameraFocus?.cancel();
    zoomCamera(camera, controls, direction === 'in' ? 0.82 : 1.22);
  },
  onToggleDebug: () => setDebugHitboxes(!debugHitboxes),
});

function handleRegionSelected(region) {
  if (!region || !cameraFocus || !regionSelection) return;

  sidePanel.setSelectedRegion(region);
  cameraFocus.focusRegion(region, regionSelection.getBounds(region.id));
}

function selectRegion(id) {
  const region = regionSelection?.select(id);
  if (region) handleRegionSelected(region);
}

function clearSelection({ returnToFullBody = true } = {}) {
  regionSelection?.clear();
  sidePanel.clearSelection();
  if (returnToFullBody) cameraFocus?.reset();
}

function handleViewerTap(event) {
  if (previewMode) return;

  const tattooId = tattooManager?.pickDecalAt(event);
  if (tattooId) {
    selectTattoo(tattooId);
    return;
  }

  const hit = regionSelection?.pickHitAt(event);
  if (hit?.object?.userData?.region) {
    const region = hit.object.userData.region;
    if (region.id === 'left_hand' || region.id === 'right_hand') {
      console.log('[hand-tap-debug]', {
        regionId: region.id,
        hitMesh: hit.object.name || hit.object.type || null,
        point: hit.point.toArray(),
        normal: hit.face?.normal?.toArray() || null,
      });
    }
    regionSelection.select(region.id);
    handleRegionSelected(region);
  }
}

function refreshTattooEditor() {
  if (!tattooManager) return;

  const selected = tattooManager.getSelected();
  sidePanel.editor.showRecord(selected);
  sidePanel.editor.setPlacedList(tattooManager.list(), selected?.id || null);
}

function selectTattoo(id) {
  if (!tattooManager || previewMode) return null;

  const record = tattooManager.select(id);
  refreshTattooEditor();
  return record;
}

async function placeDesign(designId) {
  if (!tattooManager || !regionSelection || previewMode) return null;

  const design = getTattooDesign(designId);
  const region = regionSelection.getSelected();
  if (!design) return null;

  if (!region) {
    viewerStatus.showTemporary('ابتدا ناحیهای از بدن را انتخاب کنید.', 'info');
    sidePanel.gallery.setNote('ابتدا ناحیهای از بدن را انتخاب کنید، سپس طرح را نصب کنید.');
    return null;
  }

  sidePanel.gallery.setBusy(true);
  try {
    const record = await tattooManager.place(design, region.id);
    selectedDesignId = designId;
    sidePanel.gallery.setSelectedDesign(designId);
    sidePanel.gallery.setNote(`طرح «${design.name}» روی ${region.label} نصب شد.`);
    refreshTattooEditor();
    viewerStatus.showTemporary('تتو با موفقیت روی بدن نصب شد.', 'ready');
    return record;
  } catch (error) {
    console.error(error);
    viewerStatus.showTemporary('امکان نصب تتو روی این ناحیه وجود ندارد.', 'error', 4000);
    sidePanel.gallery.setNote('نصب در این ناحیه ممکن نشد. ناحیه دیگری را امتحان کنید.');
    return null;
  } finally {
    sidePanel.gallery.setBusy(false);
  }
}

function handleMove(direction) {
  const id = tattooManager?.getSelected()?.id;
  if (!id) return;

  const steps = {
    up: [0, TATTOO_MOVE_STEP],
    down: [0, -TATTOO_MOVE_STEP],
    left: [-TATTOO_MOVE_STEP, 0],
    right: [TATTOO_MOVE_STEP, 0],
  };
  const [horizontal, vertical] = steps[direction] || [0, 0];
  const updated = tattooManager.move(id, horizontal, vertical);
  if (!updated) {
    viewerStatus.showTemporary('جابهجایی بیشتر در این ناحیه ممکن نیست.', 'info');
    return;
  }
  refreshTattooEditor();
}

function handleResize(direction) {
  const id = tattooManager?.getSelected()?.id;
  if (!id) return;

  tattooManager.resize(id, direction === 'in' ? TATTOO_SCALE_IN : TATTOO_SCALE_OUT);
  refreshTattooEditor();
}

function handleRotate(direction) {
  const id = tattooManager?.getSelected()?.id;
  if (!id) return;

  tattooManager.rotate(id, direction === 'left' ? -TATTOO_ROTATE_STEP : TATTOO_ROTATE_STEP);
  refreshTattooEditor();
}

function handleOpacity(value) {
  const id = tattooManager?.getSelected()?.id;
  if (!id) return;

  tattooManager.setOpacity(id, value);
  refreshTattooEditor();
}

function deleteSelectedTattoo() {
  const id = tattooManager?.getSelected()?.id;
  if (!id) return;

  if (tattooManager.remove(id)) {
    refreshTattooEditor();
    viewerStatus.showTemporary('تتوی انتخابشده حذف شد.', 'ready');
  }
}

function removeTattoo(id) {
  if (!tattooManager?.remove(id)) return false;
  refreshTattooEditor();
  return true;
}

function togglePreviewMode() {
  previewMode = !previewMode;
  sidePanel.setPreviewMode(previewMode);
  viewerControls.setPreviewMode(previewMode);
  tattooManager?.setPreview(previewMode);
  sidePanel.editor.setPreviewMode(previewMode);

  if (previewMode) {
    cameraFocus?.cancel();
    viewerStatus.showTemporary('پیشنمایش نهایی · تمام تتوها قابل مشاهدهاند.', 'ready');
  } else {
    refreshTattooEditor();
  }
}

function setDebugHitboxes(enabled) {
  if (previewMode) return;
  debugHitboxes = enabled;
  regionSelection?.setDebug(enabled);
  viewerControls.setDebugActive(enabled);
}

controls.addEventListener('start', () => {
  cameraFocus?.cancel();
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyD' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
    setDebugHitboxes(!debugHitboxes);
  }
});

viewerControls.setDebugActive(debugHitboxes);

function resize() {
  resizeRenderer(renderer, camera, viewerStage);
}

resize();
new ResizeObserver(resize).observe(viewerStage);

function animate() {
  requestAnimationFrame(animate);

  const now = performance.now();
  const delta = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  cameraFocus?.update(delta);
  regionSelection?.update(now / 1000);
  controls.update();
  renderer.render(scene, camera);
}

animate();

function exposeDebugApi() {
  window.__tattooDebug = {
    getRegions: () => BODY_REGIONS.map((region) => ({
      id: region.id,
      label: region.label,
      view: region.view,
    })),
    getSelected: () => regionSelection?.getSelected()?.id || null,
    getRaycastAt: (point) => regionSelection?.getIntersectionsAt(point) || [],
    getRegionBounds: (id) => {
      const bounds = regionSelection?.getBounds(id);
      return bounds ? { center: bounds.center.toArray(), size: bounds.size.toArray() } : null;
    },
    getProjectedRegion: (id) => projectWorldPoint(regionSelection?.getBounds(id)?.center),
    getCameraState: () => ({
      position: camera.position.toArray(),
      target: controls.target.toArray(),
    }),
    getModelPosition: () => modelRoot?.position.toArray() || null,
    setModelOffset: (x, y, z) => {
      if (!modelRoot) return;
      modelRoot.position.set(x, y, z);
      modelRoot.updateWorldMatrix(true, true);
    },
    select: selectRegion,
    clear: clearSelection,
    setDebug: setDebugHitboxes,
    getTattoos: () => tattooManager?.list() || [],
    getTattoo: (id) => tattooManager?.get(id) || null,
    getTattooResources: () => tattooManager?.getResourceCounts() || null,
    getProjectionDebug: (regionId) => tattooManager?.getProjectionDebug(regionId) || null,
    getDecalDebug: (regionId) => tattooManager?.getDecalDebug(regionId) || null,
    getDecalGeometryDebug: (id) => tattooManager?.getDecalGeometryDebug(id) || null,
    getSurfaceGrid: (regionId, yValues, zValues) => tattooManager?.getSurfaceGrid(regionId, yValues, zValues) || [],
    getSkeletonInfo: () => tattooManager?.getSkeletonInfo() || [],
    getSelectedTattoo: () => tattooManager?.getSelected() || null,
    placeTattoo: async (designId, regionId) => {
      const design = getTattooDesign(designId);
      if (!design || !tattooManager || !regionSelection) return null;
      selectRegion(regionId);
      const record = await tattooManager.place(design, regionId);
      selectedDesignId = designId;
      sidePanel.gallery.setSelectedDesign(designId);
      refreshTattooEditor();
      return record;
    },
    selectTattoo,
    removeTattoo,
    getTattooInfo: (id) => {
      const record = tattooManager?.getRecord(id);
      if (!record) return null;
      return {
        visible: record.mesh.visible,
        vertexCount: record.geometry.attributes.position?.count || 0,
        hasMap: Boolean(record.material.map),
        opacity: record.material.opacity,
        renderOrder: record.mesh.renderOrder,
      };
    },
    getProjectedTattoo: (id) => projectWorldPoint(tattooManager?.getRecord(id)?.position),
    getPreviewMode: () => previewMode,
    setPreviewMode: (active) => {
      if (previewMode !== Boolean(active)) togglePreviewMode();
    },
    getSelectedDesignId: () => selectedDesignId,
  };
}

function projectWorldPoint(point) {
  if (!point) return null;

  const projected = point.clone().project(camera);
  const rect = canvas.getBoundingClientRect();
  return {
    x: rect.left + (projected.x * 0.5 + 0.5) * rect.width,
    y: rect.top + (-projected.y * 0.5 + 0.5) * rect.height,
    z: projected.z,
  };
}

async function init() {
  viewerControls.setEnabled(false);
  sidePanel.setEnabled(false);
  viewerStatus.setLoading();

  try {
    const model = await loadBodyModel(MODEL_URL, (event) => {
      if (event.total > 0) {
        viewerStatus.setLoading((event.loaded / event.total) * 100);
      }
    });

    modelRoot = model.object;
    scene.add(modelRoot);
    configureControlsForModel(camera, controls, model.size, model.center);
    presets = createCameraPresets(camera, controls, model.size, model.center);
    cameraFocus = createCameraFocus({
      camera,
      controls,
      modelSize: model.size,
      cameraPresets: presets,
    });
    presets.reset();

    const bodyMeshes = [];
    modelRoot.traverse((child) => {
      if (child.isMesh) bodyMeshes.push(child);
    });

    regionSelection = createRegionSelection({
      camera,
      canvas,
      modelRoot,
      onTap: handleViewerTap,
    });
    regionSelection.setDebug(debugHitboxes);

    tattooManager = createTattooManager({
      camera,
      canvas,
      modelRoot,
      bodyMeshes,
      modelBounds: regionSelection.getModelBounds(),
      getRegionBounds: (id) => regionSelection?.getBounds(id),
    });

    viewerControls.setEnabled(true);
    sidePanel.setEnabled(true);
    refreshTattooEditor();
    viewerStatus.setReady();

    if (debugMode) exposeDebugApi();

    window.setTimeout(() => {
      viewerStatus.hideIfReady();
    }, 2000);
  } catch (error) {
    console.error(error);
    viewerControls.setEnabled(false);
    sidePanel.setEnabled(false);
    viewerStatus.setError();
  }
}

init();
