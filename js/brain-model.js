import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const MODEL_URL = "assets/models/brain.glb";
const MATTE_COLOR = new THREE.Color("#8a8a93");
const ACTIVE_COLOR = new THREE.Color("#e8347f");
const ACTIVE_EMISSIVE = new THREE.Color("#7a3bff");

let cachedScenePromise = null;

/** Loads the brain glTF once and caches the raw scene for reuse. */
export function loadBrainScene() {
  if (!cachedScenePromise) {
    const loader = new GLTFLoader();
    cachedScenePromise = new Promise((resolve, reject) => {
      loader.load(
        MODEL_URL,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(err)
      );
    });
  }
  return cachedScenePromise;
}

/**
 * Builds an independent brain instance (own materials) from the cached
 * raw scene so the intro brain and the docked hero brain can be
 * animated/colored separately.
 * Returns { group, materials }.
 */
export function buildBrainGroup(rawScene) {
  const group = rawScene.clone(true);
  const materials = [];

  group.traverse((child) => {
    if (child.isMesh) {
      const mat = new THREE.MeshStandardMaterial({
        color: MATTE_COLOR.clone(),
        roughness: 0.55,
        metalness: 0.28,
        emissive: new THREE.Color("#000000"),
        emissiveIntensity: 0,
      });
      child.material = mat;
      child.castShadow = true;
      child.receiveShadow = true;
      materials.push(mat);
    }
  });

  return { group, materials };
}

export function makeSparkles({ count = 60, color = "#ff2e8b", radius = 1.6, size = 0.035 } = {}) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = radius * (0.6 + Math.random() * 0.5);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  return points;
}

export { MATTE_COLOR, ACTIVE_COLOR, ACTIVE_EMISSIVE };
