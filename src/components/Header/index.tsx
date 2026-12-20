import { Download } from 'lucide-react';
import resumePdf from '../../assets/pdfs/resume.pdf';
import { STOPS, goToStop, useJourney } from '../../journey';
import './Header.css';

const Header = () => {
  const { active } = useJourney();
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

      <a className="btn btn--ink btn--small hdr__cv" href={resumePdf} download="Srijith-Bharadwaj-D-Resume.pdf">
        Résumé <Download size={16} strokeWidth={2.25} aria-hidden="true" />
      </a>
    </header>
  );
};

export default Header;
