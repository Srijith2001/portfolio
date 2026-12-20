import type { ReactNode } from 'react';
import { lineById, type LineId, type Stop } from '../../journey';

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
  children: ReactNode;
  foot?: ReactNode;
};

/** A station board: dark sign on top, white panel below. */
const Board = ({ stop, title, meta, badge, children, foot }: BoardProps) => (
  <article className="board">
    <header className="board__head">
      <div className="board__row">
        <span className="board__code">{stop.code}</span>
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
  </article>
);

export default Board;
