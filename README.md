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

- Select a slide on the left, edit its fields on the right, and see changes in the central preview. On smaller screens, use **Slides**, **Preview**, and **Properties** to switch panels. The overview button shows all slides in a grid.
- Slides save in this browser as you edit. The editor displays a warning if saving fails; use **File → Export** before closing the page. Rename the presentation at the top to choose the exported filename; the JSON content remains the compatible slide array.
- **File → Import JSON** accepts the existing JSON array format, including an empty array. **Undo import** restores the previous deck. The backup survives a reload when browser storage is available.
- **Undo** and **Redo** cover edits, adding, deleting, duplicating, reordering and importing slides. Up to 60 editing steps are kept for this session; nearby keystrokes in the same field are grouped. Use Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z outside text fields. Inside a field, the browser handles text undo; the toolbar buttons always undo deck edits. History resets on reload, while the latest saved slides and import backup remain.
- Use the drag handle or the move buttons to reorder slides. Keyboard dragging uses Space to pick up, arrows to move, and Space to drop. **Duplicate slide** copies all content and command settings. Deleting a slide can be undone from the toolbar.
- **Present** starts at the beginning; **Present from here** starts at the selected slide. Command previews are inert and videos do not autoplay in the editor.
- **Settings** contains theme, gesture/camera and transition controls. **Transition** offers the original Classic effect, Quick, or Instant. The operating system's reduced-motion preference disables slide entrance animations.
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
