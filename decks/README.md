# Presentations as files

Every `.json` file in this folder (subfolders work) is a presentation: an array of slide objects. The filename becomes the presentation name.

## Live files

Open a file once from **File → Presentations → More files in decks**. It then stays linked to the file while `npm run dev` is running:

- **Edit in the app** → the file is saved about half a second later.
- **Edit the file** (text editor, AI assistant, `git pull`) → the app shows the change at once, marks the changed slides and offers **Undo**. No import or reload is needed, also while presenting.
- The line under the presentation name tells where the deck is stored: `Live file · decks/<name>.json`, or `Saved in this browser only`.
- **File → Save to decks folder** turns a browser-only presentation into a file here.

The file always wins. If it changed while the app was closed, or differs from the copy in the browser the first time it is linked, the app loads the file and offers **Restore browser version**. An edit made in the app never overwrites a newer file it has not seen. A file with invalid JSON is reported and left untouched until it is fixed; a deleted file can be created again with **Save to decks folder**.

Theme, transition and target duration are settings of the app, saved in the browser, not in the file. The file is written in the same format as **File → Export**, so every slide gets all fields after the first edit in the app.

A build (`npm run build`) copies these files to `dist/decks` read-only: the app then keeps the browser copy, as it does on any static host. Deck contents, including presenter notes, are part of the build, so publish only files you intend to distribute. Media is referenced by path; keep matching files in `media`.

## Slide fields

Only `title` and `type` matter for a minimal slide; everything else is optional. Keep each `id` unique and stable, because the app follows a slide by its id.

| Field | Values |
|---|---|
| `id` | unique string or number |
| `type` | `text`, `image`, `video`, `code`, `link`, `command` |
| `layout` | `standard`, `title`, `split`, `comparison`, `full-image`, `diagram`, `code-explained` |
| `title`, `description` | text; `description` is Markdown. Words can be coloured or resized with `<span style="color:#ef4444">` and `<span style="font-size:1.3em">` (hex colours, 0.5em to 3em); other inline styles are dropped |
| `secondaryTitle`, `secondaryText` | second column (`comparison`) or explanation (`code-explained`), Markdown |
| `image` | URL or `/media/<file>` for image and video slides |
| `imageSteps` | further images revealed step by step |
| `code`, `codeStepEnds` | code, and line endpoints for reveal such as `"3, 6, 10"` |
| `href`, `linkText` | link slides |
| `command`, `cwd`, `appUrl`, `terminal` | command slides |
| `reveal` | `true` shows the content step by step |
| `notes` | presenter notes, Markdown |
| `plannedSeconds` | planned time for the slide |
| `titleSize`, `textSize` | `small`, `normal`, `large`, `xlarge` |
| `textAlign` | `auto`, `left`, `center`, `right`, `justify` |
| `imageSize`, `codeSize` | `small`, `normal`, `large`, `xlarge` |
| `imageFit` | `auto` (the layout decides), `contain` (whole image), `cover` (fill the frame) |
| `imageCaption` | short text under the image |
| `codeHighlight` | highlighted code lines such as `"2, 5-7"` |
| `background` | a hex colour such as `#1e293b`, or an image address (`/media/<file>` or `https://…`), for this slide only |
