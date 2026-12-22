import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Check, ChevronDown, Copy, Download } from 'lucide-react';
import { resumeData } from '../../resumeData';
import resumePdf from '../../assets/pdfs/resume.pdf';
import { LINES, STOPS, goToStop, journey, tenure, useJourney, type Stop } from '../../journey';
import { settle } from '../../motion';
import Board from './Board';
import './Stops.css';

const info = resumeData.personalInfo;
const years = info.yearsOfExperience;
const PDF_NAME = 'Srijith-Bharadwaj-D-Resume.pdf';

/** Pick out numbers like "40%" so results read at a glance. */
const emph = (text: string) =>
  text.split(/(\d+(?:\.\d+)?%)/).map((part, i) => (i % 2 ? <b key={i} className="metric">{part}</b> : part));

const Section = ({ stop, children }: { stop: Stop; children: React.ReactNode }) => (
  <section id={`stop-${stop.id}`} className={`stop stop--${stop.kind}`} aria-labelledby={`${stop.id}-title`}>
    <motion.div
      className="stop__inner"
      initial={{ opacity: 0, y: 28, rotate: -1.5 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={settle}
    >
      {children}
    </motion.div>
  </section>
);

/* ---------- 0 · the ticket ---------- */
const Ticket = ({ stop }: { stop: Stop }) => (
  <Section stop={stop}>
    <div className="ticket-wrap">
      <div className="ticket">
        <div className="ticket__main">
          <p className="ticket__kicker">Single journey · Admit one</p>
          <h1 className="ticket__name" id={`${stop.id}-title`}>
            Srijith <span>Bharadwaj D</span>
          </h1>
          <p className="ticket__lede">
            Software engineer. I build things end to end: mobile apps, the services behind them,
            and the data pipelines underneath.
          </p>
          <dl className="ticket__grid">
            <div><dt>From</dt><dd>{info.city}</dd></div>
            <div><dt>To</dt><dd>Wherever you need</dd></div>
            <div><dt>Class</dt><dd>Software Engineer 2</dd></div>
            <div><dt>On board</dt><dd>{years}+ years</dd></div>
          </dl>
        </div>
        <div className="ticket__stub" aria-hidden="true">
          <span className="ticket__mono">SB</span>
          <span className="ticket__barcode" />
          <span className="ticket__no">No. 2022·07</span>
        </div>
      </div>
    </div>
    <div className="ticket__actions">
      <button type="button" className="btn btn--ink" onClick={() => goToStop('sastra')}>
        Board the train <ArrowDown size={18} strokeWidth={2.25} aria-hidden="true" />
      </button>
      <a className="btn" href={resumePdf} download={PDF_NAME}>
        Résumé <Download size={17} strokeWidth={2.25} aria-hidden="true" />
      </a>
    </div>
    <p className="ticket__hint">Scroll to ride the line. Psst: tap the train.</p>
  </Section>
);

/* ---------- 1 · campus ---------- */
const Campus = ({ stop }: { stop: Stop }) => {
  const edu = resumeData.education;
  return (
    <Section stop={stop}>
      <Board stop={stop} meta="Thanjavur · July 2018 – May 2022" tag={<span className="board__tag">4 yrs</span>}>
        <p className="lead">
          I like building things from the ground up. For more than {years} years I’ve worked across
          the whole stack, from the first screen of a React Native app to Go services and Kafka
          pipelines moving data in real time. I care about systems that stay simple, fast and
          reliable as they grow. It started here.
        </p>
        <dl className="facts">
          <div><dt>Degree</dt><dd>B.Tech, Information &amp; Communication Technology</dd></div>
          <div><dt>GPA</dt><dd>{edu.gpa}</dd></div>
          <div><dt>Research</dt><dd>Two published papers, on physical activity adherence and personalised advisory systems.</dd></div>
        </dl>
      </Board>
    </Section>
  );
};

/* ---------- 2–5 · jobs ---------- */
/** A board shows this many wins at first, so it fits a screen; the rest open on request. */
const FIRST_WINS = 3;

const Job = ({ stop }: { stop: Stop }) => {
  const [open, setOpen] = useState(false);
  const job = resumeData.experience[stop.job!];
  const hidden = Math.max(0, job.achievements.length - FIRST_WINS);
  const current = job.period.includes('Present');
  // "Lynk Logistics (acquired by Swiggy)": keep the sign short, move the aside into the meta line
  const [, company, aside] = /^(.*?)\s*(?:\((.*)\))?$/.exec(job.company)!;
  const note = aside && aside[0].toUpperCase() + aside.slice(1);
  const teams = new Map<string, typeof job.achievements>();
  const shown: typeof job.achievements = open ? job.achievements : job.achievements.slice(0, FIRST_WINS);
  for (const a of shown) {
    const key = 'team' in a && a.team ? String(a.team) : '';
    teams.set(key, [...(teams.get(key) ?? []), a]);
  }
  return (
    <Section stop={stop}>
      <Board
        stop={stop}
        title={company}
        meta={<><strong>{job.role}</strong> · {job.period}{note && <> · {note}</>}</>}
        badge={current ? <span className="badge"><span className="badge__dot" />You are here</span> : undefined}
        tag={<span className="board__tag">{tenure(job.period)}</span>}
        foot={<><span className="foot__label">Stack</span> {job.techStack.join(' · ')}</>}
      >
        {[...teams].map(([team, items]) => (
          <div key={team || 'all'} className="team">
            {team && <h3 className="team__name">{team} team</h3>}
            <ul className="wins">
              {items.map((a) => (
                <li key={a.title}>
                  <strong>{a.title}</strong>
                  <span>{emph(a.description)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {hidden > 0 && (
          <button
            type="button"
            className={`more${open ? ' more--open' : ''}`}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Show less' : `Show ${hidden} more`}
            <ChevronDown size={16} strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}
      </Board>
    </Section>
  );
};

/* ---------- 6 · the yard ---------- */
const LANG_COLORS = ['#0098c9', '#f2b705', '#e5392b', '#3157d5', '#8a47e6'];

const Yard = ({ stop }: { stop: Stop }) => {
  const { focus } = useJourney();
  return (
    <Section stop={stop}>
      <Board stop={stop} meta="Six lines, one engineer">
        <p className="lead">
          Each line joined the route at the job where I first picked it up. Point at one to light it
          up on the map.
        </p>
        <ul className="lines">
          {LINES.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                className="line-row"
                style={{ ['--c' as string]: l.color }}
                aria-pressed={focus === l.id}
                onMouseEnter={() => journey.set({ focus: l.id })}
                onMouseLeave={() => journey.set({ focus: null })}
                onFocus={() => journey.set({ focus: l.id })}
                onBlur={() => journey.set({ focus: null })}
                onClick={() => journey.set({ focus: journey.get().focus === l.id ? null : l.id })}
              >
                <span className="chip__dot" aria-hidden="true">{l.letter}</span>
                <span className="line-row__text">
                  <span className="line-row__name">{l.name} line <small>· since {STOPS[l.from].name}</small></span>
                  <span className="line-row__items">{l.items.join(', ')}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <h3 className="team__name">What I write, by volume</h3>
        <div
          className="langbar"
          role="img"
          aria-label={resumeData.languages.map((l) => `${l.name} ${l.percent}%`).join(', ')}
        >
          {resumeData.languages.map((l, i) => (
            <span key={l.name} style={{ flexGrow: l.percent, background: LANG_COLORS[i % LANG_COLORS.length] }} />
          ))}
        </div>
        <ul className="langkey" aria-hidden="true">
          {resumeData.languages.map((l, i) => (
            <li key={l.name}>
              <span style={{ background: LANG_COLORS[i % LANG_COLORS.length] }} />
              {l.name} <b>{l.percent}%</b>
            </li>
          ))}
        </ul>
      </Board>
    </Section>
  );
};

/* ---------- 7 · end of the line ---------- */
const End = ({ stop }: { stop: Stop }) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(info.email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${info.email}`;
    }
  };

  return (
    <Section stop={stop}>
      <Board stop={stop} meta="End of the line, for now">
        <p className="lead">
          Hiring, building something, or just want to talk shop about search, data or mobile? My inbox
          is open.
        </p>
        <div className="email">
          <a href={`mailto:${info.email}`} className="email__link">{info.email}</a>
          <button
            type="button"
            className="email__copy"
            onClick={copy}
            aria-label={copied ? 'Email address copied' : 'Copy email address'}
          >
            {copied ? <Check size={18} strokeWidth={2.5} /> : <Copy size={18} strokeWidth={2} />}
          </button>
          <span className="visually-hidden" aria-live="polite">{copied ? 'Copied to clipboard' : ''}</span>
        </div>
        <div className="end__actions">
          <a className="btn btn--ink" href={info.linkedin} target="_blank" rel="noreferrer">
            LinkedIn <ArrowUpRight size={17} strokeWidth={2.25} aria-hidden="true" />
          </a>
          <a className="btn" href={resumePdf} download={PDF_NAME}>
            Résumé <Download size={17} strokeWidth={2.25} aria-hidden="true" />
          </a>
        </div>
      </Board>
      <footer className="colophon">
        <span>© {new Date().getFullYear()} {info.displayName}</span>
        <button type="button" className="colophon__top" onClick={() => goToStop('trichy')}>
          Back to Trichy ↑
        </button>
      </footer>
    </Section>
  );
};

const VIEWS = { ticket: Ticket, campus: Campus, job: Job, yard: Yard, end: End } as const;

const Stops = () => (
  <>
    {STOPS.map((stop) => {
      const View = VIEWS[stop.kind];
      return <View key={stop.id} stop={stop} />;
    })}
  </>
);

export default Stops;
