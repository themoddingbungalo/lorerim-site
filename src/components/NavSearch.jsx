import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icons.jsx';

let loading = null;
const loadIndex = () => (loading ||= import('../lib/searchData.js'));

/** Wraps each query word found in the text in <mark>. */
function Highlight({ text, words }) {
  if (!words.length) return text;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

/**
 * Site-wide search in the nav. Desktop: a field in the bar. Small screens: an icon that opens a
 * full-width field under the bar. "/" or Ctrl+K focuses it from anywhere; arrows pick, Enter goes.
 */
export default function NavSearch({ onOpen }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false); // small screens: the field is showing
  const input = useRef(null);
  const box = useRef(null);
  const listId = useId();

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  useEffect(() => {
    let live = true;
    if (!query.trim()) {
      setResults([]);
      return;
    }
    loadIndex().then(({ search }) => {
      if (live) {
        setResults(search(query));
        setActive(0);
      }
    });
    return () => {
      live = false;
    };
  }, [query]);

  // "/" or Ctrl/Cmd+K from anywhere on the page.
  useEffect(() => {
    const onKey = (e) => {
      const t = e.target;
      const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Click outside closes.
  useEffect(() => {
    if (!focused && !open) return;
    const onDown = (e) => {
      if (!box.current?.contains(e.target)) close(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  });

  function show() {
    setOpen(true);
    onOpen?.();
    loadIndex();
    input.current?.focus(); // desktop: the field is already showing
  }

  // Small screens: focus once the field has been revealed.
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  function close(clear = true) {
    setOpen(false);
    setFocused(false);
    if (clear) setQuery('');
    input.current?.blur();
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault();
      setActive((a) => (a - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      go(results[active].href);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }

  function go(href) {
    close();
    const to = new URL(href, location.href);
    // Same page: just jump (and let fold-outs open themselves on hashchange).
    if (to.pathname === location.pathname && to.hash) location.hash = to.hash;
    else location.href = to.href;
  }

  const showList = (focused || open) && query.trim();

  return (
    <div className={`nsearch ${open ? 'is-open' : ''}`} ref={box}>
      <button className="nsearch__toggle" type="button" onClick={() => (open ? close() : show())} aria-label={open ? 'Close search' : 'Search'} aria-expanded={open}>
        <Icon name={open ? 'close' : 'search'} size={20} />
      </button>
      <div className="nsearch__field" role="search">
        <Icon name="search" size={16} />
        <input
          ref={input}
          type="search"
          value={query}
          placeholder="Search the site"
          aria-label="Search the site"
          role="combobox"
          aria-expanded={Boolean(showList)}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            setFocused(true);
            loadIndex();
          }}
          onKeyDown={onKeyDown}
        />
        <kbd className="nsearch__key" aria-hidden="true">
          /
        </kbd>
      </div>
      {showList && (
        <ul className="nsearch__list" id={listId} role="listbox" aria-label="Search results">
          {results.length ? (
            results.map((r, i) => (
              <li key={r.href} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                <a href={r.href} className={i === active ? 'is-active' : ''} onMouseEnter={() => setActive(i)} onClick={(e) => (e.preventDefault(), go(r.href))} tabIndex={-1}>
                  <small>
                    {r.group ? `${r.group} › ` : ''}
                    {r.page}
                  </small>
                  <b>
                    <Highlight text={r.heading || r.page} words={words} />
                  </b>
                  {r.snippet && (
                    <span>
                      <Highlight text={r.snippet} words={words} />
                    </span>
                  )}
                </a>
              </li>
            ))
          ) : (
            <li className="nsearch__none" role="option" aria-selected="false" aria-disabled="true">
              No results for “{query.trim()}”. Try fewer words, or ask on Discord.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
