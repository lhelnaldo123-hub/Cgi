// A glowing energy core on the chest (reactor, amulet, power source)

import * as THREE from "three";
import { glowSprite } from "./utils.js";

const mat = (color, opacity) => new THREE.MeshBasicMaterial({
  color, opacity, transparent: true, side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending, depthTest: false,
});

export default {
  id: "chestCore",
  name: "Chest core",
  create() {
    const group = new THREE.Group();
    const glow = glowSprite("#4fe3ff"); glow.scale.setScalar(5);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), mat(0x9ff4ff, 0.9));
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 3), mat(0xffffff, 0.95));
    group.add(glow, ring, inner);

    return {
      group,
      update(pose, t) {
        group.visible = pose.seen(11, 12);
        if (!group.visible) return;
        const m = pose.mid(11, 12), a = pose.angle;
        const down = pose.shoulderW * 0.42; // a little below the shoulder line
        group.position.set(m.x - Math.sin(a) * down, m.y + Math.cos(a) * down, 0);
        group.scale.setScalar(pose.shoulderW * 0.16 * (1 + 0.06 * Math.sin(t * 4)));
        group.rotation.z = a;
        inner.rotation.z = t * 1.5;
      },
    };
  },
};
