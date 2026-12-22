import * as THREE from 'three';
import { LINES, STOPS, YARD, type LineId } from '../../journey';
import { Chunked, M, U, compact, frustum, lineMaterial, mesh } from './kit';

/*
 * The career line as one elevated viaduct. Stations sit on straight platforms; between them the
 * line drifts north and south a little, as a real alignment does. Skill lines are painted on the
 * parapets from the stop where they joined until the Yard, the same as on the 2D map.
 */

export const DECK = 11;
export const STOP_X = [-225, 315, 860, 1400, 1940, 2480, 3020, 3500];
const STOP_Z = [0, 0, -18, 26, 0, -26, 0, 0];
const BEND = [30, -40, 34, -30, 38, -34, 0];
export const END_X = 3560; // buffer stop

function controlPoints() {
  const pts: [number, number][] = [[-330, 0], [-290, 0]];
  STOP_X.forEach((x, i) => {
    const z = STOP_Z[i];
    pts.push([x - 50, z], [x, z], [x + 50, z]);
    const nx = STOP_X[i + 1];
    if (nx === undefined) return;
    const nz = STOP_Z[i + 1];
    for (const f of [0.3, 0.5, 0.7]) {
      const ax = x + 50 + (nx - 50 - x - 50) * f;
      pts.push([ax, z + (nz - z) * f + BEND[i] * Math.sin(Math.PI * f)]);
    }
  });
  pts.push([END_X, 0]);
  return pts.map(([x, z]) => new THREE.Vector3(x, DECK, z));
}

export const route = new THREE.CatmullRomCurve3(controlPoints());
route.arcLengthDivisions = 4000;
export const LEN = route.getLength();

/** Samples of the route by x, for fast z lookups (x only ever increases along the line). */
const samples = route.getSpacedPoints(4000);
export function routeZ(x: number) {
  let lo = 0;
  let hi = samples.length - 1;
  if (x <= samples[0].x) return samples[0].z;
  if (x >= samples[hi].x) return samples[hi].z;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].x < x) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  return a.z + ((x - a.x) / (b.x - a.x || 1)) * (b.z - a.z);
}
function uAtX(x: number) {
  let best = 0;
  let bd = Infinity;
  samples.forEach((p, i) => {
    const d = Math.abs(p.x - x);
    if (d < bd) { bd = d; best = i; }
  });
  return best / (samples.length - 1);
}

/** Where each stop sits along the route, 0..1. */
export const STOP_U = STOP_X.map(uAtX);

export const LINE_MATS = Object.fromEntries(LINES.map((l) => [l.id, lineMaterial(l.color)])) as Record<LineId, THREE.MeshStandardMaterial>;

export function buildViaduct(root: THREE.Object3D) {
  const b = new Chunked(520);
  const step = 3;
  const n = Math.floor(LEN / step);
  const yardU = STOP_U[YARD] + 30 / LEN;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const p = route.getPointAt(u);
    const t = route.getTangentAt(u);
    const ry = Math.atan2(-t.z, t.x);
    const L = step + 0.05;
    const nx = -Math.sin(ry);
    const nz = -Math.cos(ry);
    b.put(U.box, M.concrete, p.x, DECK - 0.9, p.z, L, 1.8, 6, ry);
    b.put(U.box, M.red, p.x, DECK - 1.25, p.z, L, 0.45, 6.12, ry); // the career line, painted on
    for (const side of [-1, 1]) {
      b.put(U.box, M.concrete, p.x + nx * side * 2.85, DECK + 0.45, p.z + nz * side * 2.85, L, 0.9, 0.3, ry);
      b.put(U.box, M.rail, p.x + nx * side * 0.75, DECK + 0.12, p.z + nz * side * 0.75, L, 0.24, 0.22, ry);
    }
    if (i % 2 === 0) b.put(U.box, M.roof, p.x, DECK + 0.04, p.z, 0.5, 0.08, 2.4, ry);

    // skill lines: a band each under the deck, from the station where it joined to the Yard, so the
    // viaduct grows deeper with every line picked up (they join in order, so the stack has no gaps)
    let k = 0;
    for (const line of LINES) {
      if (u < STOP_U[line.from] - 30 / LEN || u > yardU) continue;
      const y = DECK - 1.8 - 0.32 - k * 0.66;
      b.put(U.box, LINE_MATS[line.id], p.x, y, p.z, L, 0.56, 6.1, ry);
      k++;
    }
    if (k) b.put(U.box, M.concrete, p.x, DECK - 1.8 - (k * 0.66) / 2, p.z, L, k * 0.66, 5.7, ry); // the beam behind them
  }
  // lamp posts on the parapet, alternating sides
  const lampN = Math.floor(LEN / 30);
  for (let i = 0; i < lampN; i++) {
    const u = (i + 0.5) / lampN;
    const p = route.getPointAt(u);
    const t = route.getTangentAt(u);
    const side = i % 2 ? 1 : -1;
    const nx = t.z * side;
    const nz = -t.x * side;
    b.put(U.box, M.metal, p.x + nx * 2.9, DECK + 3, p.z + nz * 2.9, 0.2, 4.2, 0.2);
    b.put(U.box, M.lamp, p.x + nx * 2.3, DECK + 5.1, p.z + nz * 2.3, 1.4, 0.2, 0.5, Math.atan2(-t.z, t.x));
  }
  const pierN = Math.floor(LEN / 21);
  for (let i = 0; i < pierN; i++) {
    const u = (i + 0.5) / pierN;
    const p = route.getPointAt(u);
    const t = route.getTangentAt(u);
    const ry = Math.atan2(-t.z, t.x);
    b.put(U.box, M.concrete, p.x, (DECK - 1.6) / 2, p.z, 1.8, DECK - 1.6, 2.4, ry);
    b.put(frustum(0.6), M.concrete, p.x, DECK - 2.4, p.z, 2.6, 1.4, 5.4, ry);
  }

  // buffer stop at the end of the line
  b.block(M.red, END_X - 2, DECK, 0, 1.2, 1.6, 4);
  b.block(M.yellow, END_X - 2.7, DECK + 0.6, 0, 0.3, 0.5, 3.4);

  // the extension: piers already standing, a stub of deck, no track yet
  for (let k = 1; k <= 7; k++) {
    const x = END_X + k * 21;
    const h = k < 5 ? DECK - 1.6 : (DECK - 1.6) * (1 - (k - 4) * 0.28);
    b.block(M.concrete, x, 0, 0, 1.8, h, 2.4);
    if (k < 5) b.put(frustum(0.6), M.concrete, x, DECK - 2.4, 0, 2.6, 1.4, 5.4);
  }
  for (let x = END_X + 2; x < END_X + 44; x += 3) b.block(M.concrete, x, DECK - 1.8, 0, 3.05, 1.8, 6);
  b.flush(root);
}

/** A station across the viaduct: platforms, canopy, concourse below, entrance, stairs, lift, sign. */
/** Where each station's name board hangs, filled in as stations are built. */
export const SIGN_AT: THREE.Vector3[] = [];

export function buildStation(root: THREE.Object3D, i: number) {
  const stop = STOPS[i];
  const u = STOP_U[i];
  const p = route.getPointAt(u);
  const t = route.getTangentAt(u);
  const g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  g.rotation.y = Math.atan2(-t.z, t.x);
  const big = stop.kind === 'end';
  const L = big ? 76 : 62;
  for (const side of [-1, 1]) {
    g.add(mesh(L, 1, 3.6, M.white, 0, DECK - 0.4, side * 4.9));
    g.add(mesh(L, 0.06, 0.4, M.yellow, 0, DECK + 0.13, side * 3.35));
    g.add(mesh(L, 1.2, 0.2, M.glaze, 0, DECK + 0.7, side * 6.6));
    for (let k = -3; k <= 3; k++) g.add(mesh(2.2, 1.1, 0.8, M.white, k * 9 + 4.5, DECK + 0.65, side * 5.8));
  }
  const cols = 3;
  for (let k = -cols; k <= cols; k++) for (const side of [-1, 1]) g.add(mesh(0.6, big ? 9 : 6, 0.6, M.white, k * 10, DECK + (big ? 4.5 : 3), side * 6.2));
  if (big) {
    // the terminus: a deep, light roof that oversails the platforms
    g.add(mesh(L + 10, 0.8, 22, M.white, 0, DECK + 9.4, 0));
    g.add(mesh(L - 6, 0.12, 8, M.glaze, 0, DECK + 9.85, 0));
    g.add(mesh(L + 10.2, 1.4, 0.3, M.red, 0, DECK + 9.4, 11.1), mesh(L + 10.2, 1.4, 0.3, M.red, 0, DECK + 9.4, -11.1));
  } else {
    g.add(mesh(66, 0.6, 14.5, M.white, 0, DECK + 6.2, 0));
    g.add(mesh(40, 0.1, 3, M.glaze, 0, DECK + 6.55, 0));
    g.add(mesh(66.2, 0.9, 0.3, M.red, 0, DECK + 6.2, 7.3), mesh(66.2, 0.9, 0.3, M.red, 0, DECK + 6.2, -7.3));
  }
  for (const side of [-1, 1]) g.add(mesh(L - 8, 0.08, 1.2, M.lamp, 0, DECK + (big ? 8.95 : 5.86), side * 4.9));
  g.add(mesh(34, 5, 10, M.lit, 0, 2.5, 0), mesh(34.4, 0.6, 10.4, M.white, 0, 5.3, 0));
  g.add(mesh(18, DECK - 1, 12, M.white, -8, (DECK - 1) / 2, 14));
  g.add(mesh(18.2, 2.2, 0.3, M.glass, -8, 3, 20.1));
  const stair = mesh(18, 0.8, 3.2, M.white, 9, DECK / 2, 11.5);
  stair.rotation.z = Math.atan2(DECK - 1, 16);
  g.add(stair, mesh(1.2, DECK - 1, 0.3, M.glaze, 2, (DECK - 1) / 2, 13.2));
  g.add(mesh(3.4, DECK + 6, 3.4, M.lit, 21, (DECK + 6) / 2, 9), mesh(3.8, 0.6, 3.8, M.white, 21, DECK + 6.2, 9));
  root.add(g);
  compact(g);

  // the name board floats above the canopy; the world draws it in HTML so it stays sharp
  SIGN_AT[i] = new THREE.Vector3(p.x, DECK + (big ? 17 : 13), p.z);
}
