# Presentation Deck

React + Vite presentation editor with Dungeon, Studio and Space themes. Supports image, video, code, Markdown text, link and local command slides, including an embedded terminal and native-window mirroring.

## Run locally

Use Node.js 22.13.x or a supported Node.js 24+ release. The development tools and tests were verified with Node.js 24.

```sh
npm ci
npm run dev
```

For the production build and its local command launcher:

```sh
npm run build
npm run preview
```

Local command slides need this local server. Publishing only `dist` preserves normal presentation features but cannot execute local programs.

## Using the editor

- Slides save in this browser. The editor displays a warning if saving fails; use **Export** before closing the page.
- **Import** accepts the existing JSON array format, including an empty array. **Undo import** restores the previous deck. The backup survives a reload when browser storage is available.
- **Transition** offers the original Classic effect, Quick, or Instant. The operating system's reduced-motion preference disables slide entrance animations.
- In presentation mode, use arrow keys or Space to navigate, **N** for notes, **C** for gestures and Escape to leave.
- Presenter notes open separately. If the browser blocks that window, notes remain hidden. Showing them on the audience slide requires the explicitly labelled button. Whole-desktop sharing may capture separate windows too.
- Gesture tracking downloads its model and WASM on demand, uses a worker where supported, and falls back when needed. Camera and window sharing require browser permission.
- Terminal slides batch output, retain the latest 40,000 characters and stop the tracked process when leaving. A lost connection is reported instead of silently reconnecting and duplicating output. Keep commands appropriate for the local machine.

## Checks

```sh
npm test
npm run lint
npm run build
npm audit
```

Tests cover storage recovery, private notes, camera cancellation, worker shutdown, polling, Markdown sanitization, slide types and terminal streaming. Terminal integration tests start harmless Node.js processes and verify output, input and termination. The synthetic browser worker check does not prove live hand recognition or camera/PiP behavior on every device; those still need a manual check on the presenting machine.
