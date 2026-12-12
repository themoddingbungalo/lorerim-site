import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Heading text -> anchor id. Shared by the rendered headings and the table of contents. */
export const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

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
      <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {children}
      </a>
    );
  },
  // A paragraph that is nothing but a YouTube link becomes an embedded video.
  p({ node, children }) {
    const only = node?.children?.length === 1 ? node.children[0] : null;
    const id = only?.tagName === 'a' ? youtubeId(only.properties?.href) : null;
    return id ? <Video id={id} /> : <p>{children}</p>;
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

export default function Md({ children }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
