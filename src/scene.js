// scene.js: the 3D layer that sits on top of the video.
// Units are screen pixels of the video frame (x right, y down), so effects
// can be placed straight from body-tracking coordinates.
// Two scenes: "back" effects are drawn first (behind the person), "front" after.

import * as THREE from "three";

export const scene = new THREE.Scene();      // in front of the person
export const backScene = new THREE.Scene();  // behind the person
let renderer, camera, W = 0, H = 0, backCanvas, backCtx;

export function initScene(canvas, backCanvas2d) {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0x000000, 0);
  camera = new THREE.OrthographicCamera(0, 1, 0, 1, -2000, 2000);
  camera.position.z = 1000;
  backCanvas = backCanvas2d;
  backCtx = backCanvas.getContext("2d");
}

export function resize(w, h) {
  if (w === W && h === H) return;
  W = w; H = h;
  renderer.setSize(w, h, false);
  backCanvas.width = w; backCanvas.height = h;
  camera.left = 0; camera.right = w; camera.top = 0; camera.bottom = h;
  camera.updateProjectionMatrix();
}

export function render(withBack) {
  backCtx.clearRect(0, 0, W, H);
  if (withBack) {
    renderer.render(backScene, camera);
    backCtx.drawImage(renderer.domElement, 0, 0, W, H); // keep the back layer on its own canvas
  }
  renderer.render(scene, camera);
}
