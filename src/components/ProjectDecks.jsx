import { useEffect, useState } from 'react';
import { FileJson, RefreshCw } from 'lucide-react';
import { readProjectDecks } from '../utils/projectDeckFiles';

export default function ProjectDecks({ onOpen }) {
    const [result, setResult] = useState({ decks: [], errors: [], loading: true });
    const [revision, setRevision] = useState(0);
    useEffect(() => {
        let active = true;
        readProjectDecks().then(data => { if (active) setResult({ ...data, loading: false }); })
            .catch(() => { if (active) setResult({ decks: [], errors: ['Could not read the decks folder. Try refreshing.'], loading: false }); });
        return () => { active = false; };
    }, [revision]);
    return <section className="project-decks" aria-labelledby="project-decks-title">
        <header><h3 id="project-decks-title">Files in decks</h3><button className="workspace-icon" aria-label="Refresh deck files" disabled={result.loading} onClick={() => { setResult({ ...result, loading: true }); setRevision(value => value + 1); }}><RefreshCw size={17} /></button></header>
        <p className="library-hint">Open a file to continue its saved presentation. A copy is created only the first time; your edits are kept and the original JSON stays unchanged.</p>
        {result.loading && <p role="status">Reading deck files…</p>}
        {result.errors.length > 0 && <div className="library-warning" role="alert"><strong>Some files could not be loaded.</strong><ul>{result.errors.map(error => <li key={error}>{error}</li>)}</ul></div>}
        {!result.loading && !result.decks.length && <p>No presentations found. Put slide JSON files in the project's decks folder.</p>}
        <div className="library-decks">{result.decks.map(deck => <article key={deck.path}><button className="library-open" disabled={result.loading} aria-label={`Open file ${deck.path}`} onClick={() => onOpen(deck)}><FileJson size={24} /><span><strong>{deck.name}</strong><small>{deck.slides.length} slides · {deck.path}</small></span></button></article>)}</div>
    </section>;
}
