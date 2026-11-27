import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import ContactForm from '../ContactForm';
import { trackEvent } from '../lib/track';
import { contact } from '../data/contact';
import { profile } from '../data/profile';
import { story, GITHUB_URL } from '../data/story';
import portrait from '../assets/profile.webp';
import { createDirector } from './director';
import './home.css';

// Where each formation rests inside the pinned career chapter, as fractions of
// its scroll length. The last verb shows two shapes: piles, then a ledger.
const ARC_SCENES = 'calendar,floor,bars,piles,ledger';
const ARC_HOLDS = '0.02-0.17,0.27-0.43,0.52-0.68,0.76-0.8,0.9-1';

const splitWords = (text, language) => {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const words = [];
    for (const part of new Intl.Segmenter(language, { granularity: 'word' }).segment(text)) {
      if (part.isWordLike || words.length === 0) words.push(part.segment);
      else words[words.length - 1] += part.segment;
    }
    return words;
  }
  return text.match(/\S+\s*/g) || [text];
};

const Mark = () => (
  <svg className="hm-mark" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
    {[5, 14, 23].flatMap((y) => [5, 14, 23].map((x) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" className={x === 23 && y === 5 ? 'hm-mark-on' : undefined} />
    )))}
  </svg>
);

const State = ({ kind, label, compact = false }) => (
  <span className={`hm-state hm-state-${kind}${compact ? ' hm-state-compact' : ''}`}>
    <i aria-hidden="true" />
    <span className={compact ? 'hm-sr' : undefined}>{label}</span>
  </span>
);

const Shots = ({ shots, state }) => (
  <div className={`hm-shots hm-frame-${state}`}>
    <img className="hm-shot-main" src={shots[0].src} alt={shots[0].alt} width={shots[0].w} height={shots[0].h} loading="lazy" decoding="async" />
    <div className="hm-shot-row">
      {shots.slice(1).map((shot) => (
        <img key={shot.src} src={shot.src} alt={shot.alt} width={shot.w} height={shot.h} loading="lazy" decoding="async" />
      ))}
    </div>
  </div>
);

const Flow = ({ flow, states }) => (
  <div className="hm-flowdia">
    <ul className="hm-fl-src">
      {flow.sources.map((source) => <li key={source}>{source}</li>)}
    </ul>
    <div className="hm-fl-core">
      <strong>{flow.core}</strong>
      <span>{flow.coreNote}</span>
    </div>
    <ul className="hm-fl-out">
      {flow.outputs.map((output) => (
        <li key={output.label} className={`hm-fl-${output.state}`}>
          <State kind={output.state} label={states[output.state]} compact />
          {output.label}
        </li>
      ))}
    </ul>
  </div>
);

const Parts = ({ parts, states, boxed = false }) => (
  <ul className={boxed ? 'hm-parts hm-parts-boxed' : 'hm-parts'}>
    {parts.map((part) => (
      <li key={part.label} className={`hm-part-${part.state}`}>
        <State kind={part.state} label={states[part.state]} compact />
        {part.label}
      </li>
    ))}
  </ul>
);

const Home = () => {
  const { language, toggleLanguage, t } = useLanguage();
  const s = story[language] || story.th;
  const positioning = profile[language] || profile.th;
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointer = (event) => {
      if (!headerRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const wide = window.matchMedia('(min-width: 1000px)');
    const onWide = () => wide.matches && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    wide.addEventListener('change', onWide);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      wide.removeEventListener('change', onWide);
    };
  }, [menuOpen]);

  useEffect(() => {
    const root = rootRef.current;
    const html = document.documentElement;
    html.classList.add('hm-html');
    const director = createDirector({ root, canvas: canvasRef.current, header: headerRef.current });
    const ready = () => root.classList.add('is-ready');
    const timer = window.setTimeout(ready, 900);
    document.fonts?.ready.then(() => window.requestAnimationFrame(ready)).catch(() => {});
    return () => {
      window.clearTimeout(timer);
      director.destroy();
      html.classList.remove('hm-html');
    };
  }, []);

  const words = useMemo(() => splitWords(s.principles.text, language), [s.principles.text, language]);
  const setLanguage = (next) => {
    if (next !== language) toggleLanguage();
  };
  const timeline = t.experience.timeline;
  const edu = t.resume.education;
  const tools = t.resume.techStack;

  return (
    <div ref={rootRef} className="hm" data-lang={language}>
      <canvas ref={canvasRef} className="hm-stage" aria-hidden="true" />

      <header ref={headerRef} className="hm-top" data-room="d">
        <a className="hm-brand" href="#hero">
          <Mark />
          <span>{t.resume.name}</span>
        </a>
        <nav id="hm-nav" className="hm-nav" aria-label={s.navLabel} data-open={menuOpen || undefined}>
          {s.nav.map((item) => (
            <a key={item.id} href={`#${item.id}`} data-chapter={item.id} onClick={() => setMenuOpen(false)}>{item.label}</a>
          ))}
        </nav>
        <div className="hm-lang" role="group" aria-label={s.langLabel}>
          <button type="button" aria-pressed={language === 'th'} onClick={() => setLanguage('th')}>ไทย</button>
          <button type="button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
        </div>
        <button
          ref={menuButtonRef}
          type="button"
          className="hm-menu-btn"
          aria-controls="hm-nav"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? t.a11y.closeMenu : t.a11y.openMenu}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
        <i className="hm-prog" aria-hidden="true" />
      </header>

      {/* Start */}
      <section id="hero" className="hm-sec hm-room-d" data-room="d" data-scenes="grid">
        <div className="hm-flow hm-hero">
          <h1 className="hm-hero-h">
            {positioning.headlineLines.map((line) => (
              <span key={line} className="hm-ln"><span>{line}</span></span>
            ))}
          </h1>
          <div className="hm-hero-foot">
            <p className="hm-role">{positioning.role}</p>
            <p className="hm-hero-p">{positioning.intro}</p>
            <p className="hm-state hm-state-live"><i aria-hidden="true" /><span>{s.hero.available}</span></p>
            <div className="hm-actions">
              <Link className="hm-btn hm-btn-solid" to="/resume" onClick={() => trackEvent('cta_click', { cta: 'view_resume' })}>{s.hero.resume}</Link>
              <a className="hm-btn" href="#contact" onClick={() => trackEvent('cta_click', { cta: 'hire_me' })}>{s.hero.contact}</a>
            </div>
          </div>
          <p className="hm-hint" aria-hidden="true">
            <span className="hm-hint-pointer">{s.hero.hintPointer}</span>
            <span className="hm-hint-touch">{s.hero.hintTouch}</span>
          </p>
        </div>
      </section>

      {/* The same dots, four jobs */}
      <section
        id="arc"
        className="hm-sec hm-room-d hm-tall hm-arc"
        data-room="d"
        data-scenes={ARC_SCENES}
        data-holds={ARC_HOLDS}
        data-progress="pin"
        data-steps={s.arc.steps.length}
        style={{ '--len': 520 }}
        aria-label={s.arc.label}
      >
        <div className="hm-pin">
          <ol className="hm-steps">
            {s.arc.steps.map((step, index) => (
              <li
                key={step.verb}
                className="hm-step"
                style={{
                  '--s': index === 0 ? -1 : index / s.arc.steps.length,
                  '--e': index === s.arc.steps.length - 1 ? 2 : (index + 1) / s.arc.steps.length,
                }}
              >
                <div className="hm-step-text">
                  <p className="hm-years hm-num">{step.years}</p>
                  <h2 className="hm-verb">{step.verb}</h2>
                  <p className="hm-lead">{step.lead}</p>
                  <p className="hm-body">{step.body}</p>
                  {step.note && <p className="hm-note">{step.note}</p>}
                  <ul className="hm-places">
                    {step.places.map((place) => <li key={place}>{place}</li>)}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
          <ol className="hm-rail" aria-hidden="true">
            {s.arc.steps.map((step) => (
              <li key={step.verb}><span className="hm-num">{step.years}</span>{step.verb}</li>
            ))}
          </ol>
        </div>
      </section>

      {/* On paper: systems */}
      <section id="systems" className="hm-sec hm-room-p" data-room="p" data-scenes="holes">
        <div className="hm-flow hm-page">
          <div className="hm-page-head">
            <h2 className="hm-claim">{s.systems.title}</h2>
            <p className="hm-body">{s.systems.lead}</p>
            <ul className="hm-legend" aria-label={s.systems.legendLabel}>
              {['live', 'built', 'open'].map((kind) => (
                <li key={kind}><State kind={kind} label={s.systems.states[kind]} /></li>
              ))}
            </ul>
          </div>

          <div className="hm-items">
            {s.systems.items.map((item) => (
              <article key={item.id} className={`hm-item hm-item-${item.state}`}>
                <div className="hm-item-text">
                  <h3 className="hm-item-title">{item.title}</h3>
                  <p className="hm-item-where">{item.where}</p>
                  <State kind={item.state} label={s.systems.states[item.state]} />
                  <p className="hm-body">{item.body}</p>
                  {item.parts && item.shots && <Parts parts={item.parts} states={s.systems.states} />}
                </div>
                <div className="hm-item-visual">
                  {item.shots && <Shots shots={item.shots} state={item.state} />}
                  {item.flow && <Flow flow={item.flow} states={s.systems.states} />}
                  {item.parts && !item.shots && <Parts parts={item.parts} states={s.systems.states} boxed />}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* On paper: the ledger of ERP work */}
      <section id="coverage" className="hm-sec hm-room-p" data-room="p" data-scenes="holes">
        <div className="hm-flow hm-page">
          <h2 className="hm-claim">{s.coverage.title}</h2>
          <div className="hm-ledger" role="table" aria-label={s.coverage.title}>
            <div className="hm-ledger-head" role="row">
              {s.coverage.columns.map((column) => <span key={column} role="columnheader">{column}</span>)}
            </div>
            {s.coverage.rows.map((row) => (
              <div key={row.area} className="hm-ledger-row" role="row">
                <span className="hm-ledger-area" role="rowheader">{row.area}</span>
                <ul className="hm-ledger-lines" role="cell">
                  {row.lines.map((line) => (
                    <li key={line.text}>
                      <span>{line.text}</span>
                      <State kind={line.state} label={s.systems.statesShort[line.state]} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Marigold: what the work is held to */}
      <section
        id="principles"
        className="hm-sec hm-room-m hm-tall"
        data-room="m"
        data-scenes="bloom"
        data-progress="pin"
        data-scale={words.length + 6}
        style={{ '--len': 300 }}
        aria-label={s.principles.label}
      >
        <div className="hm-pin">
          <div className="hm-manifesto-wrap">
            <p className="hm-manifesto">
              {words.map((word, index) => (
                <span key={`${index}-${word}`} style={{ '--i': index }}>{word}</span>
              ))}
            </p>
            <p className="hm-aside">{s.principles.note}</p>
          </div>
        </div>
      </section>

      {/* On paper: history */}
      <section id="history" className="hm-sec hm-room-p" data-room="p" data-scenes="holes">
        <div className="hm-flow hm-page">
          <h2 className="hm-claim">{s.history.title}</h2>
          <div className="hm-ledger hm-ledger-history" role="table" aria-label={s.history.title}>
            <div className="hm-ledger-head" role="row">
              {s.history.columns.map((column) => <span key={column} role="columnheader">{column}</span>)}
            </div>
            {timeline.map((job) => (
              <div key={`${job.company}-${job.period}`} className="hm-ledger-row" role="row">
                <span className="hm-ledger-period" role="cell">{job.period}</span>
                <span role="cell"><strong>{job.title}</strong><span className="hm-ledger-sub">{job.company}</span></span>
                <span className="hm-ledger-type" role="cell">{job.type}</span>
              </div>
            ))}
          </div>

          <div className="hm-facts">
            <div>
              <h3 className="hm-facts-title">{s.history.educationTitle}</h3>
              <dl className="hm-dl">
                <div><dt>{edu.universityName}</dt><dd>{edu.university}</dd></div>
                <div><dt>{edu.prevUniversityName}</dt><dd>{edu.prevUniversity}</dd></div>
                <div><dt>{edu.highschoolName}</dt><dd>{edu.highschool}</dd></div>
              </dl>
            </div>
            <div>
              <h3 className="hm-facts-title">{s.history.toolsTitle}</h3>
              <dl className="hm-dl">
                {['marketing', 'design', 'ai', 'office'].map((group) => (
                  <div key={group}><dt>{s.history.toolGroups[group]}</dt><dd>{tools[group]}</dd></div>
                ))}
              </dl>
            </div>
          </div>
          <Link className="hm-btn hm-btn-solid" to="/resume" onClick={() => trackEvent('cta_click', { cta: 'view_resume' })}>{s.history.resume}</Link>
        </div>
      </section>

      {/* Back in the dark: content work, as a strip of frames */}
      <section
        id="content"
        className="hm-sec hm-room-d hm-tall hm-content"
        data-room="d"
        data-scenes="dust"
        data-progress="pin"
        style={{ '--len': 260 }}
      >
        <div className="hm-pin">
          <div className="hm-content-head">
            <h2 className="hm-claim">{s.content.title}</h2>
            <p className="hm-body">{s.content.body}</p>
            <div className="hm-actions">
              <Link className="hm-btn hm-btn-solid" to="/portfolio" onClick={() => trackEvent('cta_click', { cta: 'view_portfolio' })}>{s.content.portfolio}</Link>
              <Link className="hm-btn" to="/gallery">{s.content.gallery}</Link>
            </div>
          </div>
          <div className="hm-strip" data-strip>
            {s.content.frames.map((frame) => (
              <figure key={frame.caption} className="hm-frame">
                <img src={frame.src} alt="" width={frame.w} height={frame.h} loading="lazy" decoding="async" />
                <figcaption>{frame.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Contact, closed with a double rule */}
      <footer id="contact" className="hm-sec hm-room-d" data-room="d" data-scenes="dust,rule" data-holds="0-0.72,1-1">
        <div className="hm-flow hm-contact">
          <div className="hm-contact-main">
            <h2 className="hm-claim">{s.contact.title}</h2>
            <p className="hm-body">{s.contact.body}</p>
            <dl className="hm-dl hm-dl-contact">
              <div>
                <dt>{s.contact.phone}</dt>
                <dd>
                  {contact.phones.map(({ display, tel }) => (
                    <a key={tel} className="hm-num" href={`tel:${tel}`}>{display}</a>
                  ))}
                </dd>
              </div>
              <div>
                <dt>{s.contact.email}</dt>
                <dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd>
              </div>
              <div>
                <dt>{s.contact.location}</dt>
                <dd>{t.resume.location}</dd>
              </div>
              <div>
                <dt>{s.contact.github}</dt>
                <dd><a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">Freshair129</a></dd>
              </div>
            </dl>
            <img className="hm-portrait" src={portrait} alt={s.contact.portraitAlt} width="533" height="800" loading="lazy" decoding="async" />
          </div>
          <div className="hm-form">
            <ContactForm />
          </div>
        </div>
        <p className="hm-flow hm-foot">
          <span>{s.contact.footer}</span>
          <span>© {new Date().getFullYear()} {t.resume.name}</span>
        </p>
      </footer>
    </div>
  );
};

export default Home;
