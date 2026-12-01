// tracking.js: finds the body in each video frame (MediaPipe Pose)
// Also makes a "person cutout" so effects can go behind the body.

import {
  PoseLandmarker,
  FilesetResolver,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

let landmarker = null;
let maskWanted = false, maskApplied = false;
let masks = [];
let maskCanvas = null, maskCtx = null, maskImg = null;

export async function initTracker() {
  if (landmarker) return;
  const fileset = await FilesetResolver.forVisionTasks(WASM);
  landmarker = await PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL },
    runningMode: "VIDEO",
    numPoses: 1,
    outputSegmentationMasks: false,
  });
}

// Turn the person cutout on only when an effect needs it (it costs speed)
export function wantMask(on) {
  maskWanted = on;
  if (landmarker && maskApplied !== on) {
    landmarker.setOptions({ outputSegmentationMasks: on });
    maskApplied = on;
  }
}

function closeMasks() {
  masks.forEach(m => m.close && m.close());
  masks = [];
}

// Returns 33 body points (x, y, z from 0 to 1), or null if no one is found
export function detect(video) {
  if (!landmarker || video.readyState < 2) return null;
  closeMasks();
  const result = landmarker.detectForVideo(video, performance.now());
  masks = result.segmentationMasks || [];
  return result.landmarks[0] || null;
}

// Draws only the person (video pixels cut out by the mask) onto a canvas
export function drawPerson(canvas, video, on) {
  const w = video.videoWidth, h = video.videoHeight;
  if (!w) return;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  if (!on || !masks.length) { if (!on) closeMasks(); return; }

  const m = masks[0], mw = m.width, mh = m.height;
  const data = m.getAsFloat32Array();
  if (!maskCanvas || maskCanvas.width !== mw || maskCanvas.height !== mh) {
    maskCanvas = document.createElement("canvas");
    maskCanvas.width = mw; maskCanvas.height = mh;
    maskCtx = maskCanvas.getContext("2d");
    maskImg = maskCtx.createImageData(mw, mh);
  }
  const px = maskImg.data;
  for (let i = 0; i < data.length; i++) {
    const a = (data[i] - 0.3) / 0.4;                 // sharpen the edge a little
    px[i * 4 + 3] = a <= 0 ? 0 : a >= 1 ? 255 : a * 255;
  }
  maskCtx.putImageData(maskImg, 0, 0);

  ctx.drawImage(video, 0, 0, w, h);
  ctx.globalCompositeOperation = "destination-in";   // keep video only where the mask is
  ctx.drawImage(maskCanvas, 0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
}

export function drawBody(canvas, video, landmarks) {
  const w = video.videoWidth, h = video.videoHeight;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  if (!landmarks) return;

  ctx.lineWidth = Math.max(2, w / 400);
  ctx.strokeStyle = "rgba(63, 208, 196, 0.8)";
  for (const { start, end } of PoseLandmarker.POSE_CONNECTIONS) {
    const a = landmarks[start], b = landmarks[end];
    ctx.beginPath();
    ctx.moveTo(a.x * w, a.y * h);
    ctx.lineTo(b.x * w, b.y * h);
    ctx.stroke();
  }
  ctx.fillStyle = "#e8e4da";
  for (const p of landmarks) {
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, Math.max(3, w / 300), 0, Math.PI * 2);
    ctx.fill();
  }
}
