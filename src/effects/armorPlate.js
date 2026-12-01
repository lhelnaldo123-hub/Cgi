// A simple 3D chest plate, built from shapes (no model file needed).
// It turns when your body turns, so you can test 3D right away.

import * as THREE from "three";
import { bodyAnchor, yawOf, bodyScale, addLights } from "./utils.js";

const metal = new THREE.MeshStandardMaterial({
  color: 0xc9d1da, metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide,
});
const trim = new THREE.MeshStandardMaterial({
  color: 0x8a96a3, metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide,
});
const light = new THREE.MeshBasicMaterial({ color: 0x8ff3ff });

export default {
  id: "armorPlate",
  name: "3D chest plate",
  create() {
    const group = new THREE.Group();
    addLights(group);

    const holder = new THREE.Group();
    holder.rotation.order = "ZYX";
    group.add(holder);

    // Units: 1 = shoulder width. Local y points up.
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 0.22), metal);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 32), light);
    core.rotation.x = Math.PI / 2; core.position.set(0, 0.08, 0.14);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 16, 48), trim);
    ring.position.set(0, 0.08, 0.13);
    const padL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), trim);
    padL.position.set(-0.55, 0.42, 0); padL.scale.set(1, 0.7, 1);
    const padR = padL.clone(); padR.position.x = 0.55;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), trim);
    stripe.position.set(0, -0.28, 0.12);
    holder.add(plate, core, ring, padL, padR, stripe);

    return {
      group,
      update(pose) {
        const a = bodyAnchor(pose, "chest");
        holder.visible = a.ok;
        if (!a.ok) return;
        const s = bodyScale(pose);
        holder.position.set(a.x, a.y, 0);
        holder.rotation.z = pose.angle;
        holder.rotation.y = yawOf(pose);
        holder.scale.set(s, -s, s);
      },
    };
  },
};
