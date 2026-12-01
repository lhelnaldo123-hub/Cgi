// Glowing energy in both hands (magic, power-ups, repulsors, sci-fi)

import * as THREE from "three";
import { glowSprite } from "./utils.js";

export default {
  id: "glowHands",
  name: "Glowing hands",
  create() {
    const group = new THREE.Group();
    const hands = [
      { ids: [15, 17, 19, 21], glow: glowSprite("#4fe3ff"), core: glowSprite("#ffffff") },
      { ids: [16, 18, 20, 22], glow: glowSprite("#4fe3ff"), core: glowSprite("#ffffff") },
    ];
    hands.forEach(h => group.add(h.glow, h.core));

    return {
      group,
      update(pose, t) {
        const pulse = 1 + 0.12 * Math.sin(t * 6);
        for (const h of hands) {
          const ok = pose.seen(h.ids[0]);
          h.glow.visible = h.core.visible = ok;
          if (!ok) continue;
          let x = 0, y = 0;
          h.ids.forEach(i => { x += pose.lm[i].x; y += pose.lm[i].y; });
          x /= h.ids.length; y /= h.ids.length;
          h.glow.position.set(x, y, 0);
          h.core.position.set(x, y, 1);
          h.glow.scale.setScalar(pose.shoulderW * 0.9 * pulse);
          h.core.scale.setScalar(pose.shoulderW * 0.3 * pulse);
        }
      },
    };
  },
};
