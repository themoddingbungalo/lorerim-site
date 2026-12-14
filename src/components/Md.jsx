import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { url } from '../config.js';
import Gallery from './Gallery.jsx';
import Icon from './Icons.jsx';
import { slugify } from '../lib/slug.js';

export { slugify };

/** Flattens a heading's children (strings and elements) to plain text. */
const textOf = (node) =>
  typeof node === 'string' || typeof node === 'number'
    ? String(node)
    : Array.isArray(node)
      ? node.map(textOf).join('')
      : node?.props?.children
        ? textOf(node.props.children)
        : '';

/** `## ` and `### ` headings of a markdown string, for the table of contents. */
export function headings(md) {
  const out = [];
  let fenced = false;
  md.split('\n').forEach((line) => {
    if (line.startsWith('```')) fenced = !fenced;
    const m = !fenced && line.match(/^(##|###)\s+(.+?)\s*$/);
    if (m) out.push({ level: m[1].length, text: m[2].replace(/[*_`]/g, ''), id: slugify(m[2]) });
  });
  return out;
}

/** A link or image path starting with "/" points inside this site, wherever it is hosted. */
const local = (href = '') => (href.startsWith('/') ? url(href) : href);

const youtubeId = (href = '') => {
  const m = href.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
};

/** A YouTube video that only loads the player once it is clicked. */
function Video({ id }) {
  const [on, setOn] = useState(false);
  return (
    <div className="video">
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
          title="YouTube video"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button onClick={() => setOn(true)} aria-label="Play video">
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="video__play" />
        </button>
      )}
    </div>
  );
}

const heading = (Tag) =>
  function Heading({ children }) {
    const id = slugify(textOf(children));
    return (
      <Tag id={id}>
        <a className="md__anchor" href={`#${id}`} aria-hidden="true" tabIndex={-1}>
          #
        </a>
        {children}
      </Tag>
    );
  };

const components = {
  h2: heading('h2'),
  h3: heading('h3'),
  h4: heading('h4'),
  a({ href = '', children }) {
    const external = /^https?:/.test(href);
    return (
      <a href={local(href)} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {children}
      </a>
    );
  },
  // A picture titled "figure" (`![Auri](/img/... "figure")`) is a render on a transparent
  // background: shown whole and unframed rather than cropped to fill the width.
  img({ src = '', alt = '', title }) {
    return <img src={local(src)} alt={alt} loading="lazy" className={title === 'figure' ? 'md-figure' : undefined} />;
  },
  // A paragraph that is nothing but a YouTube link becomes an embedded video;
  // one that is nothing but two or more pictures becomes a gallery.
  p({ node, children }) {
    const kids = (node?.children ?? []).filter((c) => !(c.type === 'text' && !c.value.trim()));
    const only = kids.length === 1 ? kids[0] : null;
    const id = only?.tagName === 'a' ? youtubeId(only.properties?.href) : null;
    if (id) return <Video id={id} />;
    if (kids.length > 1 && kids.every((c) => c.tagName === 'img')) {
      return <Gallery images={kids.map((c) => ({ src: local(c.properties.src), alt: c.properties.alt ?? '' }))} />;
    }
    return <p>{children}</p>;
  },
  blockquote({ children }) {
    return <aside className="callout">{children}</aside>;
  },
  table({ children }) {
    return (
      <div className="md__table">
        <table>{children}</table>
      </div>
    );
  },
};

const Markdown = ({ children }) => (
  <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
    {children}
  </ReactMarkdown>
);

/**
 * Splits markdown into plain runs and fold-outs. A `#### ` heading starts a fold-out that runs
 * to the next heading of level 1-4 or a `---` line.
 */
function segments(md) {
  const out = [];
  let cur = { type: 'md', lines: [] };
  let fenced = false;
  const push = () => {
    const text = cur.lines.join('\n').trim();
    if (cur.type === 'fold' || text) out.push({ type: cur.type, title: cur.title, text });
  };
  md.split('\n').forEach((raw) => {
    const line = raw.replace(/\r$/, '');
    if (line.startsWith('```')) fenced = !fenced;
    const fold = !fenced && line.match(/^####\s+(.+?)\s*$/);
    const ends = !fenced && cur.type === 'fold' && (/^#{1,3}\s/.test(line) || /^---+\s*$/.test(line));
    if (fold) {
      push();
      cur = { type: 'fold', title: fold[1], lines: [] };
    } else if (ends) {
      push();
      cur = { type: 'md', lines: /^---/.test(line) ? [] : [line] };
    } else {
      cur.lines.push(line);
    }
  });
  push();
  return out;
}

/** An entry shown open: the same content as a fold-out, laid out as a list item. */
function Entry({ title, text, hit }) {
  return (
    <section className="entry" id={slugify(title.replace(/[*_`]/g, ''))} hidden={!hit}>
      <h4>
        <i className="fold__mark" />
        {title}
      </h4>
      <Markdown>{text}</Markdown>
    </section>
  );
}

function Fold({ title, text, hit }) {
  const id = slugify(title.replace(/[*_`]/g, ''));
  const ref = useRef(null);
  // A link straight to this entry (#its-id) opens it.
  useEffect(() => {
    const open = () => {
      if (decodeURIComponent(window.location.hash.slice(1)) === id && ref.current) {
        ref.current.open = true;
        ref.current.scrollIntoView({ block: 'start' });
      }
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [id]);
  return (
    <details className="fold" id={id} ref={ref} hidden={!hit}>
      <summary>
        <i className="fold__mark" />
        <span>
          <ReactMarkdown allowedElements={['code', 'em', 'strong']} unwrapDisallowed>
            {title}
          </ReactMarkdown>
        </span>
        <Icon name="down" size={16} />
      </summary>
      <div className="fold__body">
        <Markdown>{text}</Markdown>
      </div>
    </details>
  );
}

/**
 * Renders markdown.
 *   folds  treat `#### ` headings as fold-out entries (FAQs, known issues)
 *   open   with folds: show the entries open, as a list (traits, birthsigns)
 *   query  with folds: only show the entries containing this text
 */
export default function Md({ children, folds = false, open = false, query = '' }) {
  const parts = useMemo(() => (folds ? segments(children) : null), [children, folds]);
  if (!parts) {
    return (
      <div className="md">
        <Markdown>{children}</Markdown>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const hit = (p) => !q || `${p.title}\n${p.text}`.toLowerCase().includes(q);
  const any = parts.some((p) => p.type === 'fold' && hit(p));

  // Consecutive fold-outs share one panel.
  const groups = [];
  parts.forEach((p) => {
    const last = groups[groups.length - 1];
    if (p.type === 'fold' && last?.type === 'folds') last.items.push(p);
    else groups.push(p.type === 'fold' ? { type: 'folds', items: [p] } : p);
  });

  return (
    <div className="md">
      {groups.map((g, i) =>
        g.type === 'folds' ? (
          <div className={open ? 'entries' : 'folds'} key={i} hidden={!g.items.some(hit)}>
            {g.items.map((p) =>
              open ? (
                <Entry key={p.title} title={p.title} text={p.text} hit={hit(p)} />
              ) : (
                <Fold key={p.title} title={p.title} text={p.text} hit={hit(p)} />
              )
            )}
          </div>
        ) : (
          // While searching, only the matching entries are listed: section headings would sit empty.
          !q && <Markdown key={i}>{g.text}</Markdown>
        )
      )}
      {q && !any && <p className="md__empty">Nothing matches “{query.trim()}”. Try another word, or ask on Discord.</p>}
    </div>
  );
}
