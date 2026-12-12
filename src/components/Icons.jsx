// Small line icons, drawn to match Norden's thin strokes.
const PATHS = {
  chat: 'M4 5h16v11H9l-5 4z',
  cup: 'M5 8h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 9h2a2 2 0 0 1 0 5h-2M8 3v2M12 3v2',
  play: 'M3 6h18v12H3zM10 9.5v5l4.5-2.5z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  out: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-8 8',
  down: 'M6 9l6 6 6-6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
};

export default function Icon({ name, size = 18, className = '' }) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** A keyboard keycap, like the button hints at the bottom of Norden's menus. */
export function Key({ children }) {
  return <kbd className="key">{children}</kbd>;
}
