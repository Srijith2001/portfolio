import { Download, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import resumePdf from '../../assets/pdfs/resume.pdf';
import { STOPS, goToStop, useJourney } from '../../journey';
import './Header.css';

type Theme = 'light' | 'dark';

function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'));
  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    root.classList.add('theme-fade');
    root.dataset.theme = next;
    document.querySelector<HTMLMetaElement>('meta[name=theme-color]')?.setAttribute('content', next === 'dark' ? '#0c111b' : '#eef1f4');
    try { localStorage.setItem('theme', next); } catch { /* private mode: still switches */ }
    window.setTimeout(() => root.classList.remove('theme-fade'), 450);
    setTheme(next);
  };
  return { theme, toggle };
}

const Header = () => {
  const { active } = useJourney();
  const { theme, toggle } = useTheme();
  return (
    <header className="hdr">
      <a
        className="hdr__logo"
        href="#stop-trichy"
        onClick={(e) => { e.preventDefault(); goToStop('trichy'); }}
      >
        <span className="hdr__roundel" aria-hidden="true">SB</span>
        <span className="hdr__name">Srijith’s line</span>
      </a>

      <nav className="hdr__nav" aria-label="Stops">
        <ol className="strip">
          {STOPS.map((s, i) => (
            <li key={s.id} className={i < active ? 'is-past' : undefined}>
              <a
                href={`#stop-${s.id}`}
                aria-current={i === active ? 'location' : undefined}
                onClick={(e) => { e.preventDefault(); goToStop(s.id); }}
              >
                <span className="strip__dot" aria-hidden="true" />
                <span className="strip__tip">{s.name}{s.kind === 'job' ? ` · ${s.sub.split(' · ')[0]}` : ''}</span>
              </a>
            </li>
          ))}
        </ol>
        <p className="strip__now" aria-hidden="true">
          <span>Now at</span> {STOPS[active].name}
        </p>
      </nav>

      <div className="hdr__end">
        <button
          type="button"
          className="hdr__theme"
          onClick={toggle}
          aria-label={theme === 'dark' ? 'Switch to day' : 'Switch to night'}
          title={theme === 'dark' ? 'Day' : 'Night'}
        >
          {theme === 'dark' ? <Sun size={18} strokeWidth={2.25} aria-hidden="true" /> : <Moon size={18} strokeWidth={2.25} aria-hidden="true" />}
        </button>

        <a className="btn btn--ink btn--small hdr__cv" href={resumePdf} download="Srijith-Bharadwaj-D-Resume.pdf">
          Résumé <Download size={16} strokeWidth={2.25} aria-hidden="true" />
        </a>
      </div>
    </header>
  );
};

export default Header;
