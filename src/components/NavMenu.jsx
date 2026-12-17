import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { url } from '../config.js';
import { GUIDES, groupPath } from '../guides/docs.js';
import Icon from './Icons.jsx';

const entry = (g, item) => ({ label: item.title, href: url(`${groupPath(g.id)}${item.slug ?? item.id}/`) });

// Guides with no hub card (Starting a new game) are listed on their own, at the top.
const LEAD = GUIDES.flatMap((g) => g.items.filter((item) => item.hub === false).map((item) => entry(g, item)));

const GROUPS = GUIDES.map((g) => ({
  title: g.title,
  href: url(groupPath(g.id)),
  items: g.items.filter((item) => item.hub !== false).map((item) => entry(g, item)),
}));

/** Pointer devices on the desktop nav open the menu on hover; touch and the mobile menu use taps. */
const hoverable = () => matchMedia('(hover: hover) and (min-width: 821px)').matches;

/**
 * The nav's Guides entry: a link to the guides hub, with an arrow (or a hover, on the desktop) that
 * opens a panel of every guide, by group. On small screens it unfolds inside the mobile menu instead, and each group is a row
 * that folds out its guides (one at a time; the group of the page being read starts open).
 */
export default function NavMenu({ label, href, current }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const leave = useRef(0);
  const id = useId();
  const here = typeof location === 'undefined' ? '' : location.pathname;
  const [group, setGroup] = useState(() => GROUPS.find((g) => here.startsWith(new URL(g.href, location.href).pathname))?.title ?? null);

  // Close on a click elsewhere or on Escape (handing focus back to the button).
  useEffect(() => {
    if (!open) return;
    const away = (e) => root.current && !root.current.contains(e.target) && setOpen(false);
    const key = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(leave.current), []);

  const link = (to, text, className = '') => (
    <a href={to} className={className} aria-current={to === here ? 'page' : undefined}>
      {text}
    </a>
  );

  return (
    <li
      className={`nav__menu ${open ? 'is-open' : ''}`}
      ref={root}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse' || !hoverable()) return;
        clearTimeout(leave.current);
        setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse' || !hoverable()) return;
        // A short grace period, so crossing the gap to the panel does not close it.
        leave.current = setTimeout(() => setOpen(false), 180);
      }}
      onBlur={(e) => {
        if (!root.current.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {/* the label goes to the guides hub; the arrow opens the menu (hover does too, on the desktop) */}
      <div className="nav__menu-row">
        <a href={href} className={`nav__menu-btn ${current ? 'is-current' : ''}`} aria-current={href === here ? 'page' : undefined}>
          {label}
        </a>
        <button
          ref={button}
          type="button"
          className="nav__menu-caret"
          aria-label={`${label} menu`}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name="down" size={14} />
        </button>
      </div>

      <div className="gmenu" id={id} hidden={!open}>
        {LEAD.map((item) => (
          <Fragment key={item.href}>
            {link(item.href, (
              <>
                <span>{item.label}</span>
                <Icon name="arrow" size={16} />
              </>
            ), 'gmenu__all')}
          </Fragment>
        ))}
        {GROUPS.map((g) => {
          const on = group === g.title;
          return (
            <div className={`gmenu__group${on ? ' is-open' : ''}`} key={g.title}>
              {link(g.href, g.title, 'gmenu__head')}
              {/* phones: the group's row, which folds its guides out */}
              <button type="button" className="gmenu__fold" aria-expanded={on} onClick={() => setGroup(on ? null : g.title)}>
                {g.title}
                <Icon name="down" size={16} />
              </button>
              <ul>
                <li className="gmenu__hub">{link(g.href, `All ${g.title} guides`)}</li>
                {g.items.map((item) => (
                  <li key={item.href}>{link(item.href, item.label)}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </li>
  );
}
