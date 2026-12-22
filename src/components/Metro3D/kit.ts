import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * The model-making kit: one matte material language and a handful of unit shapes (box, frustum,
 * dome, cylinder) batched into instanced meshes, so thousands of windows, tanks and shrines cost a
 * few draw calls. Everything reads as one architect's model.
 */

export const RED = '#e5392b';

const mat = (color: string, roughness = 0.88, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

export const M = {
  ground: mat('#e4e9d6', 1),
  road: mat('#dcdcd5', 1),
  sand: mat('#e6dfcf', 1, { side: THREE.DoubleSide }),
  water: mat('#b9d9e8', 0.35, { side: THREE.DoubleSide }),
  concrete: mat('#e9e7e1'),
  white: mat('#f6f5f1'),
  roof: mat('#dedbd3', 1),
  red: mat(RED, 0.6),
  yellow: mat('#f2c200', 0.6),
  glass: mat('#26303b', 0.25),
  glaze: mat('#c3ced8', 0.4),
  lit: mat('#c3ced8', 0.4), // windows that light up at night (same as glaze by day)
  lamp: mat('#f3f1ea', 0.5), // lamp heads, canopy light panels
  trainGlass: mat('#22303d', 0.2),
  cockpit: mat('#1c2632', 0.15),
  trainBody: mat('#f6f5f1', 0.35),
  headlamp: mat('#f4f1e6', 0.3),
  taillamp: mat('#b8322a', 0.4),
  curtain: mat('#aebccb', 0.3),
  tank: mat('#30353b', 0.7),
  rail: mat('#9aa0a7', 0.5),
  dark: mat('#3a3f46', 0.8),
  metal: mat('#c9ccd0', 0.55),
  stone: mat('#d8c9ae'),
  temple: mat('#d9c39b'),
  templeDeep: mat('#cbb184'),
  tree: mat('#a9cc8c'),
  treeDark: mat('#86b06e'),
  treeDeep: mat('#6f9a5e'),
  palm: mat('#93c06a'),
  trunk: mat('#9a8468'),
  bloom: [mat('#e8664a'), mat('#f2c14e'), mat('#de86b8')], // gulmohar, laburnum, bougainvillea
  terracotta: mat('#d07a52'),
  hill: [mat('#c3d3a6', 1), mat('#d3d0ac', 1), mat('#b7cb9c', 1)],
  shed: mat('#e6e4de'),
  orange: mat('#f08a3c', 0.6),
  field: [mat('#c6dea6', 1), mat('#d4e6b2', 1), mat('#e4dcaa', 1), mat('#b6d394', 1), mat('#e8e0c4', 1)],
  awning: [mat('#d9a08a'), mat('#9cc4c0'), mat('#e2c58e'), mat('#b9b4d6'), mat('#e7a9a0')],
  car: [mat('#f2f1ee', 0.5), mat('#c8ccd1', 0.5), mat('#e0b8a6', 0.5), mat('#a9b9c9', 0.5), mat('#3d4249', 0.5)],
  container: [mat('#c98d7d'), mat('#8fb0c4'), mat('#d8c08a'), mat('#9db8a0'), mat('#b7a7c9')],
  // painted houses, as South Indian towns are: chalk white, then pastels
  tones: ['#f6f2ea', '#f3f0e8', '#f4d6c6', '#cfe6e1', '#f5e5b4', '#e7d2e4', '#d9e8c4', '#f2c7b0', '#c9dcef', '#efd7a6', '#bfe0d6', '#f4cfd8'].map((c) => mat(c)),
};

/** Day or night for the whole kit: lit windows, lamps, darker water. */
export function setNight(night: boolean) {
  const glow = (m: THREE.MeshStandardMaterial, color: string, k: number) => {
    m.emissive.set(color);
    m.emissiveIntensity = night ? k : 0;
  };
  M.lit.color.set(night ? '#3a3a36' : '#c3ced8');
  glow(M.lit, '#ffbf6e', 0.95);
  M.glaze.color.set(night ? '#1f2733' : '#c3ced8');
  M.curtain.color.set(night ? '#2c3a52' : '#aebccb');
  glow(M.curtain, '#8fb4f0', 0.32);
  glow(M.lamp, '#ffd59a', 2.6);
  // the train stays readable: a soft cabin glow, the body lifted a touch off the dark
  glow(M.trainGlass, '#ffdcae', 0.22);
  glow(M.trainBody, '#8e9bb3', 0.14);
  glow(M.headlamp, '#fff6dc', 1.3);
  glow(M.taillamp, '#ff3b2b', 0.9);
  for (const m of signage) m.emissiveIntensity = night ? 0.5 : 0;
  M.water.color.set(night ? '#36557a' : '#b9d9e8');
  M.water.roughness = night ? 0.15 : 0.35;
}

export const lineMaterial = (color: string) => mat(color, 0.6);

export const shade = <T extends THREE.Object3D>(o: T) => {
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
};

export const mesh = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z);
  return o;
};

export const U = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
  oct: new THREE.SphereGeometry(0.5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), // octagonal dome, base at y=0
  dome: new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  cone: new THREE.ConeGeometry(0.5, 1, 12),
  barrel: new THREE.CylinderGeometry(0.5, 0.5, 1, 16).rotateZ(Math.PI / 2), // lying along x
  crown: new THREE.IcosahedronGeometry(1, 2),
  disc: new THREE.CylinderGeometry(0.5, 0.5, 1, 28),
  prism: new THREE.CylinderGeometry(0.5774, 0.5774, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), // gable, ridge along x, base 1 wide, 0.866 tall, centroid at origin
};

const frustums = new Map<string, THREE.BufferGeometry>();
/** Square frustum, bottom side 1, top side r, height 1, centred. The unit of gopurams and vimanas. */
export const frustum = (r: number) => {
  const key = r.toFixed(2);
  let g = frustums.get(key);
  if (!g) {
    g = new THREE.CylinderGeometry(r * Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1);
    g.rotateY(Math.PI / 4);
    frustums.set(key, g);
  }
  return g;
};

let seed = 7;
/** Same city every time: reset before building a world. */
export const reseed = (s = 7) => { seed = s; };
export const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];

/** Anything that takes instances: one Batch, or a set of them chunked by position. */
export interface Sink {
  put(geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, ry?: number): void;
  block(m: THREE.Material, x: number, y0: number, z: number, w: number, h: number, d: number, ry?: number): void;
}

/** Collects instances, then turns each shape-and-material pair into one InstancedMesh. */
export class Batch implements Sink {
  private groups = new Map<string, { geo: THREE.BufferGeometry; m: THREE.Material; list: THREE.Matrix4[] }>();
  private o = new THREE.Object3D();

  /** One instance of a unit shape centred at (x, y, z), scaled, turned ry about y. */
  put(geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) {
    const key = `${geo.uuid}|${m.uuid}`;
    let g = this.groups.get(key);
    if (!g) this.groups.set(key, (g = { geo, m, list: [] }));
    this.o.position.set(x, y, z);
    this.o.scale.set(sx, sy, sz);
    this.o.rotation.set(0, ry, 0);
    this.o.updateMatrix();
    g.list.push(this.o.matrix.clone());
  }

  /** A box given by its footprint and base height. */
  block(m: THREE.Material, x: number, y0: number, z: number, w: number, h: number, d: number, ry = 0) {
    this.put(U.box, m, x, y0 + h / 2, z, w, h, d, ry);
  }

  flush(into: THREE.Object3D) {
    for (const { geo, m, list } of this.groups.values()) {
      const im = shade(new THREE.InstancedMesh(geo, m, list.length));
      list.forEach((mx, i) => im.setMatrixAt(i, mx));
      im.computeBoundingSphere();
      into.add(im);
    }
    this.groups.clear();
  }
}

/** Batches split into strips along x, so each instanced mesh has tight bounds and off-screen strips are culled. */
export class Chunked implements Sink {
  private chunks = new Map<number, Batch>();
  private size: number;
  constructor(size = 260) {
    this.size = size;
  }
  private at(x: number) {
    const k = Math.floor(x / this.size);
    let b = this.chunks.get(k);
    if (!b) this.chunks.set(k, (b = new Batch()));
    return b;
  }
  put(geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) {
    this.at(x).put(geo, m, x, y, z, sx, sy, sz, ry);
  }
  block(m: THREE.Material, x: number, y0: number, z: number, w: number, h: number, d: number, ry = 0) {
    this.at(x).block(m, x, y0, z, w, h, d, ry);
  }
  flush(into: THREE.Object3D) {
    for (const b of this.chunks.values()) b.flush(into);
    this.chunks.clear();
  }
}

type BuildingOpts = { tall?: boolean; body?: THREE.Material; glass?: boolean };

/** A town building: glazing by floor, a parapet, a stair room and black water tanks on the roof. */
export function building(b: Sink, x: number, z: number, w: number, h: number, d: number, opts: BuildingOpts = {}) {
  const body = opts.body ?? pick(M.tones);
  b.block(body, x, 0, z, w, h, d);
  if (opts.glass) {
    // an office tower: curtain wall bands with slim spandrels
    for (let y = 1; y < h - 1; y += 3.6) {
      b.put(U.box, M.curtain, x, y + 1.3, z, w + 0.12, 2.4, d + 0.12);
    }
    b.block(M.white, x, h, z, w + 0.3, 1, d + 0.3);
    b.block(M.metal, x + w * 0.15, h + 1, z, w * 0.4, 2.2, d * 0.4);
    return;
  }
  const floors = Math.max(1, Math.floor(h / 3.2));
  for (let f = 0; f < floors; f++) {
    const y = 1.7 + f * 3.2;
    if (y > h - 0.8) break;
    const win = () => (rand() < 0.45 ? M.lit : M.glaze);
    b.put(U.box, win(), x, y, z + d / 2 + 0.06, w * 0.72, 1.05, 0.14);
    b.put(U.box, win(), x, y, z - d / 2 - 0.06, w * 0.72, 1.05, 0.14);
    b.put(U.box, win(), x + w / 2 + 0.06, y, z, 0.14, 1.05, d * 0.72);
    b.put(U.box, win(), x - w / 2 - 0.06, y, z, 0.14, 1.05, d * 0.72);
    if (opts.tall && f > 0) b.put(U.box, body, x, y - 1.1, z + d / 2 + 0.6, w * 0.8, 0.22, 1.2);
  }
  if (!opts.tall && h < 8 && rand() < 0.3) {
    // a tiled pitched roof instead of a flat terrace
    gable(b, M.terracotta, x, h, z, w + 0.8, d + 0.8, Math.min(w, d) * 0.32);
    return;
  }
  b.block(body, x, h, z, w + 0.3, 0.7, d + 0.3);
  b.block(M.roof, x, h + 0.7, z, w - 0.5, 0.06, d - 0.5);
  if (rand() < (opts.tall ? 1 : 0.4)) b.block(body, x - w * 0.22, h + 0.7, z + d * 0.18, 2.6, 2.5, 2.6);
  const tanks = opts.tall ? 2 : rand() < 0.65 ? 1 : 0;
  for (let k = 0; k < tanks; k++) b.put(U.cyl, M.tank, x + w * (0.2 - k * 0.12), h + 1.5, z - d * 0.22, 1.5, 1.6, 1.5);
  if (!opts.tall && rand() < 0.3) b.block(pick(M.awning), x, 2.6, z + d / 2 + 0.7, w * 0.85, 0.25, 1.4);
}

/** A gable roof: ridge along x (turned ry), sitting on yBase. */
export function gable(b: Sink, m: THREE.Material, x: number, yBase: number, z: number, len: number, width: number, height: number, ry = 0) {
  b.put(U.prism, m, x, yBase + height / 3, z, len, height / 0.866, width, ry);
}

/** A street lamp: pole and a head that glows at night. */
export function lamp(b: Sink, x: number, z: number, y0 = 0, h = 6) {
  b.put(U.box, M.metal, x, y0 + h / 2, z, 0.22, h, 0.22);
  b.put(U.box, M.lamp, x, y0 + h, z, 0.7, 0.28, 0.7);
}

/** A small car: body and cabin. */
export function car(b: Sink, x: number, z: number, ry = 0, m = pick(M.car), y = 0.05) {
  b.block(m, x, y, z, 4, 1.3, 1.8, ry);
  b.block(m, x - Math.cos(ry) * 0.3, y + 1.3, z + Math.sin(ry) * 0.3, 2.2, 0.8, 1.6, ry);
}

/** A Dravidian gopuram: storeys of a rectangular frustum, a barrel vault and its finials. */
export function gopuram(b: Sink, x: number, z: number, w: number, d: number, storeys: number) {
  b.block(M.temple, x, 0, z, w, 9, d);
  b.put(U.box, M.dark, x, 3, z + d / 2 + 0.05, 3.2, 6, 0.3);
  let y = 9;
  let sw = w;
  let sd = d;
  for (let k = 0; k < storeys; k++) {
    b.put(frustum(0.9), k % 2 ? M.templeDeep : M.temple, x, y + 1.6, z, sw, 3.2, sd);
    b.block(M.temple, x, y + 3.2, z, sw * 0.92, 0.4, sd * 0.92);
    for (const f of [-0.33, 0, 0.33]) b.put(U.box, M.templeDeep, x + f * sw, y + 1.2, z + sd * 0.46, 1.2, 1.6, 0.6);
    y += 3.6;
    sw *= 0.86;
    sd *= 0.8;
  }
  b.put(U.barrel, M.temple, x, y + 1.2, z, sw, sd * 0.7, sd * 0.7);
  for (const f of [-0.35, 0, 0.35]) b.put(U.cone, M.templeDeep, x + f * sw, y + 2 + sd * 0.35, z, 0.7, 1.6, 0.7);
}

/** A canvas texture with text, for signs and building names. */
export function textPlate(text: string, opts: { fg?: string; bg?: string; w?: number; h?: number; font?: string } = {}) {
  const c = document.createElement('canvas');
  c.width = opts.w ?? 1024;
  c.height = opts.h ?? 160;
  const g = c.getContext('2d')!;
  g.fillStyle = opts.bg ?? '#f6f5f1';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = opts.fg ?? '#121722';
  g.font = opts.font ?? `800 ${Math.round(c.height * 0.62)}px "Bricolage Grotesque", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A flat sign facing +z (or turned by ry), e.g. a name on a building. */
export function plate(text: string, w: number, h: number, opts: Parameters<typeof textPlate>[1] = {}) {
  const ratio = w / h;
  const t = textPlate(text, { w: 1024, h: Math.round(1024 / ratio), ...opts });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
}

/** Set by the world: asks for a fresh frame once an image has arrived. */
export const redraw = { fn: () => {} };
/** Company signage, which lights up at night. */
const signage: THREE.MeshStandardMaterial[] = [];

/**
 * A sign on a building carrying a real logo, drawn contained on a plain board, with an optional
 * name set beside it (for a mark that is only a symbol).
 */
export function logoPlate(src: string, w: number, h: number, opts: { bg?: string; text?: string; fg?: string; pad?: number } = {}) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d')!;
  g.fillStyle = opts.bg ?? '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const img = new Image();
  img.onload = () => {
    const pad = (opts.pad ?? 0.16) * c.height;
    const boxH = c.height - pad * 2;
    let boxW = c.width - pad * 2;
    let x0 = pad;
    if (opts.text) {
      g.font = `800 ${Math.round(boxH * 0.62)}px "Bricolage Grotesque", sans-serif`;
      const tw = g.measureText(opts.text).width;
      const iw = boxH * (img.width / img.height || 1);
      x0 = (c.width - (iw + boxH * 0.3 + tw)) / 2;
      boxW = iw;
      g.fillStyle = opts.fg ?? '#121722';
      g.textBaseline = 'middle';
      g.fillText(opts.text, x0 + iw + boxH * 0.3, c.height / 2 + boxH * 0.04);
    }
    const k = Math.min(boxW / (img.width || 1), boxH / (img.height || 1));
    const dw = (img.width || 1) * k;
    const dh = (img.height || 1) * k;
    g.drawImage(img, opts.text ? x0 : (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    t.needsUpdate = true;
    redraw.fn();
  };
  img.src = src;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissiveMap: t, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
  signage.push(m);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

/** The station sign that floats over each platform: roundel, name, and what happened there. */
export function stationSign(name: string, sub: string) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 300;
  const g = c.getContext('2d')!;
  g.font = '800 120px "Bricolage Grotesque", sans-serif';
  const nameW = g.measureText(name).width;
  g.font = '600 54px "Overpass Mono", monospace';
  const subW = g.measureText(sub).width;
  const w = Math.min(1000, Math.max(nameW, subW) + 320);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.roundRect(12, 12, w, 276, 60);
  g.fill();
  g.lineWidth = 16;
  g.strokeStyle = '#121722';
  g.stroke();
  g.fillStyle = RED;
  g.beginPath();
  g.arc(150, 150, 82, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.fillRect(52, 132, 196, 36);
  g.fillStyle = '#121722';
  g.font = '800 120px "Bricolage Grotesque", sans-serif';
  g.fillText(name, 270, 160);
  g.fillStyle = '#2f3846';
  g.font = '600 54px "Overpass Mono", monospace';
  g.fillText(sub, 274, 236);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, toneMapped: false }));
  s.scale.set(30, 8.8, 1);
  s.center.set(((w + 24) / 2) / 1024, 0.5);
  return s;
}

/**
 * Merge a group's plain meshes into one mesh per material, in the group's own space. A station is
 * ~100 boxes; drawn one by one that is 100 draw calls per pass.
 */
export function compact(group: THREE.Object3D) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const gone: THREE.Mesh[] = [];
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || Array.isArray(o.material) || o === group) return;
    const g = o.geometry.index ? o.geometry.clone() : null;
    if (!g) return;
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const list = byMat.get(o.material) ?? [];
    list.push(g);
    byMat.set(o.material, list);
    gone.push(o);
  });
  for (const o of gone) o.removeFromParent();
  for (const [m, list] of byMat) {
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (merged) group.add(shade(new THREE.Mesh(merged, m)));
  }
}
