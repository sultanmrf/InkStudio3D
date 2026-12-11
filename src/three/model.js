import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { normalizeModel } from '../utils/modelUtils.js';

export const MODEL_URL = '/models/body.glb';

export function loadBodyModel(url = MODEL_URL, onProgress) {
  const loader = new GLTFLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        try {
          resolve(normalizeModel(gltf.scene));
        } catch (error) {
          reject(error);
        }
      },
      onProgress,
      (error) => {
        reject(new Error(`Failed to load ${url}: ${error?.message || error}`));
      },
    );
  });
}
