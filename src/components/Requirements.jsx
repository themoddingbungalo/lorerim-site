import { useEffect, useRef, useState } from 'react';
import { LINKS } from '../config.js';
import { REQUIREMENTS as R } from '../content/home.js';
import Icon, { Key } from './Icons.jsx';
import Reveal, { Count, Rise, useInView } from './Reveal.jsx';

// The key hints under the panels, like the button hints at the bottom of a Norden menu. The keys
// work while the section is on screen.
const HINTS = [
  { key: 'Enter', code: 'Enter', label: 'Full install guide', href: LINKS.readme },
  { key: 'F', code: 'KeyF', label: 'FAQs', href: LINKS.faq },
  { key: 'D', code: 'KeyD', label: 'Get support on Discord', href: LINKS.discord, external: true },
];

function verdict(gpu, drive) {
  if (!gpu || !drive) return null;
  if (drive === 'hdd') return 'hdd';
  if (gpu === 'low') return 'low';
  return gpu === 'high' && drive === 'm2' ? 'ultra' : 'default';
}

/** Two radio groups that suggest a profile. */
function Picker() {
  const [choice, setChoice] = useState({ gpu: null, drive: null });
  const v = verdict(choice.gpu, choice.drive);
  const [title, text] = v ? R.picker.verdicts[v] : [];
  return (
    <>
      <header className="panel__head">
        <Icon name="help" size={16} />
        <span>Which profile?</span>
      </header>
      <div className="picker__body">
        {['gpu', 'drive'].map((group) => (
          <fieldset className="picker__group" key={group}>
            <legend>{R.picker[group].label}</legend>
            {R.picker[group].options.map((o) => (
              <label key={o.id} className={`picker__opt ${choice[group] === o.id ? 'is-on' : ''}`}>
                <input
                  type="radio"
                  name={`picker-${group}`}
                  value={o.id}
                  checked={choice[group] === o.id}
                  onChange={() => setChoice((c) => ({ ...c, [group]: o.id }))}
                />
                <span>{o.label}</span>
              </label>
            ))}
          </fieldset>
        ))}
        <div className={`picker__verdict picker__verdict--${v ?? 'none'}`} aria-live="polite">
          {v ? (
            <>
              <b>{title}</b>
              <span>{text}</span>
            </>
          ) : (
            <span>Pick both to see which profile suits your PC.</span>
          )}
        </div>
      </div>
    </>
  );
}

/** Laid out like one of Norden's inventory menus: a list panel, a detail panel, key hints below. */
export default function Requirements() {
  const [barRef, barSeen] = useInView();
  const root = useRef(null);
  const { total, parts } = R.storage;
  const storageLabel = `${total} GB in total: ${parts.map((p) => `${p.size} GB ${p.label.toLowerCase()} (${p.note})`).join(', ')}.`;

  // Enter / F / D follow the hints while the section is on screen, unless you're typing or a
  // link or button has focus (where Enter already does something).
  useEffect(() => {
    let onScreen = false;
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting), { threshold: 0.25 });
    io.observe(root.current);
    const onKey = (e) => {
      if (!onScreen || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return;
      const el = document.activeElement;
      if (el && el !== document.body && el.matches('a, button, input, select, textarea, [contenteditable], [tabindex]')) return;
      const hint = HINTS.find((h) => h.code === e.code);
      if (!hint) return;
      e.preventDefault();
      if (hint.external) window.open(hint.href, '_blank', 'noopener');
      else window.location.href = hint.href;
    };
    window.addEventListener('keydown', onKey);
    return () => {
      io.disconnect();
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <section className="reqs" id="requirements" ref={root}>
      <div className="wrap">
        <Reveal kind="fade" className="kicker">
          {R.kicker}
        </Reveal>
        <Rise text={R.title} className="section-title" />
        <Reveal as="p" className="chapter__lead reqs__lead" delay={100}>
          {R.lead}
        </Reveal>
        <ul className="points points--row">
          {R.points.map(([label, text], i) => (
            <Reveal as="li" delay={160 + i * 70} key={label}>
              <b>{label}</b>
              <span>{text}</span>
            </Reveal>
          ))}
        </ul>

        <div className="reqs__grid">
          <Reveal kind="left" className="panel">
            <header className="panel__head">
              <Icon name="menu" size={16} />
              <span>Essentials</span>
              <small>Any profile</small>
            </header>
            <ul className="list">
              {R.essentials.map((item, i) => (
                <li className="list__row" key={item.name} style={{ '--i': i }}>
                  <i className="list__mark" />
                  <span className="list__name">
                    {item.href ? (
                      <a href={item.href} target="_blank" rel="noreferrer">
                        {item.name}
                      </a>
                    ) : (
                      item.name
                    )}
                  </span>
                  <span className="list__note">{item.note}</span>
                </li>
              ))}
            </ul>
            <div className="storage" ref={barRef}>
              <div className="storage__head">
                <span>Storage</span>
                <b aria-hidden="true">
                  <Count to={total} suffix=" GB" />
                </b>
              </div>
              <div className={`storage__bar ${barSeen ? 'is-in' : ''}`} role="img" aria-label={storageLabel}>
                {parts.map((part, i) => (
                  <span key={part.label} style={{ flexGrow: part.size, '--i': i }} />
                ))}
              </div>
              <ul className="storage__legend" aria-hidden="true">
                {parts.map((part) => (
                  <li key={part.label}>
                    <b>{part.size} GB</b> {part.label.toLowerCase()} <em>({part.note})</em>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal kind="right" delay={120} className="panel">
            <header className="panel__head">
              <Icon name="menu" size={16} />
              <span>Recommended</span>
              <small>1440p</small>
            </header>
            <table className="compare">
              <caption className="sr-only">Recommended specs for each profile</caption>
              <thead>
                <tr>
                  <td />
                  {R.profiles.map((p) => (
                    <th scope="col" key={p.id}>
                      <span>{p.name}</span>
                      <small>{p.blurb}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {R.specs.map(([row, ...vals]) => {
                  const same = vals.every((v) => v === vals[0]);
                  return (
                    <tr key={row} className={same ? 'is-same' : 'is-diff'}>
                      <th scope="row">{row}</th>
                      {same ? (
                        <td colSpan={vals.length}>{vals[0]}</td>
                      ) : (
                        vals.map((v, i) => <td key={i}>{v}</td>)
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="panel__foot">
              {R.specsNote} Saves are not compatible between profiles.
            </p>
          </Reveal>
        </div>

        <Reveal kind="up" delay={160} className="panel picker">
          <Picker />
        </Reveal>

        <Reveal kind="fade" delay={200} className="hints">
          {HINTS.map((h) => (
            <a
              key={h.code}
              href={h.href}
              aria-keyshortcuts={h.key}
              {...(h.external ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              <Key>{h.key}</Key> {h.label}
            </a>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
