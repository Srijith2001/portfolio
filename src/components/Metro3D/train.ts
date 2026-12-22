import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { M, compact, mesh, shade } from './kit';
import { DECK, LEN, route } from './line';

export const CAR = 16;
const NOSE = 7; // how far the streamlined nose reaches past the cab

/**
 * A high-speed set: two driving cars with long tapered noses and one intermediate car, low and
 * rounded, a continuous window band, the career red along the side. `place(u)` puts the middle
 * car at u.
 */
export function buildTrain(root: THREE.Object3D) {
  const body = new RoundedBoxGeometry(CAR - 0.3, 3.3, 3.3, 5, 1.25);
  const nose = new THREE.SphereGeometry(1, 40, 20);
  const cars = [0, 1, 2].map((k) => {
    const g = new THREE.Group();
    g.add(shade(new THREE.Mesh(body, M.trainBody)));
    for (const side of [-1, 1]) {
      g.add(mesh(CAR - 2.4, 0.95, 0.06, M.trainGlass, 0, 0.45, side * 1.66)); // window band
      g.add(mesh(CAR - 1.2, 0.22, 0.06, M.red, 0, -0.38, side * 1.665)); // career stripe
      g.add(mesh(CAR - 1.6, 0.5, 0.06, M.metal, 0, -1.25, side * 1.64)); // skirt
      for (const dx of [-CAR / 2 + 2.2, CAR / 2 - 2.2]) g.add(mesh(1.1, 2.2, 0.07, M.metal, dx, -0.1, side * 1.665)); // doors
    }
    g.add(mesh(CAR - 2, 1.4, 2.8, M.dark, 0, -2.1, 0)); // underframe
    if (k === 1) {
      // pantograph
      g.add(mesh(2.4, 0.4, 1.6, M.metal, 2, 1.85, 0));
      const arm = mesh(3.2, 0.12, 0.12, M.metal, 2, 2.6, 0);
      arm.rotation.z = 0.5;
      g.add(arm, mesh(0.15, 0.15, 2.4, M.metal, 3.3, 3.3, 0));
    }
    if (k !== 1) {
      // the nose: a long half-teardrop, flat underneath, with a cockpit canopy on top
      const dir = k === 0 ? 1 : -1;
      const n = shade(new THREE.Mesh(nose, M.trainBody));
      n.scale.set(NOSE, 1.62, 1.64);
      n.position.set(dir * (CAR / 2 - 1.4), -0.05, 0);
      g.add(n);
      const canopy = new THREE.Mesh(nose, M.cockpit);
      canopy.scale.set(2.8, 0.72, 1.05);
      canopy.position.set(dir * (CAR / 2 + 1.1), 1.02, 0);
      g.add(canopy);
      const stripe = new THREE.Mesh(nose, M.red);
      stripe.scale.set(NOSE * 0.92, 0.22, 1.66);
      stripe.position.set(dir * (CAR / 2 - 1.6), -0.38, 0);
      g.add(stripe);
      const lampM = k === 0 ? M.headlamp : M.taillamp;
      for (const z of [-0.95, 0.95]) g.add(mesh(0.9, 0.22, 0.32, lampM, dir * (CAR / 2 + 3.8), -0.55, z));
      g.add(mesh(NOSE - 1, 0.5, 2.9, M.dark, dir * (CAR / 2 + 1.6), -1.9, 0)); // nose underframe
    } else {
      g.add(mesh(0.6, 2.8, 2.6, M.dark, -CAR / 2, 0, 0), mesh(0.6, 2.8, 2.6, M.dark, CAR / 2, 0, 0)); // gangways
    }
    compact(g);
    root.add(g);
    return g;
  });

  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  return {
    place(u: number) {
      cars.forEach((car, c) => {
        const sc = THREE.MathUtils.clamp(u + ((1 - c) * CAR) / LEN, 0, 1);
        route.getPointAt(sc, p);
        route.getTangentAt(sc, t);
        car.position.set(p.x, DECK + 2.45, p.z);
        car.rotation.set(0, Math.atan2(-t.z, t.x), 0);
      });
    },
  };
}
