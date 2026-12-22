import { useEffect, useRef } from 'react';
import { boot } from '../../boot';
import { useJourney } from '../../journey';
import { createWorld } from './world';
import './Metro3D.css';

boot.step(2, 'Loading freight');

/**
 * The desktop map as a 3D architectural model. Built once fonts are in (the station signs are drawn
 * with them), faded in over a sky-coloured backdrop (the 2D drawing is hidden from first paint). The 2D map
 * keeps running underneath: it is the fallback, and it owns the announce board and the legend.
 */
export default function Metro3D() {
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<ReturnType<typeof createWorld> | null>(null);
  const { focus } = useJourney();

  useEffect(() => {
    let gone = false;
    const paint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    document.fonts.ready.then(async () => {
      boot.step(3, 'Raising the city');
      await paint(); // let the loader show its new stop before the build holds the thread
      if (gone || !host.current) return;
      try {
        world.current = createWorld(host.current, () => {
          boot.step(6, 'Clearing the signal');
          boot.done();
        });
      } catch {
        delete document.documentElement.dataset.three; // no WebGL after all: show the 2D map
        boot.done();
        return;
      }
      boot.step(5, 'Lighting the stations');
      world.current.setFocus(focus);
      document.documentElement.dataset.three = 'on';
    });
    return () => {
      gone = true;
      delete document.documentElement.dataset.three;
      world.current?.dispose();
      world.current = null;
    };
    // focus is read once at start; the effect below keeps it in step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    world.current?.setFocus(focus);
  }, [focus]);

  return <div ref={host} className="metro3d" />;
}
