# Adding a theme

Copy `_template.js` to `my-theme.js` and `_template.css` to `my-theme.css`. The pair is a working starting point with a dark blue palette and system fonts. Set the JavaScript `label`, `pageTitle` and `cameraLoading`, then adjust the CSS colors and fonts. No index edits, component edits or manual CSS imports are needed.

If you choose a different ID, replace every `my-theme` occurrence in both copies, including CSS selectors and the keyframe name. Keep the filenames aligned with the ID for clarity; the registry identifies themes by the exported `id`. Leave the underscore-prefixed originals as reusable templates.

Alternatively, put the definition in `my-theme/index.js` and CSS files directly inside `my-theme/`. The module must have a default export. IDs start with a lowercase letter and contain only lowercase letters, digits and hyphens. Scope styles to `[data-theme="my-theme"]` so they do not affect other themes.

The current interface uses `id`, `label`, `pageTitle` and `cameraLoading`. Older themes also contain hero text and icon settings; those are not needed by the current editor. Missing optional settings and icons inherit the default theme. Empty strings and `null` override defaults instead of inheriting them. Invalid definitions and duplicate IDs are skipped with a console warning; duplicate IDs keep the first module in filename order. The built-in `dungeon` fallback is reserved. Theme module filenames beginning with `_`, top-level CSS filenames beginning with `_`, and theme directories beginning with `_` are ignored. Keep a folder-based template in an underscore-prefixed directory to exclude all its CSS too.

The CSS starter covers the current editor, presentation library, slide previews and audience background. It includes `--ui-muted`, monospace fonts and the shared text/glass aliases. Keep selectors under your theme's `[data-theme]`; avoid global `:root`, `body` or unscoped component overrides. Layouts such as comparison, diagrams and code explanations already use shared styles. Themes do not need to register slide types or duplicate those layout rules. Code highlighting and white text over full-image captions have their own colors.

The optional CSS wipe applies to **Classic** transitions only. Keep its duration at 760ms and opaque full coverage between 45% and 60% so the slide change at 350ms stays hidden. **Quick**, **Instant** and reduced-motion behavior are controlled by the app. The starter hides the default flame; use a scoped `.pokeball-wipe::before` for a custom emblem. There is no need to edit `WIPE_EMBLEMS`.

The theme appears under **Settings → Theme**. Vite detects additions while `npm run dev` is running; reload if needed. Rebuild production/preview output with `npm run build` after adding or changing a theme. JavaScript theme files must be valid modules; syntax or import errors still need to be corrected before the app can build.

Before using a theme, check readable text and focus outlines in the editor and Presentations dialog, Markdown tables, comparison and diagram slides, the audience view and the separate presenter window. Try Classic and Quick transitions, then switch back to a built-in theme to check style isolation. Also check Print/PDF because print styles can differ from the screen. Run `npm run lint` and `npm run build` from the project root.
