import { Suspense, lazy, memo, useEffect, useRef, useState } from 'react';
import { boot } from '../../boot';
import {
  DESKTOP, GHOSTS, LINES, STOPS, STOP_VERT, TRACK, VERTS, ghostPath, goToStop, journey, linePath, linesAt, mainPath, stopNormal,
  stopTracker, tenure, trainRun, useJourney, type LineId,
} from '../../journey';
import { resumeData } from '../../resumeData';
import './Map.css';

const Metro3D = lazy(() => import('../Metro3D'));

/** The 3D model is for desktops with WebGL 2. ?flat keeps the drawing. */
function wants3D() {
  if (window.innerWidth < DESKTOP) return false;
  if (new URLSearchParams(window.location.search).has('flat')) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    // hide the drawing from the first paint, so a reload never flashes the 2D map before the model
    if (gl) document.documentElement.dataset.three ??= 'loading';
    return !!gl;
  } catch {
    return false;
  }
}

const CAR = 34; // distance between carriage centres, map units
const GHOST_SPEED = 38; // map units per second

/** How long I stayed, written on the stretch of track leaving each stop (like minutes on a metro map). */
const STRETCHES: { at: [number, number]; text: string }[] = [
  { at: [680, 120], text: '4 yrs' },
  ...[
    { stop: 'lynk', at: [1000, 720] as [number, number] },
    { stop: 'swiggy-web', at: [1640, 640] as [number, number] },
    { stop: 'swiggy-apps', at: [2100, 380] as [number, number] },
    { stop: 'databahn', at: [2580, 460] as [number, number] },
  ].map(({ stop, at }) => ({ at, text: tenure(resumeData.experience[STOPS.find((s) => s.id === stop)!.job!].period) })),
];

/** Small line drawings of what is around each stop. Decorative, drawn in the map's pencil. */
const Landmarks = () => (
  <g className="lm">
    {/* Trichy: the Rockfort, with the temple on its summit */}
    <g transform="translate(-300 250)">
      <path className="lm__fill" d="M-90 0 C-82 -40 -60 -62 -36 -70 C-22 -96 14 -100 30 -78 C56 -70 78 -40 88 0 Z" />
      <path d="M-14 -84 v-22 h28 v22 M-20 -106 h40 M-10 -106 l10 -14 l10 14" />
    </g>
    <text className="geo__district" x="-420" y="320">TRICHY</text>

    {/* Thanjavur: the Brihadeeswara vimana */}
    <g transform="translate(660 -150)">
      <path className="lm__fill" d="M-70 0 h140 v-22 h-14 v-20 h-14 v-20 h-14 v-20 h-14 v-22 h-8 l-6 -18 l-6 18 h-8 v22 h-14 v20 h-14 v20 h-14 v20 h-14 z" />
      <path d="M-42 -22 h84 M-28 -42 h56 M-14 -62 h28 M-110 0 h220" />
    </g>

    {/* Lynk: a freight yard of warehouses */}
    <g transform="translate(1110 370)">
      <path className="lm__fill" d="M-70 0 v-44 l35 -22 l35 22 v44 z M4 0 v-36 l30 -18 l30 18 v36 z" />
      <path d="M-46 0 v-22 h22 v22 M22 0 v-18 h24 v18 M-96 0 h190" />
    </g>
    <text className="geo__park-label" x="1110" y="402">freight yard</text>

    {/* Swiggy: the food city skyline */}
    <g transform="translate(1180 716)">
      <path className="lm__fill" d="M-96 0 v-58 h34 v58 z M-56 0 v-104 h40 v104 z M-10 0 v-76 h30 v76 z M26 0 v-124 h44 v124 z M76 0 v-64 h28 v64 z" />
      <path d="M-46 -88 h20 M-46 -70 h20 M-46 -52 h20 M36 -106 h24 M36 -88 h24 M36 -70 h24 M36 -52 h24 M-120 0 h250" />
    </g>

    {/* Swiggy apps: a row of kirana shops under awnings */}
    <g transform="translate(1610 440)">
      <path className="lm__fill" d="M-72 0 v-40 h144 v40 z" />
      <path d="M-80 -40 h160 l-8 -18 h-144 z M-24 -58 v18 M24 -58 v18 M-56 0 v-24 h20 v24 M-10 0 v-24 h20 v24 M36 0 v-24 h20 v24" />
    </g>
    <text className="geo__park-label" x="1610" y="472">kirana market</text>

    {/* Databahn: racks in a server farm */}
    <g transform="translate(2330 520)">
      {[-66, -22, 22].map((x) => (
        <g key={x}>
          <rect className="lm__fill" x={x} y={-62} width={40} height={62} rx={4} />
          <path d={`M${x + 8} -48 h24 M${x + 8} -34 h24 M${x + 8} -20 h24`} />
        </g>
      ))}
      <path d="M-96 0 h172" />
    </g>
    <text className="geo__park-label" x="2316" y="552">server farm</text>
  </g>
);

/** Static drawing: geography, lines, stations. Only re-renders when a line is highlighted. */
const Drawing = memo(function Drawing({ focus, active }: { focus: LineId | null; active: number }) {
  return (
    <>
      <defs>
        <pattern id="grid-minor" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="var(--grid)" strokeWidth="1" />
        </pattern>
        <pattern id="grid" width="200" height="200" patternUnits="userSpaceOnUse">
          <rect width="200" height="200" fill="url(#grid-minor)" />
          <path d="M200 0H0V200" fill="none" stroke="var(--grid-major)" strokeWidth="1.5" />
        </pattern>
      </defs>
      <rect x="-2000" y="-1600" width="7600" height="4400" fill="url(#grid)" />

      {/* geography: real river between Trichy and Thanjavur, plus a couple of jokes */}
      <g className="geo">
        <path className="geo__river" d="M150 -1200 C 270 -800, 110 -420, 220 -130 S 300 260, 180 560 S 120 980, 270 1500" />
        <text className="geo__water" x="262" y="-330" transform="rotate(68 262 -330)">Kaveri</text>
        <g className="geo__bridge">
          <path d="M188 -24h66M188 24h66" />
        </g>
        <rect className="geo__park" x="300" y="-300" width="250" height="170" rx="48" />
        <text className="geo__park-label" x="425" y="-206">campus</text>
        <text className="geo__district" x="560" y="-380">THANJAVUR</text>
        <ellipse className="geo__lake" cx="2120" cy="170" rx="170" ry="84" />
        <text className="geo__water" x="2120" y="176" textAnchor="middle">Data Lake</text>
        <rect className="geo__park" x="1120" y="880" width="300" height="150" rx="56" />
        <text className="geo__park-label" x="1270" y="962">dark store</text>
        <g className="geo__sidings">
          <path d="M3020 640h190M3020 680h220M3020 720h160M3020 760h200" />
        </g>
        <text className="geo__park-label" x="3120" y="612">sidings</text>
      </g>

      <Landmarks />

      {/* the rest of the network, in grey */}
      <g className="ghosts">
        {GHOSTS.map((_, i) => <path key={i} d={ghostPath(i)} className="ghost" />)}
      </g>

      {/* skill lines, then the career line on top */}
      <g className="tracks">
        {LINES.map((l) => (
          <path
            key={l.id}
            d={linePath(l)}
            className="track"
            stroke={l.color}
            style={{ opacity: focus && focus !== l.id ? 0.14 : 1 }}
          />
        ))}
        <path d={mainPath} className="track track--main" style={{ opacity: focus ? 0.3 : 1 }} />
        {/* buffer stops at both ends */}
        <path className="buffer" d="M-140 -16v32M3340 1084v32" />
        {/* the line doesn't have to end here */}
        <path className="track track--planned" d="M3372 1100 H3392 Q3432 1100 3432 1140 V1260" />
        <g className="planned" transform="translate(3408 1214)" textAnchor="end">
          <text className="planned__kicker">Extension planned</text>
          <text className="planned__name" y="30">Your team?</text>
        </g>
      </g>

      <g className="stretches">
        {STRETCHES.map(({ at: [x, y], text }) => {
          const w = text.length * 9 + 22;
          return (
            <g key={text + x} transform={`translate(${x} ${y})`}>
              <rect x={-w / 2} y={-13} width={w} height={26} rx={13} />
              <text y={5} textAnchor="middle">{text}</text>
            </g>
          );
        })}
      </g>

      <g className="stations">
        {STOPS.map((stop, i) => {
          const [x, y] = VERTS[STOP_VERT[i]];
          const offs = [0, ...linesAt(i).map((l) => l.offset)];
          const lo = Math.min(...offs) * TRACK;
          const hi = Math.max(...offs) * TRACK;
          const n = stopNormal(i);
          const cx = x + n[0] * ((lo + hi) / 2);
          const cy = y + n[1] * ((lo + hi) / 2);
          const len = hi - lo + 24;
          const angle = (Math.atan2(n[1], n[0]) * 180) / Math.PI;
          const dim = focus && !(stop.calls?.includes(focus) || stop.kind === 'yard');
          return (
            <g
              key={stop.id}
              className={`station${i === active ? ' station--active' : ''}`}
              style={{ opacity: dim ? 0.35 : 1 }}
              onClick={() => goToStop(stop.id)}
            >
              {i === active && (
                <rect
                  className="station__pulse"
                  x={cx - len / 2 - 8}
                  y={cy - 20}
                  width={len + 16}
                  height={40}
                  rx={20}
                  transform={`rotate(${angle} ${cx} ${cy})`}
                />
              )}
              <rect
                className="station__capsule"
                x={cx - len / 2}
                y={cy - 12}
                width={len}
                height={24}
                rx={12}
                transform={`rotate(${angle} ${cx} ${cy})`}
              />
              <g transform={`translate(${x + stop.label.dx} ${y + stop.label.dy})`} textAnchor={stop.label.anchor}>
                <text className="station__name">{stop.name}</text>
                <text className="station__sub" y="22">{stop.sub}</text>
              </g>
            </g>
          );
        })}
      </g>
    </>
  );
});

const TransitMap = () => {
  const { focus, active } = useJourney();
  const svgRef = useRef<SVGSVGElement>(null);
  const worldRef = useRef<SVGGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const carsRef = useRef<(SVGGElement | null)[]>([]);
  const bubbleRef = useRef<SVGGElement>(null);
  const ghostPaths = useRef<(SVGPathElement | null)[]>([]);
  const ghostCars = useRef<(SVGGElement | null)[]>([]);
  const announceRef = useRef<HTMLDivElement>(null);
  const announceName = useRef<HTMLSpanElement>(null);
  const [three] = useState(wants3D);
  // without the model there is nothing more to wait for; with it, the model lets the loader go
  useEffect(() => {
    if (!three) boot.done();
  }, [three]);

  useEffect(() => {
    const path = pathRef.current!;
    const total = path.getTotalLength();

    // Distance along the track of each stop (stops sit on straight track, so sampling finds them exactly).
    const stopLen = STOP_VERT.map((v) => {
      const [sx, sy] = VERTS[v];
      let best = 0;
      let bestD = Infinity;
      for (let s = 0; s <= total; s += 2) {
        const p = path.getPointAtLength(s);
        const d = (p.x - sx) ** 2 + (p.y - sy) ** 2;
        if (d < bestD) { bestD = d; best = s; }
      }
      return best;
    });

    const ghostLen = ghostPaths.current.map((g) => g?.getTotalLength() ?? 0);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    // on phones the boards start below the line strip
    const tracker = stopTracker(() => document.querySelector('.pline')?.getBoundingClientRect().bottom ?? 0);
    const run = trainRun(tracker.target());
    const cam = { x: 0, y: 0, ready: false };
    let lastAnnounce = -1;
    let raf = 0;
    let last = performance.now();

    const pointAt = (s: number) => {
      const c = Math.min(total, Math.max(0, s));
      return path.getPointAtLength(c);
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = tracker.target();
      const instant = reduce.matches || !cam.ready;
      const { progress, u, from, to } = run.update(now, target, instant);
      // the 3D model covers the drawing on desktop: keep only the announce board and the stop state
      const covered = window.innerWidth >= DESKTOP && document.documentElement.dataset.three === 'on';

      if (!covered) {
        const i = Math.min(STOPS.length - 2, Math.floor(progress));
        const t = Math.min(1, progress - i);
        const along = stopLen[i] + (stopLen[i + 1] - stopLen[i]) * t;

        // three carriages, middle one sits on the platform
        for (let c = 0; c < 3; c++) {
          const s = along + CAR * (1 - c);
          const p = pointAt(s);
          const a = pointAt(s - 2);
          const b = pointAt(s + 2);
          const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          carsRef.current[c]?.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
        }
        // grey trains on the rest of the network, two cars each, alternating directions
        ghostLen.forEach((len, g) => {
          const gp = ghostPaths.current[g];
          if (!gp || !len) return;
          const run = reduce.matches ? len * (0.3 + 0.15 * g) : ((now / 1000) * GHOST_SPEED + g * 700) % (len + 400) - 200;
          for (let c = 0; c < 2; c++) {
            const s0 = Math.min(len, Math.max(0, run - c * 26));
            const s = g % 2 ? len - s0 : s0;
            const p = gp.getPointAtLength(s);
            const q = gp.getPointAtLength(Math.min(len, s + 2));
            const o = gp.getPointAtLength(Math.max(0, s - 2));
            const ang = (Math.atan2(q.y - o.y, q.x - o.x) * 180) / Math.PI;
            ghostCars.current[g * 2 + c]?.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
          }
        });

        const mid = pointAt(along);
        bubbleRef.current?.setAttribute('transform', `translate(${mid.x.toFixed(1)} ${mid.y.toFixed(1)})`);

        // camera
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const wide = vw >= DESKTOP;
        const k = instant ? 1 : 1 - Math.exp(-dt * 6);
        cam.x += (mid.x - cam.x) * k;
        cam.y += (mid.y - cam.y) * k;
        cam.ready = true;
        const travel = reduce.matches || from === to ? 0 : Math.sin(Math.PI * u);
        const base = wide ? Math.min(1.1, Math.max(0.8, vw / 1440)) : 0.6;
        const scale = base * (1 - 0.14 * travel);
        const svgH = svgRef.current?.clientHeight ?? vh;
        const ax = wide ? (vw - Math.min(520, vw * 0.42)) / 2 : vw / 2;
        const ay = wide ? vh * 0.52 : svgH * 0.56;
        worldRef.current?.setAttribute(
          'transform',
          `translate(${(ax - cam.x * scale).toFixed(1)} ${(ay - cam.y * scale).toFixed(1)}) scale(${scale.toFixed(4)})`,
        );
      }

      // "Next stop" board while the train is moving
      const moving = u > 0.04 && u < 0.92 && from !== to;
      if (announceRef.current) announceRef.current.dataset.on = moving ? 'true' : 'false';
      if (moving && lastAnnounce !== to && announceName.current) {
        lastAnnounce = to;
        announceName.current.textContent = STOPS[to].name;
      }

      journey.set({ active: target });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      tracker.dispose();
    };
  }, []);

  const toot = () => {
    const el = bubbleRef.current;
    if (!el) return;
    el.classList.remove('toot');
    void el.getBoundingClientRect(); // restart the animation
    el.classList.add('toot');
  };

  return (
    <div className="map" id="network-map" aria-hidden="true">
      <svg ref={svgRef} className="map__svg">
        <g ref={worldRef}>
          <Drawing focus={focus} active={active} />
          <path ref={pathRef} d={mainPath} fill="none" stroke="none" />
          {GHOSTS.map((_, g) => (
            <g key={g}>
              <path ref={(el) => { ghostPaths.current[g] = el; }} d={ghostPath(g)} fill="none" stroke="none" />
              {[0, 1].map((c) => (
                <g key={c} className="ghost-car" ref={(el) => { ghostCars.current[g * 2 + c] = el; }}>
                  <rect x={-12} y={-7} width={24} height={14} rx={5} />
                </g>
              ))}
            </g>
          ))}
          <g className="train" onClick={toot}>
            {[0, 1, 2].map((c) => (
              <g key={c} ref={(el) => { carsRef.current[c] = el; }}>
                <rect className="car" x={-15} y={-9} width={30} height={18} rx={6} />
                <rect className="car__win" x={-9} y={-4} width={7} height={8} rx={2} />
                <rect className="car__win" x={2} y={-4} width={7} height={8} rx={2} />
                {c === 0 && <circle className="car__lamp" cx={12} cy={0} r={2.6} />}
              </g>
            ))}
          </g>
          <g ref={bubbleRef} className="bubble">
            <rect x={-60} y={-24} width={120} height={48} fill="transparent" className="train__hit" onClick={toot} />
            <g className="bubble__inner">
              <rect x={-52} y={-78} width={104} height={36} rx={18} />
              <path d="M-8 -43 L0 -32 L8 -43Z" />
              <text x={0} y={-54} textAnchor="middle">toot toot!</text>
            </g>
          </g>
        </g>
      </svg>
      {three && (
        <Suspense fallback={null}>
          <Metro3D />
        </Suspense>
      )}
      <div ref={announceRef} className="announce" data-on="false">
        <span className="announce__label">Next stop</span>
        <span ref={announceName} className="announce__name" />
      </div>
      <div className="legend">
        <p className="legend__head">
          <span className="map__north">N ↑</span>
          <span>Network map<small>Not to scale</small></span>
        </p>
        <ul className="legend__list">
          <li><span className="legend__swatch legend__swatch--main" />Career line</li>
          {LINES.map((l) => (
            <li key={l.id} data-off={active < l.from ? 'true' : undefined}>
              <span className="legend__swatch" style={{ background: l.color }} />
              {l.name}
              <small>{active < l.from ? `from ${STOPS[l.from].name}` : ''}</small>
            </li>
          ))}
        </ul>
        <p className="legend__count">
          {LINES.filter((l) => active >= l.from).length} of {LINES.length} lines open
        </p>
      </div>
    </div>
  );
};

export default TransitMap;
