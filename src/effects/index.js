// effects/index.js: the list of every effect, and the switch that turns them on and off.
// To add a new effect: make a file in this folder, import it, add it to the list.
// An effect with  layer: "back"  is drawn behind the person; otherwise in front.

import { scene, backScene } from "../scene.js";
import glowHands from "./glowHands.js";
import chestCore from "./chestCore.js";
import wings from "./wings.js";
import armorPlate from "./armorPlate.js";
// import { modelEffect } from "./modelPart.js";

export const effects = [
  glowHands,
  chestCore,
  wings,
  armorPlate,
  // Example: a 3D helmet from assets/models/helmet.glb
  // modelEffect({ id: "helmet", name: "Helmet", url: "assets/models/helmet.glb", anchor: "head", size: 0.9 }),
];

const active = new Map(); // id -> { inst, target }

export function setEffect(id, on) {
  const def = effects.find(e => e.id === id);
  if (!def) return;
  if (on && !active.has(id)) {
    const inst = def.create();
    const target = def.layer === "back" ? backScene : scene;
    target.add(inst.group);
    active.set(id, { inst, target, back: def.layer === "back" });
  } else if (!on && active.has(id)) {
    const a = active.get(id);
    a.target.remove(a.inst.group);
    active.delete(id);
  }
}

export const activeCount = () => active.size;
export const backCount = () => [...active.values()].filter(a => a.back).length;

export function updateEffects(pose, seconds) {
  for (const { inst } of active.values()) {
    inst.group.visible = !!pose;
    if (pose) inst.update(pose, seconds);
  }
}
