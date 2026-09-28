# Presentations from files

Put exported slide-array `.json` files here, including in subfolders. Open **File → Presentations → Files in decks** to see them. The filename becomes the presentation name. Invalid files show an error without blocking other decks.

The first time you open a file, an editable copy is saved in browser storage using the current presentation's theme and settings. Opening the same file again returns to that saved presentation, including after renaming it or reloading the app. It preserves your edits even if the source file changes. Older copies with the exact same name and slide content are reused too; existing duplicates are not deleted. Use the presentation's Duplicate button for an intentional separate copy. Export JSON to save your edits back to a file; the original JSON is never overwritten automatically.

During `npm run dev`, adding, editing or removing a deck is detected by Vite. If needed, reopen the library or reload the page. **Refresh deck files** retries reading the current list. A built/preview version contains the files present at build time: run `npm run build` again after changing this folder.

Deck contents, including presenter notes, are included in the build. Use only files you intend to distribute when publishing. Media is referenced by path; keep matching files in `media`.
