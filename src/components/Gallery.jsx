import { useEffect, useRef, useState } from 'react';
import Icon from './Icons.jsx';

/** The thumbnail of a gallery picture: `name.webp` has a 640px `name-sm.webp` beside it (webp.py --gallery). */
const thumb = (src) => src.replace(/\.webp$/, '-sm.webp');

/**
 * Several pictures in a row: small thumbnails that load as they scroll into view, and a full-screen
 * view (a modal <dialog>) that loads the large picture only when it is opened.
 * `images` is [{ src, alt }] with src already resolved through url().
 */
export default function Gallery({ images, className = '' }) {
  const [at, setAt] = useState(-1);
  const dialog = useRef(null);
  const open = at >= 0;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const step = (by) => setAt((i) => (i + by + images.length) % images.length);

  return (
    <div className={`gallery ${className}`.trim()}>
      {images.map((im, i) => (
        <button className="gallery__item" key={im.src} onClick={() => setAt(i)} aria-label={`View ${im.alt || 'picture'} larger`}>
          <img
            src={im.src.endsWith('.webp') ? thumb(im.src) : im.src}
            alt={im.alt}
            loading="lazy"
            decoding="async"
            width="640"
            height="360"
          />
        </button>
      ))}

      <dialog
        className="lightbox"
        ref={dialog}
        aria-label={open ? images[at].alt : undefined}
        onClose={() => setAt(-1)}
        onClick={(e) => e.target === e.currentTarget && setAt(-1)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
      >
        {open && (
          <>
            <img src={images[at].src} alt={images[at].alt} decoding="async" />
            <div className="lightbox__bar">
              <span>
                {images[at].alt}
                {images.length > 1 && (
                  <small>
                    {at + 1} / {images.length}
                  </small>
                )}
              </span>
              {images.length > 1 && (
                <>
                  <button onClick={() => step(-1)} aria-label="Previous picture">
                    <Icon name="arrow" size={18} className="icon--back" />
                  </button>
                  <button onClick={() => step(1)} aria-label="Next picture">
                    <Icon name="arrow" size={18} />
                  </button>
                </>
              )}
              <button onClick={() => setAt(-1)} aria-label="Close" autoFocus>
                <Icon name="close" size={18} />
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
