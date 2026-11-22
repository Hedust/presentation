# Presentation Deck

React + Vite presentation editor with Dungeon, Studio, Space and Debian / Ubuntu themes. Supports image, video, code, Markdown text, link and local command slides, including an embedded terminal and native-window mirroring.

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

The launcher runs commands only for connections from this computer (loopback addresses), even when the server is exposed with `--host`; other devices can still view the deck. A command slide runs whatever its JSON contains, so hover a **Run** button to see the exact command and working directory before running it, especially in imported decks.

## Using the editor

- Presentations live as JSON files in **decks** (subfolders work). Open one from **File → Presentations → More files in decks**; from then on it is a **live file**: while `npm run dev` runs, every edit in the app is saved to the file, and every change to the file (a text editor, an AI assistant) appears in the app at once, with no import step. The line under the presentation name shows where the deck is stored: `Live file · decks/<name>.json` or `Saved in this browser only`. **File → Save to decks folder** turns a browser-only presentation into a file. See [decks/README.md](decks/README.md) for the details and the slide fields.
- Drop theme definitions and scoped CSS into **src/themes**. **Settings → Theme** discovers them automatically without index edits. See [src/themes/README.md](src/themes/README.md). During development Vite detects new files; production/preview output needs a new build.

- Put local images and videos in the project's **media** folder. On an Image or Video slide, click **Choose local file** and select an entry from **Files in media**. **Refresh files** picks up newly added files, including subfolders. The URL field still accepts online media. See [media/README.md](media/README.md) for supported formats. Local selections survive reloads; keep their filenames and locations unchanged. JSON exports contain the paths, so take the media folder with you when moving a deck. A production build copies all supported media into `dist/media`; those files become public if you publish the build.

- The editor is dark and laid out around the slide: slides on the left, the selected slide in the middle, its content fields on the right. The row above holds the slide's tools: **New slide**, type, layout, title and text size, alignment, order, **Duplicate** and **Delete**. **Presenter notes** and **Planned time** sit under the slide, and the line at the bottom shows the planned total against the target duration. On smaller screens, use **Slides**, **Preview**, and **Content** to switch panels. **Overview** above the slide list shows all slides in a grid. The icon at the top left opens the presentation list. The editor's look follows [DESIGN.md](DESIGN.md) and does not change with the deck's theme; the roadmap is in [docs/editor-redesign-plan.md](docs/editor-redesign-plan.md).
- **Edit on the slide.** Click the title, a text or the code on the slide in the middle and type there. While a text is being edited, a bar above the slide formats the selection: bold, italic, strikethrough, bulleted and numbered lists, link, six text colours, three text sizes and **Clear formatting**. Enter ends a title edit, Escape leaves the title or the code. The fields in **Slide content** show the same text as Markdown and stay in sync, so either place can be used. Colour and size are saved as `<span style="color:…">` or `<span style="font-size:…em">` inside the Markdown; no other inline style is kept. Editing on the slide is off while **Preview steps** is on.
- **Options of a single element.** The bar above the slide changes with what is selected. Click an **image** for its size (Small to Extra large) and fit (layout default, show the whole image, fill the frame), and type a caption under it. Click the **code** for its size and for **Highlight lines**, for example `2, 5-7`. With the caret in a **table**, the bar adds or removes rows and columns; **Insert table** puts a new one into a text. **Background** in the slide toolbar sets a colour or an image behind one slide instead of the theme's background. The same options are fields in **Slide content**. All of them show in the presentation, the thumbnails and the PDF; highlighted code lines do not show in thumbnails and the PDF, where code is plain text.
- **Layout** offers title and comparison presets for text, split and full-image presets for images, and code with an explanation beside it. Switching layouts preserves the fields you already entered. Thumbnails use the shared slide renderer and defer offscreen content; video thumbnails remain static. The preview warns when content extends beyond the slide or a scrollable code panel.
- **Title size** and **Text size** (Small, Normal, Large, Extra large) scale the theme's type on the selected slide. **Alignment** sets left, centered, right or justified text. **Normal** and **Auto** keep the theme and layout defaults, so existing decks look the same.
  - Justify affects body text only; titles keep the layout's alignment. List items and table cells stay left-aligned.
  - Text size and Alignment appear on slides whose preview shows body text: text, link, image and explained code. Every slide has a title size.
  - The settings apply to the presentation, previews, thumbnails and PDF, and are saved in JSON exports. The overflow warning also catches text that a larger size pushes off the slide.
- The **Description**, second column or explanation, and **Presenter notes** fields have a Markdown toolbar for bold, italic, strikethrough, bulleted and numbered lists, and links. Ctrl/Cmd+B and Ctrl/Cmd+I format the selection. Every button except Link removes its formatting when used again, and Ctrl/Cmd+Z inside the field undoes a change.
- **File → Presentations** opens the local library. Create, open or duplicate named presentations; each keeps its slides, theme, transition, target duration and import backup. Existing single-deck saves migrate automatically. Undo history resets when switching presentations. The library is local to this browser and device; keep exported JSON backups.
- Use the **trash icon** beside a saved presentation to remove it from the library. **Undo deletion** restores deleted presentations in reverse order, including notes, settings and import backups, even after reloading. Deleting the last presentation opens a new blank one. Deleting only removes the presentation from the list: its file in `decks` stays and can be opened again. Deleted copies remain in browser storage for recovery.
- Slides save in this browser as you edit, and a live file is saved to `decks` as well. The editor displays a warning if saving fails; use **File → Export JSON** before closing the page. Rename the presentation at the top to choose the exported filename; the JSON content remains the compatible slide array.
- **File → Import JSON** accepts the existing JSON array format, including an empty array. **Undo import** restores the previous deck. The backup survives a reload when browser storage is available.
- **File → Export PDF** opens one printable page per slide. Use **Print / Save PDF**, then choose **Save as PDF**, landscape, no margins and background graphics. Images and fonts are given time to load. Speaker notes are excluded; videos and commands appear as static content. Links to external images still need to be reachable. Review the preview and overflow warnings before exporting; PDF pages do not expand to fit oversized content. JSON export remains a slide array, so it carries layouts and notes but not the library's theme, name or timer settings.
- **Undo** and **Redo** cover edits, adding, deleting, duplicating, reordering and importing slides. Up to 60 editing steps are kept for this session; nearby keystrokes in the same field are grouped. Use Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z outside text fields. Inside a field, the browser handles text undo; the toolbar buttons always undo deck edits. History resets on reload, while the latest saved slides and import backup remain.
- Use the drag handle or the move buttons to reorder slides. Keyboard dragging uses Space to pick up, arrows to move, and Space to drop. **Duplicate slide** copies all content and command settings. Deleting a slide can be undone from the toolbar.
- **Present** starts at the beginning; **Present from here** starts at the selected slide. Command previews are inert and videos do not autoplay in the editor.
- In **Slide content → Presentation steps**, enable **Reveal content step by step**. Text/link slides reveal paragraphs, top-level list items and tables in order; comparison slides reveal the left column before the right. Code groups use blank lines by default, or enter cumulative line endpoints such as `3, 6, 10`. Image slides start with their main image, then show the additional **image steps** in order. Each step can use a local media file or URL and can be moved or removed.
- Use **Preview steps** below the editor preview to test the sequence. During presentation, arrow keys, Space, navigation buttons and gestures advance/reverse steps before changing slides. Clicking non-interactive slide content also advances a reveal-enabled slide. Going back to a previous slide shows its final step; jumping to a slide starts at step 0. The private current-slide preview stays synchronized. Thumbnails, the complete editor preview and PDF show all text/code and the final diagram. Reveal settings are optional and survive JSON export/import; existing decks keep their current behavior.
- Set **Planned time (seconds)** per slide. Blank or `0` shares the remaining target time among slides without an explicit time. The private presenter window shows total time, accumulated time on the current slide and whether the current slide is ahead of or behind its scheduled time window. Pauses do not count, revisits accumulate, and reset clears both clocks. **Present from here** plans the session from that slide onward; returning to an earlier slide is labelled outside the plan. If explicit slide times exceed the target, the private view warns instead of shortening them silently.
- In the private window, open **Presenter display** to adjust the notes font size, current/next preview widths and notes/timer panel widths. These preferences are saved in this browser. Notes support sanitized Markdown, including headings, emphasis and lists. Narrow windows stack panels vertically. Timing and display controls remain private.
- **Settings** contains theme, gesture/camera, target duration and transition controls. **Transition** offers the original Classic effect, Quick, or Instant. The operating system's reduced-motion preference disables slide entrance animations.
- In presentation mode, use arrow keys or Space to navigate, **N** for notes, **C** for gestures and Escape to leave. These keys are shown at the bottom of the first slide until you move on.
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

Tests cover library migration and independent copies, failed and malformed storage, layout rendering and overflow warnings, text formatting and the Markdown toolbar, static PDF pages and note exclusion, presenter timers and window lifecycle, camera cancellation, worker shutdown, polling, Markdown sanitization, slide types, local-only command access and terminal streaming. Terminal integration tests start harmless Node.js processes and verify output, input and termination. The synthetic browser worker check does not prove live hand recognition or camera/PiP behavior on every device; those still need a manual check on the presenting machine. The browser's final PDF save dialog and native presenter-window appearance also need a check in the browser used for the presentation.
