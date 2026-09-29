/* Progress mark shown in the presentation top bar. */
export const PresentMark = ({ size = 150 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        {/* outer ring */}
        <circle cx="50" cy="50" r="42" fill="none" strokeWidth="4" style={{ stroke: 'var(--line-strong)' }} />
        {/* accent arc */}
        <circle
            cx="50" cy="50" r="42" fill="none"
            strokeWidth="4" strokeLinecap="round"
            strokeDasharray="160 264" transform="rotate(-90 50 50)"
            style={{ stroke: 'var(--accent)' }}
        />
        {/* play glyph */}
        <path d="M42 36 L66 50 L42 64 Z" style={{ fill: 'var(--accent)' }} />
    </svg>
);

/* Per-theme emblems shown during the slide transition. */

/* Dungeon: torch flame — dark silhouette with a bright core. */
const FlameSVG = ({ size = 140 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 6 C 60 22, 76 34, 76 56 C 76 74, 64 88, 50 92 C 36 88, 24 74, 24 56 C 24 44, 30 36, 34 30 C 34 40, 38 44, 42 46 C 40 34, 44 18, 50 6 Z" fill="#5c2e08" />
        <path d="M50 34 C 56 44, 64 50, 64 62 C 64 72, 58 79, 50 82 C 42 79, 36 72, 36 62 C 36 54, 41 48, 44 44 C 44 50, 46 53, 49 54 C 47 47, 48 40, 50 34 Z" fill="#ffdf9e" />
    </svg>
);

/* Studio: the clean monogram tile, echoing the brand mark. */
const StudioMarkSVG = ({ size = 120 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="22" y="22" width="56" height="56" rx="12" fill="none" stroke="#06392e" strokeWidth="6" />
        <circle cx="50" cy="50" r="8" fill="#06392e" />
    </svg>
);

/* Space: a four-point warp star with a glowing core. */
const WarpStarSVG = ({ size = 130 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 4 L59 41 L96 50 L59 59 L50 96 L41 59 L4 50 L41 41 Z" fill="#06304d" />
        <circle cx="50" cy="50" r="10" fill="#e6f7ff" />
    </svg>
);

// Themes without an entry (including CSS-only themes) get the flame.
const WIPE_EMBLEMS = {
    dungeon: FlameSVG,
    studio: StudioMarkSVG,
    space: WarpStarSVG,
};

export const WipeEmblem = ({ theme, size }) => {
    const Emblem = WIPE_EMBLEMS[theme] ?? FlameSVG;
    return <Emblem size={size} />;
};
