import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { DESKTOP, LINES, STOPS, stopTracker, type LineId } from '../../journey';
import databahnLogo from '../../assets/logos/databahn.png';
import lynkLogo from '../../assets/logos/lynk.png';
import sastraLogo from '../../assets/logos/sastra.png';
import swiggyLogo from '../../assets/logos/swiggy.svg';
import { redraw, reseed, setNight } from './kit';
import { DECK, LINE_MATS, SIGN_AT, STOP_U, buildStation, buildViaduct, route } from './line';
import { buildPlaces } from './places';
import { buildTrain } from './train';

const DAY = { sky: '#dfe9ef', fog: [520, 1300], hemi: ['#ffffff', '#c9bfae', 1.15], sun: ['#fff3e2', 3.2], exposure: 1, ao: 0.9 } as const;
const NIGHT = { sky: '#141d30', fog: [380, 1200], hemi: ['#5d72a3', '#1a2030', 0.42], sun: ['#a3b8ff', 0.7], exposure: 1.15, ao: 0.55 } as const;
const isNight = () => document.documentElement.dataset.theme === 'dark';

/** Where the drone hangs for each stop: angle round the train (0 = due south), distance, height, look-ahead. */
const SHOTS: { a: number; r: number; h: number; dx: number }[] = [
  { a: 0.22, r: 190, h: 84, dx: -10 }, // Trichy: over the town to the Rockfort
  { a: 0.45, r: 196, h: 88, dx: -30 }, // SASTRA: back across the temple
  { a: -0.3, r: 190, h: 84, dx: 10 }, // Lynk: along the freight sheds
  { a: 0.28, r: 200, h: 92, dx: 0 }, // Swiggy: the towers, the food street below
  { a: -0.12, r: 165, h: 74, dx: -24 }, // Swiggy apps: down the market street
  { a: 0.3, r: 200, h: 92, dx: -30 }, // Databahn: halls, lake behind
  { a: -0.4, r: 196, h: 88, dx: 30 }, // Yard: into the depot
  { a: -0.2, r: 240, h: 96, dx: 45 }, // Say hello: terminus and the extension
]

/** Real logos on the station boards: a wordmark stands in for the name, a bare mark sits beside it. */
const LOGOS: Record<string, { src: string; wordmark: boolean }> = {
  sastra: { src: sastraLogo, wordmark: true },
  lynk: { src: lynkLogo, wordmark: true },
  'swiggy-web': { src: swiggyLogo, wordmark: true },
  'swiggy-apps': { src: swiggyLogo, wordmark: true },
  databahn: { src: databahnLogo, wordmark: false },
};

/** The station name boards, in HTML so the type stays sharp at any pixel ratio. */
function boards(host: HTMLElement) {
  const layer = document.createElement('div');
  layer.className = 'm3d-boards';
  layer.setAttribute('aria-hidden', 'true');
  const els = STOPS.map((stop) => {
    const el = document.createElement('div');
    el.className = 'm3d-stn';
    const logo = LOGOS[stop.id];
    const text = document.createElement('span');
    text.className = 'm3d-stn__text';
    const sub = document.createElement('small');
    sub.textContent = stop.sub;
    if (logo?.wordmark) {
      const img = document.createElement('img');
      img.className = `m3d-stn__logo m3d-stn__logo--${stop.id}`;
      img.src = logo.src;
      img.alt = '';
      text.append(img, sub);
      el.append(text);
    } else {
      const mark = logo ? document.createElement('img') : document.createElement('span');
      mark.className = logo ? 'm3d-stn__mark' : 'm3d-stn__roundel';
      if (mark instanceof HTMLImageElement && logo) {
        mark.src = logo.src;
        mark.alt = '';
      }
      const name = document.createElement('b');
      name.textContent = stop.name;
      text.append(name, sub);
      el.append(mark, text);
    }
    layer.append(el);
    return el;
  });
  host.append(layer);
  return { layer, els };
}

const smooth = (x: number) => x * x * (3 - 2 * x);
/** The train waits at the platform while its board is near the middle, and runs in between. */
const hold = (f: number) => (f < 0.12 ? 0 : f > 0.88 ? 1 : smooth((f - 0.12) / 0.76));

/**
 * Builds the model and drives it from the page: the train runs to whichever board is in the middle
 * of the screen and the drone follows it. The frame is shifted left so the subject clears the
 * column of boards on the right.
 */
export function createWorld(host: HTMLElement, onReady?: () => void) {
  reseed();
  // the composer does the antialiasing (MSAA target), so the canvas itself needs none
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  // the composer's MSAA keeps edges clean, so 1.5x is sharp enough and leaves headroom for 60fps
  const maxRatio = Math.min(1.5, window.devicePixelRatio);
  let ratio = maxRatio;
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const signs = new THREE.Scene();
  const sky = new THREE.Color(DAY.sky);
  scene.background = sky;
  const fog = new THREE.Fog(sky, DAY.fog[0], DAY.fog[1]);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 1600);

  // less sky fill, more sun: harder shadows give the model its edges
  const hemi = new THREE.HemisphereLight(DAY.hemi[0], DAY.hemi[1], DAY.hemi[2]);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(DAY.sun[0], DAY.sun[1]);
  const SUN = new THREE.Vector3(-160, 260, 180);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 220, bottom: -220, near: 10, far: 900 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.5;
  scene.add(sun, sun.target);
  // the shadow camera follows the train in whole shadow-map texels, so shadows don't swim
  const lz = SUN.clone().normalize();
  const lx = new THREE.Vector3(0, 1, 0).cross(lz).normalize();
  const ly = lz.clone().cross(lx);
  const texel = { x: 600 / 2048, y: 440 / 2048 };
  const snapped = new THREE.Vector3();

  const board = boards(host);
  buildPlaces(scene, signs);
  buildViaduct(scene);
  STOPS.forEach((_, i) => buildStation(scene, i));
  scene.traverse((o) => {
    // nothing in the model moves except the train and the sun: skip per-frame matrix work
    o.updateMatrix();
    if (o !== scene && o !== sun && o !== sun.target) o.matrixAutoUpdate = false;
  });
  const train = buildTrain(scene);

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  // ambient occlusion only once the train has stopped: it costs a second pass over the scene
  const ao = new GTAOPass(scene, camera, 1, 1);
  ao.output = GTAOPass.OUTPUT.Default;
  ao.blendIntensity = 0;
  ao.updateGtaoMaterial({ radius: 6, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 12 });
  composer.addPass(ao);
  // at night the lit windows, lamps and the train's lights glow
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.35, 0.88);
  composer.addPass(bloom);
  const signPass = new RenderPass(signs, camera);
  signPass.clear = false;
  signPass.clearDepth = true;
  composer.addPass(signPass);
  composer.addPass(new OutputPass());

  let dirty = true;
  redraw.fn = () => { dirty = true; };
  const resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    // the boards take the right-hand column; centre the subject in what is left
    const column = Math.min(520, w * 0.42);
    camera.setViewOffset(w, h, column / 2, 0, w, h);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    dirty = true;
  };
  window.addEventListener('resize', resize);
  resize();

  let aoMax: number = DAY.ao;
  const applyTheme = () => {
    const night = isNight();
    const T = night ? NIGHT : DAY;
    setNight(night);
    sky.set(T.sky);
    fog.color.set(T.sky);
    fog.near = T.fog[0];
    fog.far = T.fog[1];
    hemi.color.set(T.hemi[0]);
    hemi.groundColor.set(T.hemi[1]);
    hemi.intensity = T.hemi[2];
    sun.color.set(T.sun[0]);
    sun.intensity = T.sun[1];
    renderer.toneMappingExposure = T.exposure;
    aoMax = T.ao;
    bloom.enabled = night;
    signs.traverse((o) => {
      if (o instanceof THREE.Sprite) o.material.color.set(night ? '#d3d9e6' : '#ffffff');
    });
    dirty = true;
  };
  applyTheme();
  const themeWatch = new MutationObserver(applyTheme);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tracker = stopTracker(() => 0);
  const focus = new THREE.Vector3();
  const look = new THREE.Vector3();
  let pos = tracker.position();
  let vel = 0;
  let first = true;
  let raf = 0;
  let lastKey = '';
  let settledAt = 0;
  let last = performance.now();
  let slow = 0;

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = now - last;
    last = now;
    if (window.innerWidth < DESKTOP) return;

    // follow the scroll, with a little damping so a wheel notch glides rather than jumps
    const target = tracker.position();
    // a critically damped spring: velocity carries across wheel notches instead of restarting at each
    if (reduce.matches || first || dt > 250) {
      pos = target;
      vel = 0;
    } else {
      const w = 9; // rad/s: settles in about half a second
      for (let left = dt / 1000; left > 0; left -= 1 / 120) {
        const step = Math.min(left, 1 / 120);
        vel += (w * w * (target - pos) - 2 * w * vel) * step;
        pos += vel * step;
      }
    }
    if (Math.abs(target - pos) < 1e-4 && Math.abs(vel) < 1e-3) {
      pos = target;
      vel = 0;
    }
    const i = Math.min(STOPS.length - 2, Math.floor(pos));
    const h = hold(Math.min(1, pos - i));
    const along = THREE.MathUtils.lerp(STOP_U[i], STOP_U[i + 1], h);

    const a0 = SHOTS[i];
    const a1 = SHOTS[i + 1];
    const k = h;
    const moving = (h > 0 && h < 1) || pos !== target;
    const travel = reduce.matches ? 0 : Math.sin(Math.PI * h);
    const a = THREE.MathUtils.lerp(a0.a, a1.a, k);
    const R = THREE.MathUtils.lerp(a0.r, a1.r, k) + 34 * travel;
    const H = THREE.MathUtils.lerp(a0.h, a1.h, k) + 22 * travel;
    const dx = THREE.MathUtils.lerp(a0.dx, a1.dx, k);

    // AO fades in once the train is at a platform, and is off while it runs
    if (moving) settledAt = 0;
    else if (!settledAt) settledAt = now;
    const aoMix = settledAt ? Math.min(1, (now - settledAt) / (reduce.matches ? 1 : 450)) : 0;
    ao.enabled = aoMix > 0;
    ao.blendIntensity = aoMax * aoMix;

    // render only when something changed: an idle page costs nothing
    const key = `${along.toFixed(6)}|${a.toFixed(4)}|${R.toFixed(2)}|${H.toFixed(2)}|${aoMix.toFixed(3)}`;
    if (key === lastKey && !dirty) return;
    lastKey = key;
    dirty = false;

    // a slow GPU gets fewer pixels while the train is moving
    if (moving && dt > 0 && dt < 200) {
      slow = dt > 19 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 10 && ratio > 1) {
        ratio = Math.max(1, ratio - 0.25);
        slow = 0;
        resize();
      }
    }

    train.place(along);
    route.getPointAt(along, focus);
    camera.position.set(focus.x + Math.sin(a) * R, H, focus.z + Math.cos(a) * R);
    look.set(focus.x + dx, DECK + 6, focus.z - 45);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    placeBoards();

    const fx = focus.dot(lx);
    const fy = focus.dot(ly);
    snapped.copy(focus)
      .addScaledVector(lx, Math.round(fx / texel.x) * texel.x - fx)
      .addScaledVector(ly, Math.round(fy / texel.y) * texel.y - fy);
    sun.position.copy(snapped).add(SUN);
    sun.target.position.copy(snapped);
    sun.target.updateMatrixWorld();

    composer.render();
    if (first) {
      first = false;
      host.dataset.ready = 'true';
      onReady?.();
    }
  };
  raf = requestAnimationFrame(frame);

  const ndc = new THREE.Vector3();
  function placeBoards() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    board.els.forEach((el, i) => {
      const at = SIGN_AT[i];
      const dist = camera.position.distanceTo(at);
      ndc.copy(at).project(camera);
      const fade = THREE.MathUtils.clamp((720 - dist) / 160, 0, 1);
      if (ndc.z > 1 || fade <= 0 || Math.abs(ndc.x) > 1.3 || Math.abs(ndc.y) > 1.3) {
        el.style.opacity = '0';
        return;
      }
      const x = Math.round(((ndc.x + 1) / 2) * w);
      const y = Math.round(((1 - ndc.y) / 2) * h);
      const k = THREE.MathUtils.clamp(250 / dist, 0.55, 1.15);
      el.style.opacity = fade.toFixed(3);
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${k.toFixed(3)}) translate(-50%, -100%)`;
    });
  }

  const greyed = new THREE.Color('#d6dce3');
  return {
    setFocus(id: LineId | null) {
      for (const line of LINES) LINE_MATS[line.id].color.set(id && id !== line.id ? greyed : line.color);
      dirty = true;
    },
    dispose() {
      cancelAnimationFrame(raf);
      themeWatch.disconnect();
      tracker.dispose();
      window.removeEventListener('resize', resize);
      composer.dispose();
      target.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      board.layer.remove();
      redraw.fn = () => {};
    },
  };
}
