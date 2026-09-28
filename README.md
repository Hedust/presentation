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

- Drop presentation JSON files into **decks** (subfolders work), then open **File → Presentations → Files in decks**. The first opening creates an editable browser copy; subsequent openings reuse it and preserve your edits. The source file stays unchanged. See [decks/README.md](decks/README.md).
- Drop theme definitions and scoped CSS into **src/themes**. **Settings → Theme** discovers them automatically without index edits. See [src/themes/README.md](src/themes/README.md). During development Vite detects new files; production/preview output needs a new build.

- Put local images and videos in the project's **media** folder. On an Image or Video slide, click **Choose local file** and select an entry from **Files in media**. **Refresh files** picks up newly added files, including subfolders. The URL field still accepts online media. See [media/README.md](media/README.md) for supported formats. Local selections survive reloads; keep their filenames and locations unchanged. JSON exports contain the paths, so take the media folder with you when moving a deck. A production build copies all supported media into `dist/media`; those files become public if you publish the build.

- Select a slide on the left, edit its fields on the right, and see changes in the central preview. On smaller screens, use **Slides**, **Preview**, and **Properties** to switch panels. The overview button shows all slides in a grid.
- **Layout** offers title and comparison presets for text, split and full-image presets for images, and code with an explanation beside it. Switching layouts preserves the fields you already entered. Thumbnails use the shared slide renderer and defer offscreen content; video thumbnails remain static. The preview warns when content extends beyond the slide or a scrollable code panel.
- **File → Presentations** opens the local library. Create, open or duplicate named presentations; each keeps its slides, theme, transition, target duration and import backup. Existing single-deck saves migrate automatically. Undo history resets when switching presentations. The library is local to this browser and device; keep exported JSON backups.
- Use the **trash icon** beside a saved presentation to remove it from the library. **Undo deletion** restores deleted presentations in reverse order, including notes, settings and import backups, even after reloading. Deleting the last presentation opens a new blank one. Files in `decks` stay unchanged. Deleted copies remain in browser storage for recovery.
- Slides save in this browser as you edit. The editor displays a warning if saving fails; use **File → Export** before closing the page. Rename the presentation at the top to choose the exported filename; the JSON content remains the compatible slide array.
- **File → Import JSON** accepts the existing JSON array format, including an empty array. **Undo import** restores the previous deck. The backup survives a reload when browser storage is available.
- **File → Export PDF** opens one printable page per slide. Use **Print / Save PDF**, then choose **Save as PDF**, landscape, no margins and background graphics. Images and fonts are given time to load. Speaker notes are excluded; videos and commands appear as static content. Links to external images still need to be reachable. Review the preview and overflow warnings before exporting; PDF pages do not expand to fit oversized content. JSON export remains a slide array, so it carries layouts and notes but not the library's theme, name or timer settings.
- **Undo** and **Redo** cover edits, adding, deleting, duplicating, reordering and importing slides. Up to 60 editing steps are kept for this session; nearby keystrokes in the same field are grouped. Use Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z outside text fields. Inside a field, the browser handles text undo; the toolbar buttons always undo deck edits. History resets on reload, while the latest saved slides and import backup remain.
- Use the drag handle or the move buttons to reorder slides. Keyboard dragging uses Space to pick up, arrows to move, and Space to drop. **Duplicate slide** copies all content and command settings. Deleting a slide can be undone from the toolbar.
- **Present** starts at the beginning; **Present from here** starts at the selected slide. Command previews are inert and videos do not autoplay in the editor.
- **Settings** contains theme, gesture/camera, target duration and transition controls. **Transition** offers the original Classic effect, Quick, or Instant. The operating system's reduced-motion preference disables slide entrance animations.
- In presentation mode, use arrow keys or Space to navigate, **N** for notes, **C** for gestures and Escape to leave.
- Presenter view opens separately with current/next previews, notes, previous/next controls, a slide selector and elapsed/remaining time. The timer starts when presenting and supports pause, resume and reset; it keeps running when the private window closes. The audience controls hide after three seconds of inactivity and return on pointer or keyboard activity; focused controls remain visible. If the browser blocks the private window, notes remain hidden. Showing them on the audience slide requires the explicitly labelled button. Whole-desktop sharing may capture separate windows too.
- Gesture tracking downloads its model and WASM on demand, uses a worker where supported, and falls back when needed. Camera and window sharing require browser permission.
- Terminal slides batch output, retain the latest 40,000 characters and stop the tracked process when leaving. A lost connection is reported instead of silently reconnecting and duplicating output. Keep commands appropriate for the local machine.

## Checks

```sh
npm test
npm run lint
npm run build
npm audit
```

Tests cover library migration and independent copies, failed and malformed storage, layout rendering and overflow warnings, static PDF pages and note exclusion, presenter timers and window lifecycle, camera cancellation, worker shutdown, polling, Markdown sanitization, slide types and terminal streaming. Terminal integration tests start harmless Node.js processes and verify output, input and termination. The synthetic browser worker check does not prove live hand recognition or camera/PiP behavior on every device; those still need a manual check on the presenting machine. The browser's final PDF save dialog and native presenter-window appearance also need a check in the browser used for the presentation.
