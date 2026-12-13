// Small line icons, drawn to match Norden's thin strokes.
const PATHS = {
  sword: 'M14.5 4H20v5.5L9 20.5 3.5 15zM6 12.5l5.5 5.5M4 20l2.5-2.5',
  mountain: 'M2 20l7-12 4 6 3-4 6 10zM7.5 10.6l1.5 1.4 1.6-1.6',
  book: 'M4 5.5C6.5 4 9.5 4 12 5.5v14c-2.5-1.5-5.5-1.5-8 0zM12 5.5c2.5-1.5 5.5-1.5 8 0v14c-2.5-1.5-5.5-1.5-8 0',
  chat: 'M4 5h16v11H9l-5 4z',
  cup: 'M5 8h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 9h2a2 2 0 0 1 0 5h-2M8 3v2M12 3v2',
  play: 'M3 6h18v12H3zM10 9.5v5l4.5-2.5z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  out: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-8 8',
  down: 'M6 9l6 6 6-6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.5 4.5',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5v.5',
  gamepad:
    'M7 8h10a4 4 0 0 1 4 4v2a3 3 0 0 1-5.5 1.5L14.5 14h-5l-1 1.5A3 3 0 0 1 3 14v-2a4 4 0 0 1 4-4zM8 10.5v3M6.5 12h3M16 11.5h.01M17.5 13h.01',
  gauge: 'M4 16a8 8 0 1 1 16 0M12 16l4-5M4 19h16',
  alert: 'M12 4l9 15H3zM12 10v4M12 16.5v.5',
  sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  shield: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z',
  bowl: 'M4 11h16a8 8 0 0 1-16 0zM9 7c0-1.5 1-1.5 1-3M14 7c0-1.5 1-1.5 1-3',
  doll: 'M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 21l1-9h6l1 9M9 13l-3 3M15 13l3 3',
  tree: 'M12 21v-6M12 15l-6-5M12 15l6-5M6 10V5M18 10V5M12 15V9M12 6.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM6 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  skull: 'M12 3a7 7 0 0 0-7 7c0 2.6 1.4 4.3 3 5.2V19h8v-3.8c1.6-.9 3-2.6 3-5.2a7 7 0 0 0-7-7zM9.5 11h.01M14.5 11h.01M10.5 19v2M13.5 19v2',
  stone: 'M7.5 21l1-14L12 3l3.5 4 1 14M4 21h16M10.5 10.5l1.5 1.5 1.5-1.5M12 12v4',
  star: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2zM19 3v3M17.5 4.5h3',
  pin: 'M12 21s6-5.5 6-10.5a6 6 0 0 0-12 0C6 15.5 12 21 12 21zM12 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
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
