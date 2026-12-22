import { useSyncExternalStore } from 'react';
import { resumeData } from './resumeData';

/*
 * The whole site is one transit line. A stop is both a station on the map and a
 * section of the page; skill "lines" join the route at the job where they first
 * appear and run alongside it until the Yard (the toolkit stop).
 */

export type LineId = 'backend' | 'web' | 'data' | 'cloud' | 'mobile' | 'security';

export type Line = {
  id: LineId;
  name: string;
  letter: string;
  color: string;
  /** Which side of the red career line it runs on, in track widths. */
  offset: number;
  /** Stop index where the line joins the route. */
  from: number;
  items: string[];
};

const s = resumeData.skills;

export const LINES: Line[] = [
  { id: 'backend', name: 'Backend', letter: 'B', color: '#0098c9', offset: 1, from: 2, items: ['Golang', ...s.backend.filter((x) => x !== 'Event-Driven Pipelines')] },
  { id: 'web', name: 'Web', letter: 'W', color: '#f2b705', offset: -1, from: 2, items: ['React.js', 'TypeScript', 'JavaScript (ES6+)', 'Redux'] },
  { id: 'data', name: 'Data', letter: 'D', color: '#11995a', offset: 2, from: 2, items: [...s.databasesMessaging, 'Event-Driven Pipelines'] },
  { id: 'cloud', name: 'Cloud & tools', letter: 'C', color: '#3157d5', offset: -2, from: 3, items: s.toolsCloud },
  { id: 'mobile', name: 'Mobile', letter: 'M', color: '#8a47e6', offset: 3, from: 4, items: ['React Native', 'Expo'] },
  { id: 'security', name: 'Security & AI', letter: 'S', color: '#e0337f', offset: -3, from: 5, items: s.dataSecurity },
];

export const lineById = Object.fromEntries(LINES.map((l) => [l.id, l])) as Record<LineId, Line>;

export type StopKind = 'ticket' | 'campus' | 'job' | 'yard' | 'end';

export type Stop = {
  id: string;
  code: string;
  name: string;
  sub: string;
  kind: StopKind;
  /** Index into resumeData.experience for job stops. */
  job?: number;
  /** Lines that actually call here (what was used at this job). */
  calls?: LineId[];
  /** Where the station name sits relative to the station, in map units. */
  label: { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' };
};

export const YARD = 6;

export const STOPS: Stop[] = [
  { id: 'trichy', code: 'TRY', name: 'Trichy', sub: 'Home · start here', kind: 'ticket', label: { dx: 0, dy: 58, anchor: 'middle' } },
  { id: 'sastra', code: 'SAS', name: 'SASTRA', sub: '2018 – 2022', kind: 'campus', label: { dx: 0, dy: -44, anchor: 'middle' } },
  { id: 'lynk', code: 'LNK', name: 'Lynk', sub: 'Intern · 2022', kind: 'job', job: 3, calls: ['backend', 'web', 'data'], label: { dx: -56, dy: 6, anchor: 'end' } },
  { id: 'swiggy-web', code: 'SWG', name: 'Swiggy', sub: 'ASDE · 2022 – 24', kind: 'job', job: 2, calls: ['web', 'cloud'], label: { dx: 0, dy: 74, anchor: 'middle' } },
  { id: 'swiggy-apps', code: 'SW1', name: 'Swiggy', sub: 'SE1 · 2024 – 26', kind: 'job', job: 1, calls: ['mobile', 'backend', 'data', 'cloud'], label: { dx: 58, dy: 40, anchor: 'start' } },
  { id: 'databahn', code: 'DBN', name: 'Databahn', sub: 'SE2 · now', kind: 'job', job: 0, calls: ['security', 'data', 'cloud'], label: { dx: 0, dy: -70, anchor: 'middle' } },
  { id: 'yard', code: 'YRD', name: 'The Yard', sub: 'Every line ends here', kind: 'yard', label: { dx: 64, dy: 6, anchor: 'start' } },
  { id: 'hello', code: 'END', name: 'Say hello', sub: 'End of the line', kind: 'end', label: { dx: 0, dy: 50, anchor: 'middle' } },
];

/* ---------- geometry: 45° metro-map route, y points down ---------- */

export type Pt = [number, number];

export const VERTS: Pt[] = [
  [-140, 0], // depot stub
  [0, 0], // Trichy
  [420, 0], // SASTRA
  [560, 0],
  [800, 240],
  [800, 420], // Lynk
  [800, 520],
  [1060, 780],
  [1300, 780], // Swiggy (web)
  [1500, 780],
  [1780, 500], // Swiggy (apps)
  [1900, 380],
  [2300, 380], // Databahn
  [2500, 380],
  [2760, 640],
  [2760, 820], // Yard
  [2760, 960],
  [2900, 1100],
  [3200, 1100], // Say hello
  [3340, 1100], // buffer stop
];

/** Vertex index of each stop. Stops always sit on straight track, never on a bend. */
export const STOP_VERT = [1, 2, 5, 8, 10, 12, 15, 18];

export const TRACK = 11; // spacing between parallel lines

const normal = (a: Pt, b: Pt): Pt => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy);
  return [-dy / l, dx / l];
};

/** Parallel copy of a polyline, mitred at the bends so the lines stay evenly spaced. */
export function offsetPolyline(pts: Pt[], d: number): Pt[] {
  return pts.map((p, i) => {
    const prev = pts[i - 1];
    const next = pts[i + 1];
    if (!prev || !next) {
      const n = prev ? normal(prev, p) : normal(p, next);
      return [p[0] + n[0] * d, p[1] + n[1] * d];
    }
    const a = normal(prev, p);
    const b = normal(p, next);
    const k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
}

const f = (n: number) => n.toFixed(1);

export function roundedPath(pts: Pt[], r = 60): string {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]];
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const c = Math.min(r, la / 2, lb / 2);
    const p1: Pt = [p[0] + ((a[0] - p[0]) / la) * c, p[1] + ((a[1] - p[1]) / la) * c];
    const p2: Pt = [p[0] + ((b[0] - p[0]) / lb) * c, p[1] + ((b[1] - p[1]) / lb) * c];
    d += ` L${f(p1[0])} ${f(p1[1])} Q${f(p[0])} ${f(p[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${f(last[0])} ${f(last[1])}`;
}

export const mainPath = roundedPath(VERTS);

export function linePath(line: Line): string {
  const pts = VERTS.slice(STOP_VERT[line.from], STOP_VERT[YARD] + 1);
  return roundedPath(offsetPolyline(pts, line.offset * TRACK));
}

/** Unit normal of the track at a stop, used to lay the station capsule across all lines. */
export function stopNormal(i: number): Pt {
  const v = STOP_VERT[i];
  return normal(VERTS[v - 1], VERTS[v + 1]);
}

export function linesAt(i: number): Line[] {
  return LINES.filter((l) => l.from <= i && i <= YARD);
}

/*
 * Ghost network: other lines on the map that the career line crosses. They make the map read like a
 * real network and carry slow grey trains; they mean nothing beyond that, so they carry no names.
 */
export const GHOSTS: Pt[][] = [
  [[-60, -1100], [-60, -220], [100, -60], [100, 240], [-60, 400], [-60, 1300]],
  [[300, 1500], [300, 900], [560, 640], [1000, 640], [1000, 200], [1200, 0], [1200, -700]],
  [[1500, 1500], [1500, 1180], [1700, 980], [2080, 980], [2300, 760], [2300, 600], [2620, 600], [2900, 320], [3700, 320]],
  [[1900, -700], [1900, -60], [2440, -60], [2620, 120], [3700, 120]],
];
export const ghostPath = (i: number) => roundedPath(GHOSTS[i], 70);

/* ---------- time spent at each stop ---------- */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const monthIndex = (s: string) => {
  const t = s.trim().toLowerCase();
  if (t.startsWith('present')) {
    const d = new Date();
    return d.getFullYear() * 12 + d.getMonth();
  }
  const [m, y] = t.split(/\s+/);
  return Number(y) * 12 + MONTHS.indexOf(m.slice(0, 3));
};

/** "July 2022 – March 2024" → "1 yr 9 mo" (both months counted, as a CV reads). */
export function tenure(period: string): string {
  const [a, b] = period.split(/\s*[–-]\s*/);
  const n = monthIndex(b) - monthIndex(a) + 1;
  const y = Math.floor(n / 12);
  const m = n % 12;
  const parts = [y ? `${y} yr${y > 1 ? 's' : ''}` : '', m ? `${m} mo` : ''].filter(Boolean);
  return parts.join(' ') || '1 mo';
}

/* ---------- following the page: which board is centred, and the train's run to it ---------- */

export const DESKTOP = 960;

/**
 * The stop is whichever board sits nearest the middle of what you can read (below the map band on
 * phones). `band` is the height of the map band at the top of the screen, 0 on desktop.
 */
export function stopTracker(band: () => number) {
  let mids: number[] = [];
  let tops: number[] = [];
  let pageH = 0;
  const measure = () => {
    pageH = document.documentElement.scrollHeight;
    const rects = STOPS.map((s) => document.getElementById(`stop-${s.id}`))
      .filter((el): el is HTMLElement => !!el)
      .map((el) => el.getBoundingClientRect());
    tops = rects.map((r) => r.top + window.scrollY);
    mids = rects.map((r) => r.top + window.scrollY + r.height / 2);
  };
  measure();
  const ro = new ResizeObserver(measure);
  const main = document.getElementById('main');
  if (main) ro.observe(main);
  window.addEventListener('resize', measure);
  /**
   * Desktop reads from mid-screen against the middle of each board. Phones read the board you are
   * in: its top has passed just under the line strip.
   */
  const frame = () => {
    const wide = window.innerWidth >= DESKTOP;
    return wide
      ? { at: mids, line: window.scrollY + window.innerHeight / 2, wide }
      : { at: tops, line: window.scrollY + band() + 32, wide };
  };
  const atEnd = () => window.scrollY + window.innerHeight >= pageH - 4; // cached: no layout per frame
  return {
    target() {
      const { at, line, wide } = frame();
      if (!at.length) return 0;
      if (atEnd()) return at.length - 1;
      let best = 0;
      if (wide) at.forEach((m, k) => { if (Math.abs(m - line) < Math.abs(at[best] - line)) best = k; });
      else at.forEach((t, k) => { if (t <= line) best = k; });
      return best;
    },
    /**
     * Where the page is between stops, as a fractional stop index (2.5 = halfway from the third
     * board to the fourth). For drawing that follows the scroll exactly.
     */
    position() {
      const { at, line } = frame();
      if (!at.length) return 0;
      if (atEnd()) return at.length - 1;
      if (line <= at[0]) return 0;
      for (let k = 0; k < at.length - 1; k++) {
        if (line <= at[k + 1]) return k + (line - at[k]) / (at[k + 1] - at[k] || 1);
      }
      return at.length - 1;
    },
    dispose() {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    },
  };
}

/**
 * The train drives itself between stops on its own clock: ease out of the platform, ease into the
 * next. Re-targeting mid-run starts from wherever it is. `u` is how far through the current run.
 */
export function trainRun(start: number) {
  const run = { from: start, to: start, at: 0, dur: 1, progress: start, u: 1 };
  return {
    state: run,
    update(now: number, target: number, instant: boolean) {
      if (target !== run.to) {
        run.from = run.progress;
        run.to = target;
        run.at = now;
        run.dur = 900 + 450 * Math.sqrt(Math.abs(target - run.progress));
      }
      run.u = instant ? 1 : Math.min(1, (now - run.at) / run.dur);
      const e = run.u < 0.5 ? 4 * run.u ** 3 : 1 - (-2 * run.u + 2) ** 3 / 2;
      run.progress = run.from + (run.to - run.from) * e;
      return run;
    },
  };
}

/* ---------- tiny shared store: which stop we're at, which line is highlighted ---------- */

type State = { active: number; focus: LineId | null };
let state: State = { active: 0, focus: null };
const subs = new Set<() => void>();

export const journey = {
  get: () => state,
  set(patch: Partial<State>) {
    const next = { ...state, ...patch };
    if (next.active === state.active && next.focus === state.focus) return;
    state = next;
    subs.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  },
};

export const useJourney = () => useSyncExternalStore(journey.subscribe, journey.get);

export function goToStop(id: string) {
  const el = document.getElementById(`stop-${id}`);
  if (!el) return;
  delete document.documentElement.dataset.sheet; // on phones, leave the map sheet for the board
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
