# Editor redesign plan

Goal: turn the editor into a direct slide editor (concept A): the slide in the middle, labeled tools above it, speaker notes under it, and editing that happens on the slide itself. The user chose this layout, the dark-only look in `DESIGN.md`, and three levels of richer editing on 2026-11-22.

Architecture: the editor chrome uses its own `--ui-*` tokens from `DESIGN.md` and never reads the deck's theme. `SlideContent` stays the one renderer for the editor preview, thumbnails, presentation and PDF, so anything a slide can show must be rendered there. The deck file stays a JSON array of slides; every new capability is an optional field that `normalizeSlide` validates.

## Contracts

- Existing deck files stay valid. New fields are optional and missing values render exactly as today.
- The deck file stays easy to edit by hand and by an assistant: flat fields per slide, no generated ids inside text, stable `id` per slide and per free element.
- Slide themes in `src/themes` are untouched by chrome work. Chrome CSS does not use theme variables; slide CSS does not use `--ui-*`.
- Controls keep their accessible names when they move (for example `Layout`, `Title size`, `Presenter notes`), so tests and screen readers follow.
- Live file sync keeps working: every edit goes through the same `onChange(field, value)` path and lands in the file.
- Presentation mode, presenter window and PDF show the same result as the editor canvas.

## Phases

Each phase is one pull request and can ship on its own.

- [x] **1. Shell and design system.** `DESIGN.md` (dark), `--ui-*` tokens, top bar, slide toolbar (type, layout, sizes, alignment, order, duplicate, delete), cards for slides, stage and content, notes dock with planned time under the preview, status line with planned total against the target. Content fields stay in a slimmer side panel.
- [x] **2. Editing on the slide.** Click the title, text, second column or code on the canvas to edit it in place (`SlideEditable.jsx`, `Markdown.jsx`). A bar above the slide formats the selection: bold, italic, strikethrough, lists, link, text colour and size, clear formatting (`SlideFormatBar.jsx`). Text stays Markdown: `htmlToMarkdown.js` turns the edited DOM back into Markdown, and colour and size are stored as inline `<span style>` limited to `color` and `font-size`, the only inline styles the sanitizer keeps. The fields in the side panel stay as the Markdown view of the same text; removing them is a later decision.
- [x] **3. Settings per element.** The bar above the slide shows the options of what is selected: image size and fit, code size and highlighted lines, rows and columns of a table. A caption can be typed under an image, and **Background** in the slide toolbar sets a colour or image for one slide. New optional fields: `imageSize`, `imageFit`, `imageCaption`, `codeSize`, `codeHighlight`, `background`. `slideFormat()` turns them into custom properties, a class and a background on the slide frame, so presentation, thumbnails and PDF follow. `background` accepts only a hex colour or an image address (`slideBackground()`).
- **4. Free extra elements: dropped.** Text boxes, images, arrows and highlights placed freely above the layout. The user decided against it on 2026-11-22, see below.

Not planned: a full free canvas where layout elements themselves move. It needs a new data model and a deck migration, and makes the file hard to edit by hand.

## Why free elements were dropped

Free elements are only useful if they stay where they were put, and the presentation does not draw a slide the way the editor preview does. The preview renders a fixed 1280×720 canvas and scales it; presentation mode lays the same content out fluidly for the screen. Measured on slide 4 of `Load Balanced Containers on AWS` at 1920×1080: the code block is 47% of the slide's width in the preview and 31% in the presentation, its centre sits 11% of the slide away, the title 16%. An arrow drawn onto a code line in the editor would miss by that much on screen.

Making them exact needs presentation mode to draw the same fixed 16:9 canvas as the editor. That changes how every existing deck looks when presented (larger content, bars on screens that are not 16:9). Offered the choice, the user preferred to keep the presentation as it is and to do without free elements.

The same gap means that sizes chosen in the editor (image size, code size, text size) look somewhat different on screen. **Present from here** shows the real result.

## Verification per phase

- `npm test`, `npm run lint`, `npm run build`.
- Logic tests only for new logic: the sanitizer allow-list (phase 2), Markdown table round trip (phase 3), element geometry and normalization (phase 4).
- A browser check at 1440, 1100 and 720 px, with a deck file open as a live file.
