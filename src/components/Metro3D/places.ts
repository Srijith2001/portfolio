import databahnLogo from '../../assets/logos/databahn.png';
import lynkLogo from '../../assets/logos/lynk.png';
import sastraLogo from '../../assets/logos/sastra.png';
import swiggyLogo from '../../assets/logos/swiggy.svg';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LINES } from '../../journey';
import { Chunked, M, U, building, car, frustum, gable, gopuram, lamp, logoPlate, pick, plate, rand, shade, stationSign, type Sink } from './kit';
import { DECK, END_X, LINE_MATS, STOP_X, routeZ } from './line';

/*
 * What sits around each stop, in the same matte model language: the real landmarks at Trichy and
 * Thanjavur, then a freight yard, a tech park, a kirana market, a data-centre campus, the depot and
 * the terminus with its extension waiting to be built. Towns cluster at the stations; fields between.
 */

type Rect = { x0: number; x1: number; z0: number; z1: number };
const keepOut: Rect[] = [];
const keep = (x: number, z: number, w: number, d: number) => keepOut.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });

/* ---------- the Kaveri ---------- */
const river = new THREE.CatmullRomCurve3(
  [[-120, -700], [-30, -320], [-60, -60], [-20, 160], [-70, 420], [-20, 800]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
);
const riverPts = river.getSpacedPoints(400);
const riverX = (z: number) => {
  const i = riverPts.findIndex((p) => p.z >= z);
  if (i <= 0) return riverPts[Math.max(0, i)].x;
  const a = riverPts[i - 1];
  const b = riverPts[i];
  return a.x + ((z - a.z) / (b.z - a.z || 1)) * (b.x - a.x);
};

function ribbon(curve: THREE.Curve<THREE.Vector3>, width: number, y: number, m: THREE.Material) {
  const n = 160;
  const pts = curve.getSpacedPoints(n);
  const pos: number[] = [];
  const idx: number[] = [];
  pts.forEach((p, i) => {
    const t = curve.getTangentAt(i / n);
    const nv = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(width / 2);
    pos.push(p.x + nv.x, y, p.z + nv.z, p.x - nv.x, y, p.z - nv.z);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, m);
  o.receiveShadow = true;
  return o;
}

const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  o.rotation.x = -Math.PI / 2;
  o.position.set(x, y, z);
  o.receiveShadow = true;
  return o;
};

const clear = (x: number, z: number, pad = 0) =>
  Math.abs(z - routeZ(x)) > 16 + pad &&
  (x > 200 || Math.abs(x - riverX(z)) > 40 + pad) &&
  keepOut.every((r) => x < r.x0 - pad || x > r.x1 + pad || z < r.z0 - pad || z > r.z1 + pad);

/* ---------- small things ---------- */

function truck(b: Sink, x: number, z: number, ry = 0, m = pick(M.container)) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  b.block(m, x, 1, z, 11, 3.6, 2.5, ry);
  b.block(M.white, x + c * 7, 0.6, z - s * 7, 2.6, 3, 2.4, ry);
  b.block(M.glass, x + c * 8.35, 2.2, z - s * 8.35, 0.1, 1, 2.1, ry);
  b.block(M.dark, x, 0, z, 14, 1, 2.2, ry);
}

function scooter(b: Sink, x: number, z: number, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  b.block(M.dark, x, 0.2, z, 1.8, 0.5, 0.5, ry);
  b.block(M.orange, x - c * 0.6, 0.9, z + s * 0.6, 0.8, 0.8, 0.8, ry); // the delivery bag
  b.block(M.dark, x + c * 0.2, 0.7, z - s * 0.2, 0.4, 1, 0.4, ry);
}

function tree(b: Sink, x: number, z: number, r = 2.2 + rand() * 2.6) {
  b.put(U.cyl, M.trunk, x, r * 0.4, z, 0.5, r * 0.8, 0.5);
  const q = rand();
  const m = q < 0.1 ? pick(M.bloom) : q < 0.45 ? M.tree : q < 0.8 ? M.treeDark : M.treeDeep;
  b.put(U.crown, m, x, r * 1.25, z, r, r * 0.95, r);
}

/** A coconut palm: tall bare trunk, a flat tuft of fronds. */
function palm(b: Sink, x: number, z: number) {
  const h = 9 + rand() * 6;
  b.put(U.cyl, M.trunk, x, h / 2, z, 0.55, h, 0.55);
  b.put(U.crown, M.palm, x, h + 0.4, z, 3.4, 1.1, 3.4, rand() * 3);
  b.put(U.cone, M.palm, x, h - 0.6, z, 5.2, 1.6, 5.2, rand() * 3);
}

function track(b: Sink, x0: number, x1: number, z: number) {
  const w = x1 - x0;
  b.block(M.road, (x0 + x1) / 2, 0, z, w, 0.12, 3.4);
  b.block(M.rail, (x0 + x1) / 2, 0.12, z - 0.75, w, 0.18, 0.18);
  b.block(M.rail, (x0 + x1) / 2, 0.12, z + 0.75, w, 0.18, 0.18);
}

function pylon(b: Sink, x: number, z: number, h = 34) {
  b.put(frustum(0.22), M.metal, x, h / 2, z, 5, h, 5);
  for (const [y, w] of [[h * 0.72, 14], [h * 0.86, 10]]) b.block(M.metal, x, y, z, 0.5, 0.5, w);
  b.block(M.metal, x, h, z, 0.6, 1.6, 0.6);
}

/** A floating paper label, drawn after AO like the station signs. */
function label(signs: THREE.Object3D, text: string, x: number, y: number, z: number, scale = 1) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.font = 'italic 600 64px "Overpass", sans-serif';
  const w = Math.min(500, g.measureText(text).width + 60);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath();
  g.roundRect((512 - w) / 2, 20, w, 88, 44);
  g.fill();
  g.fillStyle = '#2f6f8f';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, toneMapped: false }));
  s.scale.set(16 * scale, 4 * scale, 1);
  s.position.set(x, y, z);
  signs.add(s);
}

/* ---------- Trichy: the Rockfort and the Teppakulam ---------- */
function trichy(root: THREE.Object3D, b: Sink) {
  const R = { x: -245, z: -95 };
  keep(R.x, R.z, 120, 120);
  keep(-322, -48, 60, 60);

  let g: THREE.BufferGeometry = mergeVertices(new THREE.IcosahedronGeometry(1, 6));
  const v = new THREE.Vector3();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 4.1 + 1.3) * Math.cos(v.z * 3.7) * 0.12 + Math.sin(v.y * 6.3 + v.x * 2.2) * 0.06;
    v.multiplyScalar(1 + n);
    if (v.y < 0) v.y *= 0.2;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g = mergeVertices(g);
  g.computeVertexNormals();
  const rock = shade(new THREE.Mesh(g, M.stone));
  rock.scale.set(50, 36, 32);
  rock.position.set(R.x, 0, R.z);
  root.add(rock);

  const ray = new THREE.Raycaster();
  rock.updateMatrixWorld();
  const down = new THREE.Vector3(0, -1, 0);
  const surface = (x: number, z: number) => {
    ray.set(new THREE.Vector3(x, 200, z), down);
    const hit = ray.intersectObject(rock)[0];
    return hit ? hit.point.y : 0;
  };

  const top = { x: R.x + 5, z: R.z };
  const ty = surface(top.x, top.z) - 0.6;
  b.block(M.white, top.x, ty, top.z + 2, 9, 4.2, 7);
  b.block(M.white, top.x, ty, top.z - 4, 5.5, 5.5, 5.5);
  b.put(frustum(0.55), M.white, top.x, ty + 7, top.z - 4, 5, 3, 5);
  b.put(U.dome, M.white, top.x, ty + 8.5, top.z - 4, 3, 2.4, 3);
  b.put(U.cyl, M.dark, top.x + 4, ty + 7, top.z + 4, 0.25, 9, 0.25);

  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 10; k++) {
    const f = k / 10;
    const x = R.x - 4 + 8 * Math.sin(f * 2.4);
    const z = R.z + 31 - f * 27;
    pts.push(new THREE.Vector3(x, surface(x, z) + 1.6, z));
  }
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k];
    const c = pts[k + 1];
    const seg = shade(new THREE.Mesh(U.box, M.white));
    seg.position.copy(a).lerp(c, 0.5);
    seg.scale.set(3.4, 3, a.distanceTo(c) + 0.3);
    seg.lookAt(c);
    root.add(seg);
  }

  const mid = { x: R.x - 16, z: R.z + 12 };
  const my = surface(mid.x, mid.z) - 0.8;
  b.block(M.white, mid.x, my, mid.z, 8, 5, 8);
  b.put(frustum(0.6), M.white, mid.x, my + 6.5, mid.z, 7, 3, 7);
  b.put(U.oct, M.white, mid.x, my + 8, mid.z, 4, 3, 4);

  gopuram(b, R.x - 4, R.z + 37, 16, 9, 4);

  const T = { x: -322, z: -48 };
  for (let k = 0; k < 4; k++) b.block(M.stone, T.x, 0, T.z, 38 - k * 2.4, 1.2 - k * 0.3, 38 - k * 2.4);
  root.add(flat(28, 28, M.water, T.x, 0.34, T.z));
  for (const [dx, dz] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) b.put(U.box, M.white, T.x + dx, 2.3, T.z + dz, 0.6, 4, 0.6);
  b.block(M.white, T.x, 4, T.z, 7, 0.6, 7);
  b.put(U.dome, M.white, T.x, 4.6, T.z, 4, 3, 4);

  // a road bridge over the Kaveri, north of the metro
  const bz = -170;
  const bx = riverX(bz);
  b.block(M.concrete, bx, 4, bz, 84, 1.2, 9);
  for (const side of [-1, 1]) b.block(M.white, bx, 5.2, bz + side * 4.3, 84, 0.8, 0.3);
  for (let k = -3; k <= 3; k++) b.block(M.concrete, bx + k * 12, 0, bz, 2, 4, 6);
  for (let k = 0; k < 6; k++) car(b, bx - 30 + k * 11, bz + (k % 2 ? 2 : -2), 0, pick(M.car), 5.2);
}

/* ---------- Thanjavur: Brihadeeswara, and SASTRA's campus ---------- */
function thanjavur(root: THREE.Object3D, b: Sink) {
  const x = 250;
  const z = -120;
  keep(x, z + 10, 110, 150);
  b.block(M.temple, x, 0, z, 96, 1.2, 70);
  b.block(M.temple, x, 0, z - 35, 98, 6, 1.6);
  b.block(M.temple, x - 49, 0, z, 1.6, 6, 72);
  b.block(M.temple, x + 49, 0, z, 1.6, 6, 72);
  b.block(M.temple, x - 30, 0, z + 35, 38, 6, 1.6);
  b.block(M.temple, x + 30, 0, z + 35, 38, 6, 1.6);
  for (const [cx, cz, w, d] of [[x, z - 31, 92, 6], [x - 45, z, 6, 60], [x + 45, z, 6, 60]]) {
    b.block(M.templeDeep, cx, 4.6, cz, w, 0.7, d);
    const n = Math.round(Math.max(w, d) / 4);
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n - 0.5;
      const px = w > d ? cx + f * w : cx + (cx < x ? 2.6 : -2.6);
      const pz = w > d ? cz + 2.6 : cz + f * d;
      b.block(M.temple, px, 1.2, pz, 0.6, 3.4, 0.6);
    }
  }
  gopuram(b, x, z + 35, 20, 10, 5);
  gopuram(b, x, z + 58, 24, 11, 3);
  b.block(M.temple, x - 26, 0, z + 58, 28, 4, 1.4);
  b.block(M.temple, x + 26, 0, z + 58, 28, 4, 1.4);

  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) b.block(M.temple, x + dx, 1.2, z + 20 + dz, 0.8, 5, 0.8);
  b.block(M.templeDeep, x, 6.2, z + 20, 9, 0.8, 9);
  b.put(frustum(0.4), M.temple, x, 8, z + 20, 8, 2, 8);
  b.block(M.dark, x, 1.2, z + 20, 2, 1.6, 3.4);

  b.block(M.temple, x, 1.2, z + 2, 18, 7.5, 22);
  for (let k = -3; k <= 3; k++) {
    b.block(M.templeDeep, x + 9.1, 1.2, z + 2 + k * 3, 0.5, 7.5, 0.7);
    b.block(M.templeDeep, x - 9.1, 1.2, z + 2 + k * 3, 0.5, 7.5, 0.7);
  }
  b.block(M.templeDeep, x, 8.7, z + 2, 19, 0.7, 23);

  const vz = z - 16;
  b.block(M.templeDeep, x, 1.2, vz, 31, 3, 31);
  b.block(M.temple, x, 4.2, vz, 27, 11, 27);
  for (let k = -5; k <= 5; k++) {
    for (const [ox, oz, sx, sz] of [[k * 2.4, 13.6, 0.7, 0.3], [k * 2.4, -13.6, 0.7, 0.3], [13.6, k * 2.4, 0.3, 0.7], [-13.6, k * 2.4, 0.3, 0.7]]) {
      b.block(M.templeDeep, x + ox, 4.2, vz + oz, sx, 10.4, sz);
    }
  }
  b.block(M.templeDeep, x, 15.2, vz, 28.5, 0.9, 28.5);
  let y = 16.1;
  for (let k = 0; k < 13; k++) {
    const w = 25 - k * 1.6;
    b.put(frustum(0.97), k % 2 ? M.templeDeep : M.temple, x, y + 1.3, vz, w, 2.6, w);
    b.block(M.temple, x, y + 2.6, vz, w + 0.5, 0.5, w + 0.5);
    const e = w / 2 + 0.1;
    for (const [cx, cz] of [[e, e], [-e, e], [e, -e], [-e, -e]]) {
      b.block(M.temple, x + cx, y + 3.1, vz + cz, 1.3, 1.1, 1.3);
      b.put(U.dome, M.templeDeep, x + cx, y + 4.2, vz + cz, 1.2, 0.9, 1.2);
    }
    for (const [cx, cz, ry] of [[0, e, 0], [0, -e, 0], [e, 0, Math.PI / 2], [-e, 0, Math.PI / 2]]) {
      b.block(M.temple, x + cx, y + 3.1, vz + cz, 3.2, 1.1, 1.2, ry);
      b.put(U.barrel, M.templeDeep, x + cx, y + 4.3, vz + cz, 3.2, 0.9, 0.9, ry);
    }
    y += 3.1;
  }
  b.put(U.cyl, M.temple, x, y + 1.3, vz, 6.4, 2.6, 6.4);
  b.put(U.oct, M.temple, x, y + 2.6, vz, 9.5, 7, 9.5);
  b.put(U.cone, M.templeDeep, x, y + 7.6, vz, 1.4, 3.6, 1.4);
  b.put(U.dome, M.templeDeep, x, y + 6.2, vz, 2.2, 1.4, 2.2);

  // SASTRA: white blocks round a lawn, a portico, and the gate arch facing the station
  const cx = 400;
  const cz = -78;
  keep(cx, cz + 14, 100, 100);
  root.add(flat(64, 44, M.field[2], cx, 0.06, cz));
  const white = { body: M.white };
  building(b, cx, cz - 32, 80, 12.8, 12, white);
  building(b, cx - 40, cz, 12, 12.8, 50, white);
  building(b, cx + 40, cz, 12, 9.6, 50, white);
  building(b, cx, cz + 32, 56, 16, 12, white);
  for (let k = -3; k <= 3; k++) b.block(M.white, cx + k * 4, 0, cz + 25.4, 0.9, 9.6, 0.9);
  b.block(M.white, cx, 9.6, cz + 24.5, 30, 1, 3.5);
  const gz = cz + 48;
  b.block(M.white, cx - 13, 0, gz, 3, 11, 3);
  b.block(M.white, cx + 13, 0, gz, 3, 11, 3);
  b.block(M.white, cx, 11, gz, 30, 3.2, 3.4);
  const sign = logoPlate(sastraLogo, 29, 3.1, { pad: 0.08 });
  sign.position.set(cx, 12.6, gz + 1.75);
  root.add(sign);
  for (let k = 0; k < 9; k++) b.block(M.road, cx, 0, gz + 4 + k * 3.2, 9, 0.05, 3);
}

/* ---------- Lynk: a freight yard ---------- */
function lynk(root: THREE.Object3D, b: Sink) {
  const x = STOP_X[2];
  keep(x + 10, -118, 230, 130);
  b.block(M.road, x + 10, 0, -118, 226, 0.08, 126);
  // three ridge-roofed sheds with docks on the south face
  for (const [sx, w] of [[x - 70, 56], [x - 6, 56], [x + 58, 44]]) {
    const sz = -150;
    const d = 38;
    b.block(M.shed, sx, 0, sz, w, 8.5, d);
    for (let k = 0; k < 4; k++) gable(b, M.roof, sx, 8.5, sz - d / 2 + d / 8 + (k * d) / 4, w + 0.4, d / 4, 2.6);
    for (let k = 0; k < 4; k++) b.put(U.box, M.glaze, sx, 9.7, sz - d / 2 + d / 8 + (k * d) / 4 - 2.4, w, 0.6, 0.1);
    const docks = Math.floor(w / 9);
    for (let k = 0; k < docks; k++) {
      const dx = sx - w / 2 + 4.5 + k * 9;
      b.block(M.metal, dx, 1.3, sz + d / 2 + 0.06, 5, 4.4, 0.12);
      b.block(M.concrete, dx, 0, sz + d / 2 + 1.5, 6, 1.3, 3);
      if (rand() < 0.6) truck(b, dx, sz + d / 2 + 10, Math.PI / 2);
    }
  }
  const name = logoPlate(lynkLogo, 22, 4.8, { pad: 0.14 });
  name.position.set(x - 70, 5.6, -150 + 19 + 0.1);
  root.add(name);

  // container stacks and a gantry over them
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < 7; k++) {
      const cx = x + 40 + k * 6.6;
      const cz = -92 - r * 2.8;
      const h = 1 + Math.floor(rand() * 3);
      for (let l = 0; l < h; l++) b.block(pick(M.container), cx, l * 2.6, cz, 6.1, 2.55, 2.45);
    }
  }
  for (const gx of [x + 34, x + 92]) {
    b.block(M.yellow, gx, 0, -84, 1.2, 13, 1.2);
    b.block(M.yellow, gx, 0, -106, 1.2, 13, 1.2);
    b.block(M.yellow, gx, 13, -95, 1.4, 1.4, 24);
  }
  b.block(M.yellow, x + 63, 12.4, -95, 60, 1, 1.4);
  b.block(M.dark, x + 52, 10.4, -95, 3, 2, 3);

  // a siding with freight wagons waiting
  track(b, x - 110, x + 120, -72);
  for (let k = 0; k < 9; k++) {
    const wx = x - 90 + k * 13;
    b.block(M.dark, wx, 0.3, -72, 12, 0.8, 2.6);
    b.block(pick(M.container), wx, 1.1, -72, 11.6, 2.6, 2.5);
  }
}

/* ---------- Swiggy (web): a tech park, and the restaurant street that kept it fed ---------- */
function swiggyWeb(root: THREE.Object3D, b: Sink) {
  const x = STOP_X[3];
  keep(x, -125, 200, 130);
  b.block(M.concrete, x, 0, -125, 196, 0.1, 124);
  const towers: [number, number, number, number, number][] = [
    [x - 60, -150, 22, 46, 20],
    [x - 25, -108, 18, 30, 18],
    [x + 12, -158, 26, 64, 22],
    [x + 52, -112, 20, 38, 20],
    [x + 78, -160, 18, 28, 18],
    [x - 84, -100, 16, 22, 16],
  ];
  for (const [tx, tz, w, h, d] of towers) building(b, tx, tz, w, h, d, { glass: true, body: M.white });
  // podium and a landscaped court between the towers
  b.block(M.white, x - 10, 0, -132, 40, 5, 22);
  for (let k = 0; k < 10; k++) tree(b, x - 40 + k * 9, -88, 2.4);
  b.block(M.orange, x + 12, 64, -158, 26.4, 1.4, 22.4);
  const name = logoPlate(swiggyLogo, 24, 7.4, { pad: 0.12 });
  name.position.set(x + 12, 40, -158 + 11.2);
  root.add(name);

  // restaurant street south of the line: low shops, awnings, riders waiting for orders
  const sz = 52;
  b.block(M.road, x, 0, sz, 220, 0.06, 9);
  for (let k = 0; k < 20; k++) {
    const hx = x - 100 + k * 10.5;
    const h = 3.4 + Math.floor(rand() * 3) * 3.2;
    building(b, hx, sz + 11, 9, h, 11);
    b.block(pick(M.awning), hx, 2.6, sz + 4.8, 8.4, 0.25, 1.8);
    b.block(M.lit, hx, 0.3, sz + 5.45, 6.5, 2.1, 0.1);
    if (k % 3 === 0) lamp(b, hx, sz - 4.8);
    if (rand() < 0.7) scooter(b, hx + (rand() - 0.5) * 4, sz + 2.6, Math.PI / 2 + (rand() - 0.5) * 0.4);
    if (rand() < 0.5) scooter(b, hx + 2, sz + 1.2, Math.PI / 2);
  }
  keep(x, sz + 8, 224, 26);
  for (let k = 0; k < 10; k++) scooter(b, x - 90 + rand() * 180, sz + (rand() - 0.5) * 6, rand() < 0.5 ? 0 : Math.PI);
}

/* ---------- Swiggy (apps): a kirana market, a dark store, flats behind ---------- */
function swiggyApps(root: THREE.Object3D, b: Sink) {
  const x = STOP_X[4];
  // the market street runs north from the station, so the drone looks straight down it
  const sx = x - 24;
  const z0 = -40;
  const n = 20;
  keep(sx, z0 - (n * 8.2) / 2, 40, n * 8.2 + 10);
  b.block(M.road, sx, 0, z0 - (n * 8.2) / 2, 10, 0.06, n * 8.2 + 6);
  for (const side of [-1, 1]) {
    for (let k = 0; k < n; k++) {
      const fz = z0 - 4 - k * 8.2;
      const fx = sx + side * 11;
      const h = 3.4 + Math.floor(rand() * 3) * 3.2;
      b.block(pick(M.tones), fx, 0, fz, 12, h, 7.4);
      b.block(M.metal, fx - side * 6.05, 0.2, fz, 0.1, 2.8, 5.4); // half-open shutter
      b.block(rand() < 0.7 ? M.lit : M.dark, fx - side * 6.03, 0.2, fz, 0.1, 1.6, 5.2);
      b.block(pick(M.awning), fx - side * 7.3, 2.9, fz, 2.6, 0.22, 7);
      b.block(M.roof, fx, h, fz, 12.2, 0.5, 7.6);
      if (rand() < 0.5) b.put(U.cyl, M.tank, fx + side * 3, h + 1.3, fz + 1.5, 1.4, 1.6, 1.4);
      if (rand() < 0.6) b.block(pick(M.field), fx - side * 7.6, 0, fz - 1.5, 1.2, 0.9, 2.2); // crates of produce
    }
  }
  for (let k = 0; k < n; k += 3) lamp(b, sx + (k % 2 ? 4.6 : -4.6), z0 - 4 - k * 8.2);
  // bunting strung across the street
  for (let k = 0; k < n; k += 2) {
    for (let f = 0; f < 6; f++) b.block(pick(M.awning), sx - 4.5 + f * 1.8, 6.6 - Math.sin((f / 5) * Math.PI) * 0.8, z0 - 8 - k * 8.2, 1.2, 0.7, 0.08);
  }
  for (let k = 0; k < 16; k++) scooter(b, sx + (rand() - 0.5) * 6, z0 - 6 - rand() * (n * 8.2 - 10), rand() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
  // flats either side of the market
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) building(b, sx + side * 42, -70 - k * 34, 16, 16 + rand() * 14, 18, { tall: true });
  }
  keep(sx - 42, -120, 24, 140);
  keep(sx + 42, -120, 24, 140);

  // the dark store: a shed of shelves where the ten-minute orders get packed
  const dx = x + 70;
  const dz = -42;
  keep(dx, dz, 50, 30);
  b.block(M.shed, dx, 0, dz, 40, 8, 18);
  b.block(M.roof, dx, 8, dz, 40.3, 0.5, 18.3);
  for (let k = 0; k < 3; k++) b.block(M.metal, dx - 12 + k * 12, 0, dz + 9.06, 7, 4.2, 0.12);
  const ds = plate('dark store', 14, 2.2, { fg: '#ffffff', bg: '#2b2f36', font: '700 92px "Overpass Mono", monospace' });
  ds.position.set(dx, 6.2, dz + 9.1);
  root.add(ds);
  for (let k = 0; k < 9; k++) scooter(b, dx - 16 + k * 4, dz + 12.5, Math.PI / 2);
}

/* ---------- Databahn: data halls, a substation, the Data Lake ---------- */
function databahn(root: THREE.Object3D, signs: THREE.Object3D, b: Sink) {
  const x = STOP_X[5];
  keep(x + 10, -120, 230, 120);
  b.block(M.road, x + 10, 0, -120, 226, 0.08, 116);
  // perimeter fence
  for (const [fx, fz, w, d] of [[x + 10, -63, 226, 0.2], [x + 10, -177, 226, 0.2], [x - 103, -120, 0.2, 114], [x + 123, -120, 0.2, 114]]) {
    b.block(M.metal, fx, 0, fz, w, 2.4, d);
  }
  for (let k = 0; k < 12; k++) lamp(b, x - 100 + k * 20, -66, 0, 7);
  const halls: [number, number][] = [[x - 50, -100], [x + 30, -100], [x - 50, -150], [x + 30, -150]];
  for (const [hx, hz] of halls) {
    b.block(M.white, hx, 0, hz, 66, 11, 30);
    for (let k = 0; k < 11; k++) b.put(U.box, k % 3 ? M.glaze : M.lit, hx - 30 + k * 6, 6, hz + 15.06, 3.6, 7, 0.1); // louvres
    b.block(M.white, hx, 11, hz, 66.4, 0.6, 30.4);
    // rooftop chillers, fans up
    for (let r = 0; r < 2; r++) {
      for (let k = 0; k < 9; k++) {
        const cx = hx - 28 + k * 7;
        const cz = hz - 6 + r * 12;
        b.block(M.metal, cx, 11.6, cz, 5.6, 1.8, 8);
        b.put(U.cyl, M.dark, cx, 13.5, cz - 2, 3.6, 0.1, 3.6);
        b.put(U.cyl, M.dark, cx, 13.5, cz + 2, 3.6, 0.1, 3.6);
      }
    }
  }
  const name = logoPlate(databahnLogo, 28, 3.6, { text: 'DATABAHN', fg: '#0d2c54', pad: 0.12 });
  name.position.set(x - 50, 8.6, -100 + 15.15);
  root.add(name);
  // generators along the east side
  for (let k = 0; k < 6; k++) b.block(M.shed, x + 92, 0, -90 - k * 13, 10, 4, 7);

  // substation and the line of pylons feeding it
  const sx = x + 112;
  const szz = -38;
  keep(sx, szz, 40, 30);
  b.block(M.road, sx, 0, szz, 36, 0.1, 26);
  for (let k = 0; k < 4; k++) {
    b.block(M.metal, sx - 12 + k * 8, 0, szz, 4, 4, 3.2);
    for (const f of [-1, 0, 1]) b.put(U.cyl, M.white, sx - 12 + k * 8 + f, 5.2, szz, 0.4, 2.4, 0.4);
  }
  for (let k = 0; k < 6; k++) pylon(b, sx + 30 + k * 60, szz - 40 - k * 45);

  // the Data Lake
  const lx = x - 120;
  const lz = -230;
  keep(lx, lz, 170, 90);
  const sand = new THREE.Mesh(new THREE.CircleGeometry(1, 48), M.sand);
  sand.rotation.x = -Math.PI / 2;
  sand.scale.set(80, 42, 1);
  sand.position.set(lx, 0.05, lz);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48), M.water);
  water.rotation.x = -Math.PI / 2;
  water.scale.set(72, 35, 1);
  water.position.set(lx, 0.12, lz);
  sand.receiveShadow = water.receiveShadow = true;
  root.add(sand, water);
  label(signs, 'Data Lake', lx, 14, lz, 2.4);
}

/* ---------- The Yard: every line ends in the depot ---------- */
function yard(b: Sink) {
  const x = STOP_X[6];
  keep(x + 10, -115, 250, 140);
  b.block(M.road, x + 10, 0, -115, 246, 0.08, 136);
  const shedX = x + 80;
  LINES.forEach((line, k) => {
    const z = -62 - k * 14;
    track(b, x - 100, shedX + 40, z);
    b.block(LINE_MATS[line.id], x - 101, 0, z, 1.2, 1.4, 3.4); // buffer, in the line's colour
    // a two-car train parked on its line
    for (let c = 0; c < 2; c++) {
      const cx = x - 40 + k * 9 + c * 14.4;
      b.block(M.white, cx, 0.9, z, 14, 3.4, 3.1);
      b.block(LINE_MATS[line.id], cx, 1.5, z, 14.05, 0.45, 3.14);
      b.block(M.glass, cx, 2.8, z, 12.6, 0.9, 3.15);
      b.block(M.roof, cx, 4.3, z, 10, 0.4, 2);
      b.block(M.dark, cx - 4.4, 0.1, z, 2.6, 0.8, 2.4);
      b.block(M.dark, cx + 4.4, 0.1, z, 2.6, 0.8, 2.4);
    }
  });
  // the shed over the inner ends of the tracks
  const sz = -62 - 2.5 * 14;
  const sd = 6 * 14 + 8;
  for (let k = 0; k <= 4; k++) for (const side of [-1, 1]) b.block(M.white, shedX - 30 + k * 15, 0, sz + side * (sd / 2), 1, 10, 1);
  b.block(M.white, shedX, 10, sz, 64, 0.8, sd + 2);
  for (let k = 0; k < 6; k++) gable(b, M.roof, shedX, 10.8, sz - sd / 2 + sd / 12 + (k * sd) / 6, 64, sd / 6, 3);
  b.block(M.white, shedX + 30, 0, sz, 4, 10, sd);
  // a control tower at the throat of the yard
  b.block(M.white, x - 112, 0, -50, 8, 12, 8);
  b.block(M.lit, x - 112, 12, -50, 9, 3, 9);
  b.block(M.white, x - 112, 15, -50, 10, 0.6, 10);
}

/* ---------- Say hello: the terminus, a plaza, and the extension being built ---------- */
function hello(signs: THREE.Object3D, b: Sink) {
  const x = STOP_X[7];
  keep(x, 46, 120, 50);
  b.block(M.concrete, x, 0, 46, 116, 0.1, 46);
  for (let k = 0; k < 6; k++) {
    b.block(M.white, x - 45 + k * 18, 0, 50, 3.4, 0.8, 3.4);
    tree(b, x - 45 + k * 18, 50, 2.6);
  }
  for (let k = 0; k < 5; k++) b.block(M.white, x - 36 + k * 18, 0, 34, 6, 0.6, 1.2); // benches
  for (let k = 0; k < 7; k++) lamp(b, x - 54 + k * 18, 26, 0, 5);
  b.block(M.water, x, 0, 62, 30, 0.3, 8);

  // tower crane at the far end, over the piers
  const cx = END_X + 58;
  const cz = -20;
  keep(cx, cz, 30, 30);
  b.block(M.yellow, cx, 0, cz, 2.4, 62, 2.4);
  for (let y = 4; y < 62; y += 4) b.block(M.yellow, cx, y, cz, 2.8, 0.3, 2.8);
  b.block(M.yellow, cx + 18, 62, cz, 54, 1.6, 1.6);
  b.block(M.yellow, cx - 12, 62, cz, 18, 1.6, 1.6);
  b.block(M.concrete, cx - 18, 59, cz, 5, 3, 3);
  b.block(M.dark, cx + 2, 60, cz, 2.4, 2.4, 2.4);
  b.put(U.cyl, M.dark, cx + 30, 40, cz, 0.12, 40, 0.12);
  b.block(M.concrete, cx + 30, 18, cz, 3, 2, 3);
  // site cabins and a fence
  for (let k = 0; k < 3; k++) b.block(pick(M.container), END_X + 30 + k * 7, 0, 26, 6, 2.6, 2.5);
  b.block(M.yellow, END_X + 90, 0, 20, 150, 1.6, 0.15);
  b.block(M.yellow, END_X + 90, 0, -42, 150, 1.6, 0.15);

  const ask = stationSign('Your team?', 'Extension planned');
  ask.position.set(END_X + 40, DECK + 26, 0);
  ask.material.opacity = 0.92;
  signs.add(ask);
}

/* ---------- towns, fields and trees ---------- */
const TOWNS = [
  { x0: -450, x1: -110, dense: 0.86 },
  { x0: 150, x1: 480, dense: 0.7 },
  { x0: 720, x1: 1010, dense: 0.55 },
  { x0: 1250, x1: 1560, dense: 0.8 },
  { x0: 1790, x1: 2100, dense: 0.85 },
  { x0: 2320, x1: 2640, dense: 0.35 },
  { x0: 2890, x1: 3170, dense: 0.3 },
  { x0: 3370, x1: 3640, dense: 0.6 },
];

function towns(b: Sink) {
  const P = 15;
  for (const t of TOWNS) {
    for (let i = 0; t.x0 + i * P < t.x1; i++) {
      for (let j = 0; -240 + j * P < 200; j++) {
        const cx = t.x0 + i * P + P / 2;
        const cz = -240 + j * P + P / 2;
        const road = i % 4 === 0 || j % 5 === 0;
        if (road) {
          if (!clear(cx, cz, -12)) continue;
          b.block(M.road, cx, 0, cz, P + 0.1, 0.05, P + 0.1);
          if (rand() < 0.3) lamp(b, cx + P / 2 - 1, cz + P / 2 - 1);
          if (rand() < 0.28) {
            const along = i % 4 === 0 ? Math.PI / 2 : 0;
            const off = (rand() < 0.5 ? -1 : 1) * 2.2;
            car(b, cx + (along ? off : (rand() - 0.5) * 8), cz + (along ? (rand() - 0.5) * 8 : off), along);
          }
          continue;
        }
        // thin out towards the town edges, so they fade into fields
        const edge = Math.min(cx - t.x0, t.x1 - cx, cz + 240, 200 - cz) / 60;
        if (rand() > t.dense * Math.min(1, 0.35 + edge) || !clear(cx, cz)) continue;
        const tall = rand() < 0.12;
        const w = P - 3 - rand() * 2.5;
        const d = P - 3 - rand() * 2.5;
        building(b, cx, cz, w, tall ? 14 + rand() * 12 : 3.4 + Math.floor(rand() * 3) * 3.2, d, { tall });
      }
    }
  }
}

function fields(b: Sink) {
  const inTown = (x: number) => TOWNS.some((t) => x > t.x0 - 10 && x < t.x1 + 10);
  for (let x = -440; x < 3800; x += 26) {
    for (let z = -400; z < 330; z += 22) {
      const cx = x + 12;
      const cz = z + 10;
      const townCore = inTown(cx) && cz > -250 && cz < 210;
      if (townCore || !clear(cx, cz, -6)) continue;
      b.block(pick(M.field), cx, 0, cz, 24, 0.06, 20);
      b.block(M.ground, cx, 0, cz + 10.5, 24, 0.25, 0.6);
    }
  }
}

function trees(b: Sink) {
  for (let i = 0; i < 4600; i++) {
    const nearRiver = i < 600;
    const z = -430 + rand() * 820;
    const x = nearRiver ? riverX(z) + (rand() < 0.5 ? -1 : 1) * (34 + rand() * 14) : -460 + rand() * 4260;
    if (!nearRiver && !clear(x, z, 2)) continue;
    if (Math.abs(z - routeZ(x)) < 10) continue;
    // palms line the river banks and stand in the paddy
    if (rand() < (nearRiver ? 0.5 : 0.22)) palm(b, x, z);
    else tree(b, x, z);
  }
}

/** Village tanks dotted through the fields: still water with a sandy rim and a palm or two. */
function ponds(b: Sink) {
  for (let i = 0; i < 70; i++) {
    const x = -440 + rand() * 4200;
    const z = -420 + rand() * 780;
    const r = 10 + rand() * 14;
    if (!clear(x, z, r)) continue;
    b.put(U.disc, M.sand, x, 0.08, z, r * 2 + 5, 0.16, r * 1.6 + 5);
    b.put(U.disc, M.water, x, 0.14, z, r * 2, 0.16, r * 1.6);
    for (let k = 0; k < 3; k++) {
      const a = rand() * Math.PI * 2;
      palm(b, x + Math.cos(a) * (r + 4), z + Math.sin(a) * (r * 0.8 + 4));
    }
    keep(x, z, r * 2 + 8, r * 1.6 + 8);
  }
}

/** Low hills on the horizon, in rows that fade into the haze: the land between towns. */
function hills(root: THREE.Object3D) {
  let g: THREE.BufferGeometry = mergeVertices(new THREE.IcosahedronGeometry(1, 4));
  const v = new THREE.Vector3();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.multiplyScalar(1 + Math.sin(v.x * 5.1) * Math.cos(v.z * 4.3) * 0.08 + Math.sin(v.x * 11 + v.z * 7) * 0.03);
    if (v.y < 0) v.y = 0;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g = mergeVertices(g);
  g.computeVertexNormals();
  const hb = new Chunked(900);
  for (const [z0, n, hMin, hMax] of [[-560, 30, 22, 46], [-760, 26, 40, 80], [520, 22, 18, 36]] as const) {
    for (let k = 0; k < n; k++) {
      const x = -600 + (k + rand() * 0.6) * (4700 / n);
      const w = 90 + rand() * 120;
      hb.put(g, M.hill[k % 3], x, 0, z0 + (rand() - 0.5) * 80, w, hMin + rand() * (hMax - hMin), 50 + rand() * 50, rand() * 3);
    }
  }
  hb.flush(root);
  // trees on the near slopes
  const tb = new Chunked(900);
  for (let i = 0; i < 700; i++) {
    const x = -600 + rand() * 4700;
    const z = -540 + rand() * 60;
    const r = 3 + rand() * 3;
    tb.put(U.crown, rand() < 0.5 ? M.treeDark : M.treeDeep, x, r * 0.8, z, r, r * 0.95, r);
  }
  tb.flush(root);
}

export function buildPlaces(root: THREE.Object3D, signs: THREE.Object3D) {
  keepOut.length = 0;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(7000, 3000), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.x = 1700;
  ground.receiveShadow = true;
  root.add(ground);
  root.add(ribbon(river, 64, 0.05, M.sand), ribbon(river, 44, 0.12, M.water));

  const b = new Chunked(520);
  trichy(root, b);
  thanjavur(root, b);
  lynk(root, b);
  swiggyWeb(root, b);
  swiggyApps(root, b);
  databahn(root, signs, b);
  yard(b);
  hello(signs, b);
  ponds(b);
  towns(b);
  fields(b);
  trees(b);
  hills(root);
  b.flush(root);
}
