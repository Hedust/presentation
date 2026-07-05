/* ════════════════════════════════════════════════════════════
   THEME TEMPLATE — copy this file to create a new theme.

   How to add a theme (4 steps):

   1. Copy this file to `src/themes/<your-theme-id>.js`, fill in
      every field below, and remove the comments you don't need.
      Icons come from lucide-react — browse them at https://lucide.dev/icons

   2. Register it in `src/themes/index.js`:
        import mytheme from './mytheme';
        export const THEMES = { ..., [mytheme.id]: mytheme };
      The Navbar dropdown picks it up automatically.

   3. Add the visual style in `src/index.css` as a
      `[data-theme="<your-theme-id>"] { ... }` block. Override at
      least these CSS variables (see the studio/space blocks as
      working examples):
        --paper, --paper-2, --surface        backgrounds
        --ink, --ink-soft, --muted           text colors
        --line, --line-strong                borders
        --accent, --accent-deep,
        --accent-bright, --accent-soft,
        --accent-ring                        accent color family
        --glow-soft, --glow-strong           glow/shadow tints
        --font-main, --font-display          fonts (add new families
                                             to the @import at the top)
      Optionally also override: `.app::before` / `.app::after`
      (backdrop), `.btn-primary`, `.brand-mark`, the four
      `.forecast-card-*` placeholder gradients, `.card-overlay`,
      and `.pokeball-wipe` (slide-transition background).

   4. Give it a slide transition (optional but nice):
      - Add `@keyframes` for the wipe + emblem in index.css and set
        `[data-theme="<id>"] .pokeball-wipe { animation-name: ...; }`
        and `[data-theme="<id>"] .pokeball-wipe svg { animation-name: ...; }`.
        Full-screen coverage must hold between 45% and 60% of the
        timeline — the slide swaps at the midpoint (350ms of 760ms).
      - Add an emblem SVG component in
        `src/components/PresentationMode.jsx` and register it in the
        `WIPE_EMBLEMS` map under your theme id.
   ════════════════════════════════════════════════════════════ */

// import { SomeIcon, ... } from 'lucide-react';

const template = {
    id: 'template',            // unique kebab-case id, must match the filename and the CSS [data-theme]
    label: 'Template',         // shown in the theme dropdown

    /* ── UI copy ─────────────────────────────────────────────── */
    eyebrow: '',               // small caps line above the brand name in the navbar (e.g. "Dungeon Crawler")
    brand: '',                 // app name in the navbar and empty-state badge (e.g. "Dungeon Deck")
    pageTitle: '',             // browser tab title (e.g. "Dungeon Deck — Torch-lit Presentation Crawler")
    ready: '',                 // status text in navbar center + hero mini card (e.g. "Ready to delve")
    heroBadge: '',             // badge above the featured slide title (e.g. "Featured Quest")
    emptyTitle: '',            // hero title when there are no slides (e.g. "The dungeon lies empty")
    emptyDescription: '',      // hero description when there are no slides
    presentButton: '',         // main call-to-action button (e.g. "Enter the Dungeon")
    chipFullscreen: '',        // second hero chip (e.g. "Full-screen crawl")
    chipReady: '',             // third hero chip (e.g. "Boss-fight ready")
    rowSlides: '',             // title of the editable slide row (e.g. "Quest Log")
    rowPreview: '',            // title of the reversed preview row (e.g. "Dungeon Map")
    rowEyebrow: '',            // small caps label above both row titles (e.g. "inventory")
    editorEyebrow: '',         // small caps label in the slide editor modal (e.g. "Scribe's Table")
    cameraLoading: '',         // status while the gesture camera loads (e.g. "Summoning the all-seeing eye…")

    /* ── Icons (lucide-react components, not strings) ────────── */
    icons: {
        badge: null,           // hero badge icon (e.g. Flame)
        slides: null,          // slide-count chip + navbar center icon (e.g. Scroll)
        fullscreen: null,      // second hero chip icon (e.g. Swords)
        ready: null,           // third hero chip icon (e.g. Skull)
        slideTypes: {          // slide card placeholder + type chip icons
            image: null,       // e.g. ImageIcon
            video: null,       // e.g. Video
            code: null,        // e.g. Code
            text: null,        // e.g. ScrollText
            link: null,        // e.g. Link2
            command: null,     // e.g. Terminal — the "run a local command" slide
        },
    },
};

export default template;
