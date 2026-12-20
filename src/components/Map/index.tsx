import { memo, useEffect, useRef } from 'react';
import {
  LINES, STOPS, STOP_VERT, TRACK, VERTS, goToStop, journey, linePath, linesAt, mainPath, stopNormal, useJourney,
  type LineId,
} from '../../journey';
import './Map.css';

const CAR = 34; // distance between carriage centres, map units
const DESKTOP = 960;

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
        <text className="geo__district" x="480" y="-360">THANJAVUR</text>
        <text className="geo__district" x="-40" y="-120">TRICHY</text>
        <ellipse className="geo__lake" cx="2120" cy="170" rx="170" ry="84" />
        <text className="geo__water" x="2120" y="176" textAnchor="middle">Data Lake</text>
        <rect className="geo__park" x="1120" y="880" width="300" height="150" rx="56" />
        <text className="geo__park-label" x="1270" y="962">dark store</text>
        <g className="geo__sidings">
          <path d="M3020 640h190M3020 680h220M3020 720h160M3020 760h200" />
        </g>
        <text className="geo__park-label" x="3120" y="612">sidings</text>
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
  const announceRef = useRef<HTMLDivElement>(null);
  const announceName = useRef<HTMLSpanElement>(null);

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

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let sections: HTMLElement[] = [];
    let tops: number[] = [];
    const measure = () => {
      sections = STOPS.map((s) => document.getElementById(`stop-${s.id}`)!).filter(Boolean);
      tops = sections.map((el) => el.getBoundingClientRect().top + window.scrollY);
    };
    measure();
    const ro = new ResizeObserver(measure);
    const main = document.getElementById('main');
    if (main) ro.observe(main);
    window.addEventListener('resize', measure);

    // Each section's top crossing a band of the viewport moves the train one stop.
    const targetProgress = () => {
      const vh = window.innerHeight;
      const wide = window.innerWidth >= DESKTOP;
      const start = vh * (wide ? 0.8 : 0.96);
      const end = vh * (wide ? 0.42 : 0.6);
      let p = 0;
      for (let k = 1; k < tops.length; k++) {
        p += Math.min(1, Math.max(0, (window.scrollY + start - tops[k]) / (start - end)));
      }
      return p;
    };

    let progress = targetProgress();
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
      const tp = targetProgress();
      const instant = reduce.matches || !cam.ready;
      progress = instant ? tp : progress + (tp - progress) * (1 - Math.exp(-dt * 4.5));

      const i = Math.min(STOPS.length - 2, Math.floor(progress));
      const t = Math.min(1, progress - i);
      const eased = t * t * (3 - 2 * t); // pull away gently, brake into the platform
      const along = stopLen[i] + (stopLen[i + 1] - stopLen[i]) * eased;

      // three carriages, middle one sits on the platform
      for (let c = 0; c < 3; c++) {
        const s = along + CAR * (1 - c);
        const p = pointAt(s);
        const a = pointAt(s - 2);
        const b = pointAt(s + 2);
        const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        carsRef.current[c]?.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
      }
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
      const travel = reduce.matches ? 0 : Math.sin(Math.PI * t);
      const base = wide ? Math.min(1.1, Math.max(0.8, vw / 1440)) : 0.6;
      const scale = base * (1 - 0.14 * travel);
      const svgH = svgRef.current?.clientHeight ?? vh;
      const ax = wide ? (vw - Math.min(520, vw * 0.42)) / 2 : vw / 2;
      const ay = wide ? vh * 0.52 : svgH * 0.56;
      worldRef.current?.setAttribute(
        'transform',
        `translate(${(ax - cam.x * scale).toFixed(1)} ${(ay - cam.y * scale).toFixed(1)}) scale(${scale.toFixed(4)})`,
      );

      // "Next stop" board while the train is moving
      const moving = t > 0.06 && t < 0.94 && progress < STOPS.length - 1;
      if (announceRef.current) announceRef.current.dataset.on = moving ? 'true' : 'false';
      if (moving && lastAnnounce !== i + 1 && announceName.current) {
        lastAnnounce = i + 1;
        announceName.current.textContent = STOPS[i + 1].name;
      }

      journey.set({ active: Math.round(Math.min(STOPS.length - 1, tp)) });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', measure);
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
    <div className="map" aria-hidden="true">
      <svg ref={svgRef} className="map__svg">
        <g ref={worldRef}>
          <Drawing focus={focus} active={active} />
          <path ref={pathRef} d={mainPath} fill="none" stroke="none" />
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
      <div ref={announceRef} className="announce" data-on="false">
        <span className="announce__label">Next stop</span>
        <span ref={announceName} className="announce__name" />
      </div>
      <p className="map__note">
        <span className="map__north">N ↑</span> Map not to scale
      </p>
    </div>
  );
};

export default TransitMap;
