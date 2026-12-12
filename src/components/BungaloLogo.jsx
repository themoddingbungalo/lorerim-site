import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../lib/scroll.js';

/**
 * The Modding Bungalo logo. Shows the SVG, then swaps in a 3D version (bungaloScene.js) once the
 * section is near the screen. The <img> stays as the accessible name and the fallback when WebGL
 * or motion is off.
 */
export default function BungaloLogo({ src, alt }) {
  const box = useRef(null);
  const canvas = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (reducedMotion()) return undefined;
    let scene = null;
    let dead = false;
    let loading = false;
    let visible = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        scene?.setVisible(visible);
        if (!visible || loading) return;
        loading = true;
        Promise.all([import('./bungaloScene.js'), fetch(src).then((r) => r.text())])
          .then(([{ createBungaloScene }, svg]) => {
            if (dead) return;
            scene = createBungaloScene(canvas.current, svg);
            scene.setVisible(visible);
            setLive(true);
          })
          .catch(() => {}); // no WebGL: the flat logo stays
      },
      { rootMargin: '200px 0px' }
    );
    io.observe(box.current);
    return () => {
      dead = true;
      io.disconnect();
      scene?.dispose();
    };
  }, [src]);

  return (
    <div className={`blogo ${live ? 'blogo--live' : ''}`} ref={box}>
      <img src={src} alt={alt} width="200" height="192" loading="lazy" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
