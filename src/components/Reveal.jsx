import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../lib/scroll.js';

/** True once the element has scrolled into view (stays true). */
export function useInView(options = {}) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px', ...options }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]); // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, seen];
}

/**
 * Fades/slides its children in when scrolled into view.
 * kind: 'up' | 'fade' | 'left' | 'right' | 'wipe' (diamond wipe, for images)
 */
export default function Reveal({ as: Tag = 'div', kind = 'up', delay = 0, className = '', children, ...rest }) {
  const [ref, seen] = useInView();
  return (
    <Tag
      ref={ref}
      className={`reveal reveal--${kind} ${seen ? 'is-in' : ''} ${className}`}
      style={{ '--d': `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** A heading whose words rise out of a mask one after another. */
export function Rise({ as: Tag = 'h2', text, className = '', ...rest }) {
  const [ref, seen] = useInView();
  return (
    <Tag ref={ref} className={`rise ${seen ? 'is-in' : ''} ${className}`} aria-label={text} {...rest}>
      {text.split(' ').flatMap((word, i) => [
        i > 0 && ' ',
        <span className="rise__word" aria-hidden="true" key={i}>
          <span style={{ '--d': `${i * 55}ms` }}>{word}</span>
        </span>,
      ])}
    </Tag>
  );
}

/** Counts up to `to` the first time it is seen. */
export function Count({ to, prefix = '', suffix = '', duration = 1400 }) {
  const [ref, seen] = useInView();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return undefined;
    if (reducedMotion()) {
      setN(to);
      return undefined;
    }
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, duration]);
  return (
    <span ref={ref}>
      {prefix}
      {n.toLocaleString('en-US')}
      {suffix}
    </span>
  );
}
