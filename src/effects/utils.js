// utils.js: helpers shared by every effect

import * as THREE from "three";

const textures = {};

// Soft round glow, used for light effects
export function glowTexture(color = "#7ff6ff") {
  if (textures[color]) return textures[color];
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, color);
  grad.addColorStop(0.35, color + "88");
  grad.addColorStop(1, color + "00");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return (textures[color] = new THREE.CanvasTexture(c));
}

export function glowSprite(color) {
  return new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(color), blending: THREE.AdditiveBlending, depthTest: false, transparent: true,
  }));
}

// Turns raw tracking points (0 to 1) into a "pose" every effect can use
export function toPose(points, w, h) {
  const lm = points.map(p => ({ x: p.x * w, y: p.y * h, z: p.z * w, v: p.visibility ?? 1 }));
  const mid = (a, b) => ({ x: (lm[a].x + lm[b].x) / 2, y: (lm[a].y + lm[b].y) / 2 });
  const shoulderW = Math.hypot(lm[11].x - lm[12].x, lm[11].y - lm[12].y);
  const angle = Math.atan2(lm[11].y - lm[12].y, lm[11].x - lm[12].x); // body tilt
  const seen = (...ids) => ids.every(i => lm[i].v > 0.5);
  return { lm, w, h, mid, shoulderW, angle, seen };
}

// Calms jitter by blending each frame with the previous one
export function smoothPoints(prev, next, a = 0.55) {
  if (!prev) return next;
  return next.map((p, i) => ({
    x: prev[i].x + (p.x - prev[i].x) * a,
    y: prev[i].y + (p.y - prev[i].y) * a,
    z: prev[i].z + (p.z - prev[i].z) * a,
    visibility: p.visibility,
  }));
}

// ---- helpers for 3D objects that follow the body ----------------------------

// Where on the body an object should sit. anchor: "chest" | "head" | "leftHand" | "rightHand"
export function bodyAnchor(pose, anchor = "chest") {
  const L = pose.lm;
  if (anchor === "head") return { x: L[0].x, y: L[0].y, ok: pose.seen(0) };
  if (anchor === "leftHand") return { x: L[15].x, y: L[15].y, ok: pose.seen(15) };
  if (anchor === "rightHand") return { x: L[16].x, y: L[16].y, ok: pose.seen(16) };
  const m = pose.mid(11, 12), d = pose.shoulderW * 0.4; // chest: a little below the shoulders
  return { x: m.x - Math.sin(pose.angle) * d, y: m.y + Math.cos(pose.angle) * d, ok: pose.seen(11, 12) };
}

// How far the body is turned left or right (radians). 0 = facing the camera.
export function yawOf(pose) {
  const r = (pose.lm[11].z - pose.lm[12].z) / Math.max(pose.shoulderW, 1);
  return Math.asin(Math.max(-1, Math.min(1, r)));
}

// Body size that stays steady when you turn (shoulders look narrower side-on)
export function bodyScale(pose) {
  return pose.shoulderW / Math.max(0.55, Math.cos(yawOf(pose)));
}

// Lights for 3D objects
export function addLights(group) {
  group.add(new THREE.AmbientLight(0xffffff, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(150, -300, 500); // from above and in front (screen y points down)
  group.add(sun);
}
