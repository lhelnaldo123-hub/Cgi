// modelPart.js: attach ANY 3D model (.glb) to the body: armor, helmet, creature arm, props.
// The model turns when your body turns.
// Put the file in assets/models/ and register it in effects/index.js (example there).

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { bodyAnchor, yawOf, bodyScale, addLights } from "./utils.js";

// anchor: "chest" | "head" | "leftHand" | "rightHand"
// size:   how big the model is compared to your shoulder width (1 = same width)
// turn:   how much it follows your turning (1 normal, 0 off, -1 if it turns the wrong way)
// spin:   rotate the model in degrees (use 180 if it faces backwards)
// layer:  "front" (default) or "back" (behind the person)
export function modelEffect({ id, name, url, anchor = "chest", size = 1, turn = 1, spin = 0, layer = "front" }) {
  return {
    id, name, layer,
    create() {
      const group = new THREE.Group();
      addLights(group);

      const holder = new THREE.Group();
      holder.rotation.order = "ZYX"; // tilt with the body first, then turn
      group.add(holder);
      let unit = 1; // scale that makes the model's biggest side = 1

      new GLTFLoader().load(url, gltf => {
        const model = gltf.scene;
        model.traverse(o => {
          if (!o.isMesh) return;
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.side = THREE.DoubleSide; });
        });
        const box = new THREE.Box3().setFromObject(model);
        const dim = box.getSize(new THREE.Vector3());
        unit = 1 / Math.max(dim.x, dim.y, dim.z);
        box.getCenter(model.position).multiplyScalar(-1); // centre it
        const pivot = new THREE.Group();
        pivot.rotation.y = (spin * Math.PI) / 180;
        pivot.add(model);
        holder.add(pivot);
      }, undefined, () => console.warn("Model not found:", url));

      return {
        group,
        update(pose) {
          const a = bodyAnchor(pose, anchor);
          holder.visible = a.ok;
          if (!a.ok) return;
          const s = unit * bodyScale(pose) * size;
          holder.position.set(a.x, a.y, 0);
          holder.rotation.z = pose.angle;
          holder.rotation.y = yawOf(pose) * turn;
          holder.scale.set(s, -s, s); // y is flipped because screen y points down
        },
      };
    },
  };
}
