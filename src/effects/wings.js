// Glowing wings from the shoulders (angel, dragon, sci-fi)
// They are drawn behind the person, using the body cutout.

import * as THREE from "three";

const N = 7;

export default {
  id: "wings",
  name: "Wings",
  layer: "back", // drawn behind the person
  create() {
    const group = new THREE.Group();
    const shape = new THREE.Shape([
      new THREE.Vector2(0, -0.11), new THREE.Vector2(1, 0), new THREE.Vector2(0, 0.11),
    ]);
    const geo = new THREE.ShapeGeometry(shape);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x9fe9ff, opacity: 0.55, transparent: true, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthTest: false,
    });
    const sides = [11, 12].map(idx => {
      const feathers = Array.from({ length: N }, () => {
        const f = new THREE.Mesh(geo, mat);
        group.add(f);
        return f;
      });
      return { idx, feathers };
    });

    return {
      group,
      update(pose, t) {
        group.visible = pose.seen(11, 12);
        if (!group.visible) return;
        const m = pose.mid(11, 12);
        const flap = Math.sin(t * 2.5) * 0.1;
        for (const { idx, feathers } of sides) {
          const s = pose.lm[idx];
          const out = Math.sign(s.x - m.x) || 1;
          const base = Math.atan2(-0.5, out); // outward and up
          feathers.forEach((f, k) => {
            const mid = (N - 1) / 2;
            const spread = (k - mid) * 0.2;
            const len = 1.2 + 0.9 * (1 - Math.abs(k - mid) / mid);
            f.position.set(s.x, s.y, 0);
            f.rotation.z = base - out * (spread + flap);
            f.scale.setScalar(pose.shoulderW * len);
          });
        }
      },
    };
  },
};
