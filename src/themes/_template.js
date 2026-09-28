/*
 * Theme starter for the current editor and presentation mode.
 *
 * 1. Copy _template.js to my-theme.js and _template.css to my-theme.css.
 * 2. Replace "my-theme" in both files with your unique theme ID.
 *    Use lowercase letters, digits and hyphens, starting with a letter.
 * 3. Set the label, page title and CSS palette, then choose Settings > Theme.
 *
 * Both files are discovered automatically. No index.js, index.css or
 * component edits are needed. Do not import _template.css from this file.
 * Files starting with _ are excluded from automatic discovery.
 * See README.md in this folder for folder-based themes and verification.
 */

const template = {
    id: 'my-theme',
    label: 'My theme',                     // Settings > Theme
    pageTitle: 'My presentation',          // Browser tab title
    cameraLoading: 'Starting the camera…', // Gesture camera loading status
};

// These are the fields used by the current interface. The old hero, card
// and navbar copy/icon settings are not used by the current editor.
// Omitted optional fields inherit dungeon defaults. Empty strings and null
// explicitly override defaults, so omit unused settings instead.
// Slide types and layouts are built into the app, not registered by a theme.

export default template;
