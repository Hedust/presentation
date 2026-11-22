# Project profile (used by the triage router — edit freely)

- **Type:** web app (presentation editor + player)
- **Stack:** Vite + React, framer-motion, Vitest, ESLint
- **Phase:** active product (editor redesign in phases since 2026-11-22, see `docs/editor-redesign-plan.md`; everything else is finished and stays as it is)
- **Existing conventions:** themes as `src/themes/<id>.js` + `<id>.css` pairs (copied from `_template.*`); decks as slide-array JSON in `decks/`, media in `media/`. Work goes through PRs; the user merges them.
- **Testing:** logic-only — no tests for themes, decks or styling
- **Run / UI:** `npm run dev` → http://localhost:5173
- **Preferred frameworks:** none fixed; gstack browser QA for visual checks is fine
- **Notes:** Decks in `decks/` are live files: while `npm run dev` runs, editing the JSON updates the open app at once and app edits are saved back (see `decks/README.md`), so change deck content by editing the file. UI and code in English, chat in Hungarian. Theme-dependent styling must also go into `src/themes/_template.css`.
