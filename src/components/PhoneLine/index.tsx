import { useEffect, useRef, useState } from 'react';
import { Map as MapIcon, X } from 'lucide-react';
import { LINES, STOPS, YARD, goToStop, stopTracker, useJourney } from '../../journey';
import './PhoneLine.css';

const LAST = STOPS.length - 1;
/** Where stop i sits along the strip, as a CSS length. */
const at = (i: number) => `calc(var(--pad) + (100% - 2 * var(--pad)) * ${i / LAST})`;

/** Open or close the full map, which on phones is a sheet over the page. */
function setMapSheet(open: boolean) {
  const root = document.documentElement;
  if (open) root.dataset.sheet = 'map';
  else delete root.dataset.sheet;
}

/**
 * The phone's map: the whole line as a slim strip under the header, with the train riding it as
 * the page scrolls. The full drawing opens as a sheet on request, so the boards get the screen.
 */
export default function PhoneLine() {
  const { active } = useJourney();
  const [open, setOpen] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const train = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);

  // the train follows the scroll exactly, eased a touch so a flick glides
  useEffect(() => {
    const tracker = stopTracker(() => document.querySelector('.pline')?.getBoundingClientRect().bottom ?? 0);
    const phone = window.matchMedia('(max-width: 959.98px)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pos = tracker.position();
    let last = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(100, now - last);
      last = now;
      if (!phone.matches || !track.current) return;
      const target = tracker.position();
      pos = reduce.matches ? target : pos + (target - pos) * (1 - Math.exp(-dt / 110));
      const p = pos / LAST;
      const w = track.current.clientWidth;
      const pad = 16;
      const x = pad + (w - 2 * pad) * p;
      train.current?.style.setProperty('transform', `translate3d(${x.toFixed(1)}px, 0, 0)`);
      fill.current?.style.setProperty('transform', `scaleX(${(x / w).toFixed(4)})`);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      tracker.dispose();
    };
  }, []);

  // the sheet: follow the page attribute (goToStop closes it), lock the page, Escape closes
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setOpen(root.dataset.sheet === 'map');
    const watch = new MutationObserver(sync);
    watch.observe(root, { attributes: true, attributeFilter: ['data-sheet'] });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setMapSheet(false); };
    window.addEventListener('keydown', key);
    return () => {
      watch.disconnect();
      window.removeEventListener('keydown', key);
      setMapSheet(false);
    };
  }, []);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) closer.current?.focus();
    else if (wasOpen.current) opener.current?.focus();
    wasOpen.current = open;
  }, [open]);

  const stop = STOPS[active];
  return (
    <>
      <div className="pline">
        <div className="pline__track" ref={track}>
          <span className="pline__rail" />
          <span className="pline__fill" ref={fill} />
          {LINES.map((l, k) => (
            <span
              key={l.id}
              className="pline__strand"
              style={{ left: at(l.from), right: `calc(100% - ${at(YARD)})`, top: `${27 + k * 3}px`, background: l.color }}
            />
          ))}
          <ol className="pline__stops">
            {STOPS.map((s, i) => (
              <li key={s.id} style={{ left: at(i) }}>
                <button
                  type="button"
                  className={i < active ? 'is-past' : i === active ? 'is-here' : undefined}
                  aria-label={`${s.name}, ${s.sub}`}
                  aria-current={i === active ? 'location' : undefined}
                  onClick={() => goToStop(s.id)}
                />
              </li>
            ))}
          </ol>
          <span className="pline__train" ref={train} aria-hidden="true" />
        </div>
        <div className="pline__row">
          <p className="pline__now">
            <span>Now at</span> <b>{stop.name}</b> <small>{stop.sub}</small>
          </p>
          <button
            ref={opener}
            type="button"
            className="pline__map"
            aria-expanded={open}
            aria-controls="network-map"
            onClick={() => setMapSheet(true)}
          >
            <MapIcon size={16} strokeWidth={2.25} aria-hidden="true" /> Map
          </button>
        </div>
      </div>
      <button
        ref={closer}
        type="button"
        className="pline__close"
        aria-label="Close map"
        hidden={!open}
        onClick={() => setMapSheet(false)}
      >
        <X size={20} strokeWidth={2.5} aria-hidden="true" />
      </button>
    </>
  );
}
