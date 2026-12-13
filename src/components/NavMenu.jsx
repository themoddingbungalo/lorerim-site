import { useEffect, useId, useRef, useState } from 'react';
import { url } from '../config.js';
import { GUIDES, groupPath } from '../guides/docs.js';
import Icon from './Icons.jsx';

const GROUPS = GUIDES.map((g) => ({
  title: g.title,
  href: url(groupPath(g.id)),
  items: g.items.map((item) => ({ label: item.title, href: url(`${groupPath(g.id)}${item.slug ?? item.id}/`) })),
}));

/** Pointer devices on the desktop nav open the menu on hover; touch and the mobile menu use taps. */
const hoverable = () => matchMedia('(hover: hover) and (min-width: 821px)').matches;

/**
 * The nav's Guides entry: a button that opens a panel of every guide, by group, with the guides hub
 * at the top. On small screens it unfolds inside the mobile menu instead.
 */
export default function NavMenu({ label, href, current }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const leave = useRef(0);
  const id = useId();
  const here = typeof location === 'undefined' ? '' : location.pathname;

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
      <button
        ref={button}
        className={`nav__menu-btn ${current ? 'is-current' : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        <Icon name="down" size={14} />
      </button>

      <div className="gmenu" id={id} hidden={!open}>
        {link(href, (
          <>
            <span>All guides</span>
            <Icon name="arrow" size={16} />
          </>
        ), 'gmenu__all')}
        {GROUPS.map((g) => (
          <div className="gmenu__group" key={g.title}>
            {link(g.href, g.title, 'gmenu__head')}
            <ul>
              {g.items.map((item) => (
                <li key={item.href}>{link(item.href, item.label)}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </li>
  );
}
