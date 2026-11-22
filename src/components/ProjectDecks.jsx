import { useEffect, useState } from 'react';
import { FileJson, RefreshCw } from 'lucide-react';
import { readProjectDecks, watchDeckFiles } from '../utils/projectDeckFiles';

// Files in the decks folder that are not in the presentation list yet.
export default function ProjectDecks({ onOpen, linked = [] }) {
    const [result, setResult] = useState({ decks: [], errors: [], loading: true });
    const [revision, setRevision] = useState(0);
    useEffect(() => {
        let active = true;
        readProjectDecks().then(data => { if (active) setResult({ ...data, loading: false }); })
            .catch(() => { if (active) setResult({ decks: [], errors: ['Could not read the decks folder. Try refreshing.'], loading: false }); });
        return () => { active = false; };
    }, [revision]);
    useEffect(() => watchDeckFiles(() => setRevision(value => value + 1)), []);
    const unopened = result.decks.filter(deck => !linked.includes(deck.path));
    return <section className="project-decks" aria-labelledby="project-decks-title">
        <header><h3 id="project-decks-title">More files in decks</h3><button className="workspace-icon" aria-label="Refresh deck files" disabled={result.loading} onClick={() => { setResult({ ...result, loading: true }); setRevision(value => value + 1); }}><RefreshCw size={17} /></button></header>
        <p className="library-hint">Open a file to add it to the list above. It stays linked to the file.</p>
        {result.loading && <p role="status">Reading deck files…</p>}
        {result.errors.length > 0 && <div className="library-warning" role="alert"><strong>Some files could not be loaded.</strong><ul>{result.errors.map(error => <li key={error}>{error}</li>)}</ul></div>}
        {!result.loading && !result.decks.length && <p>No presentations found. Put slide JSON files in the project's decks folder.</p>}
        {!result.loading && result.decks.length > 0 && !unopened.length && <p>Every file in decks is already in the list above.</p>}
        <div className="library-decks">{unopened.map(deck => <article key={deck.path}><button className="library-open" disabled={result.loading} aria-label={`Open file ${deck.path}`} onClick={() => onOpen(deck)}><FileJson size={24} /><span><strong>{deck.name}</strong><small>{deck.slides.length} slides · decks/{deck.path}</small></span></button></article>)}</div>
    </section>;
}
