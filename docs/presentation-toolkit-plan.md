# Presentation toolkit implementation plan

Goal: finish the previously proposed layout, presenter, thumbnail, PDF and multiple-deck features while retaining existing presentation behavior.

Architecture: keep a shared slide renderer for presentation, preview, thumbnails and printable output. Store named decks in a versioned local library, with each editor instance owning its undo history. Render private presenter tools in a separate window; never render private notes in print output.

## Contracts

- Existing JSON arrays remain valid and remain the JSON export format.
- Optional slide fields: layout (standard, title, split, comparison, full-image, code-explained), secondaryTitle and secondaryText. Missing or unknown layouts use standard.
- SlideContent accepts currentSlide, instant, preview and staticMedia. Static media does not execute commands, play videos, or include presenter notes.
- PresentationMode accepts presenterMinutes, default 5, and retains the existing initialIndex and gesture interfaces.
- Library persistence is versioned and validated. Failed writes must remain visible and must not silently discard an unsaved deck on switching. Undo/import backup belong to their own deck.
- PDF uses a dedicated landscape print view and the browser's Save as PDF flow. Each slide occupies one page; private notes are excluded. Video and command content use static placeholders.

## Implementation and verification

- [x] Layouts, shared thumbnails and measured overflow feedback: component tests; browser checks of the five new presets and Dungeon, Studio and Space themes.
- [x] Private presenter tools: timer, next slide, jump navigation, lifecycle/privacy tests, idle-control behavior.
- [x] Multiple-deck library: migrate legacy storage, create/rename/duplicate/switch, separate undo/import backup, quota and malformed-storage tests.
- [x] PDF: printable pages, font/image readiness, page size and note-exclusion tests; browser preview verification.
- [x] Integrate, review, full tests, lint, build, and targeted browser verification after final changes.

Review focus: malformed stored libraries; writes failing during a deck switch; asynchronous imports after switching decks; blocked or closed presenter windows; very long text and static export of interactive media.

## Verification — 2026-09-23

- 59 tests across 14 files passed; ESLint and the production build passed. Logs: toolkit-final-tests.log, toolkit-final-lint.log, toolkit-final-build.log (ignored local files).
- Browser: created/renamed/duplicated decks, changed a copy, reloaded, and verified the original stayed intact with a fresh undo history. Verified comparison, title, code explanation, full-image and split layouts, thumbnails and selected-slide presentation.
- Browser: checked settings and library at 320px, five static PDF pages at 390px, and desktop layouts at 1440px. Export contains no private notes. A missing image stops export with retry and explicit skip controls.
- Fixed a false overflow warning caused by font descenders and protected malformed legacy storage even when switching to a newly created deck. Tests cover both regressions and retaining unsaved edits in memory while library writes fail.
- Private-window timer/navigation/lifecycle and note privacy have automated coverage. The native presenter/PiP window appearance, real camera gestures, native window sharing and the final browser PDF save dialog were not verified end to end here. PDF export uses the browser print flow, not a direct PDF download.
- The usual 127.0.0.1:4180 view was reopened after testing on the separate localhost origin. No push or PR was made for this feature branch in this implementation turn.
