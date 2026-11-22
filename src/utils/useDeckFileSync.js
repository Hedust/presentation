import { useEffect, useRef, useState } from 'react';
import { parseDeckText, serializeDeck } from './deckFiles';
import { readDeckCatalog, readDeckFile, writeDeckFile, watchDeckFiles } from './projectDeckFiles';

const SAVE_DELAY = 400;
const sameContent = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

// Keeps an open presentation and its JSON file in the decks folder identical.
//  - Edits made in the app are written to the file shortly after they happen.
//  - Changes made to the file (a text editor, an AI assistant) are handed to
//    `onFileChange(slides, { initial })`; `initial` marks the first read after
//    opening, when the browser copy and the file had drifted apart.
// The file wins a conflict; the app's version stays reachable through undo.
//
// state: 'local'      no linked file, or no writable server: browser only
//        'connecting' first read in progress
//        'synced' | 'saving'
//        'missing'    the linked file no longer exists
//        'invalid'    the file is not a valid deck; nothing is written to it
//        'offline'    the server stopped answering
export function useDeckFileSync({ path, slides, onFileChange }) {
    const [writable, setWritable] = useState(false);
    const [status, setStatus] = useState({ path: null, state: 'connecting' });
    const latest = useRef({ slides, onFileChange });
    const engine = useRef(null);
    const queue = useRef(Promise.resolve());
    useEffect(() => { latest.current = { slides, onFileChange }; });

    useEffect(() => {
        let active = true;
        readDeckCatalog().then(catalog => { if (active) setWritable(catalog.writable); }, () => { /* no server: browser only */ });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (!path || !writable) return;
        let active = true, timer = null;
        // The file as last read or written: { version, slides } when usable.
        let known = null;
        const show = state => { if (active) setStatus({ path, state }); };
        // Reads and writes run one at a time, so a write never races the read it depends on.
        const run = task => { queue.current = queue.current.then(task).catch(error => { console.error('Deck file sync failed:', error); show('offline'); }); };

        const push = async () => {
            const target = latest.current.slides;
            if (!known?.slides || target === known.slides) return;
            show('saving');
            const result = await writeDeckFile(path, serializeDeck(target), known.version, { leaving: !active || document.visibilityState === 'hidden' });
            if (result.conflict) { if (active) await pull(); return; }
            known = { version: result.version, slides: target };
            show(latest.current.slides === target ? 'synced' : 'saving');
        };
        const pull = async (initial = false) => {
            const file = await readDeckFile(path);
            if (!active) return;
            if (file.missing) { known = null; show('missing'); return; }
            if (known?.version !== file.version) {
                let parsed;
                try { parsed = parseDeckText(file.text); } catch { known = { version: file.version }; show('invalid'); return; }
                const current = latest.current.slides;
                if (sameContent(parsed, current)) known = { version: file.version, slides: current };
                else {
                    known = { version: file.version, slides: parsed };
                    // Recorded at once so a write that is already scheduled sees the file's version.
                    latest.current.slides = parsed;
                    latest.current.onFileChange(parsed, { initial });
                }
            }
            if (!known.slides) return;
            show('synced');
            // Edits made while the server was unreachable.
            if (latest.current.slides !== known.slides) await push();
        };
        const flush = () => {
            if (timer === null) return;
            clearTimeout(timer);
            timer = null;
            run(push);
        };
        const refresh = () => run(() => pull());
        const whenVisible = () => { if (document.visibilityState === 'visible') refresh(); };

        engine.current = {
            refresh,
            edited(next) {
                if (!known?.slides || next === known.slides) return;
                clearTimeout(timer);
                timer = setTimeout(flush, SAVE_DELAY);
            },
        };
        run(() => pull(true));
        const stopWatching = watchDeckFiles(changed => { if (changed === path) refresh(); });
        window.addEventListener('focus', whenVisible);
        document.addEventListener('visibilitychange', whenVisible);
        window.addEventListener('pagehide', flush);
        return () => {
            flush();
            active = false;
            engine.current = null;
            stopWatching();
            window.removeEventListener('focus', whenVisible);
            document.removeEventListener('visibilitychange', whenVisible);
            window.removeEventListener('pagehide', flush);
        };
    }, [path, writable]);

    useEffect(() => { engine.current?.edited(slides); }, [slides]);

    const state = !path || !writable ? 'local' : status.path === path ? status.state : 'connecting';
    return { state, writable, refresh: () => engine.current?.refresh() };
}
