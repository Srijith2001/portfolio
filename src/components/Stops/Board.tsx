import type { ReactNode } from 'react';
import { ArrowDown } from 'lucide-react';
import { STOPS, goToStop, lineById, type LineId, type Stop } from '../../journey';

export const LineChip = ({ id }: { id: LineId }) => {
  const l = lineById[id];
  return (
    <li className="chip" style={{ ['--c' as string]: l.color }}>
      <span className="chip__dot" aria-hidden="true">{l.letter}</span>
      {l.name}
    </li>
  );
};

type BoardProps = {
  stop: Stop;
  title?: string;
  meta: ReactNode;
  badge?: ReactNode;
  /** Small pill beside the station code, e.g. how long I was there. */
  tag?: ReactNode;
  children: ReactNode;
  foot?: ReactNode;
};

/** A station board: dark sign on top, white panel below. */
/** The sign's top rule is striped in the colours of the lines that call at this stop. */
const stripe = (stop: Stop) => {
  const colors = ['#e5392b', ...(stop.calls ?? []).map((id) => lineById[id].color)];
  const w = 100 / colors.length;
  return `linear-gradient(90deg, ${colors.map((c, i) => `${c} ${i * w}% ${(i + 1) * w}%`).join(', ')})`;
};

const Board = ({ stop, title, meta, badge, tag, children, foot }: BoardProps) => (
  <article className="board">
    <header className="board__head" style={{ ['--stripe' as string]: stripe(stop) }}>
      <div className="board__row">
        <span className="board__codes">
          <span className="board__code">{stop.code}</span>
          {tag}
        </span>
        {badge}
      </div>
      <h2 className="board__title" id={`${stop.id}-title`}>{title ?? stop.name}</h2>
      <p className="board__meta">{meta}</p>
      {stop.calls && (
        <>
          <p className="visually-hidden">Lines calling here:</p>
          <ul className="chips">
            {stop.calls.map((id) => <LineChip key={id} id={id} />)}
          </ul>
        </>
      )}
    </header>
    <div className="board__body">{children}</div>
    {foot && <footer className="board__foot">{foot}</footer>}
    <NextStop stop={stop} />
  </article>
);

/** The bar at the foot of every board: ride on to the next station. */
const NextStop = ({ stop }: { stop: Stop }) => {
  const next = STOPS[STOPS.findIndex((s) => s.id === stop.id) + 1];
  if (!next) return null;
  return (
    <button type="button" className="board__next" onClick={() => goToStop(next.id)}>
      <span className="board__next-label">Next stop</span>
      <span className="board__next-name">
        {next.name} <small>{next.sub}</small>
      </span>
      <span className="board__next-go" aria-hidden="true">
        <ArrowDown size={18} strokeWidth={2.5} />
      </span>
    </button>
  );
};

export default Board;
