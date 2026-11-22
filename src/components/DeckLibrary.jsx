import { useEffect, useRef } from 'react';
import { Copy, Plus, X, Layers, Trash2, Undo2, FileJson, MonitorSmartphone } from 'lucide-react';
import './toolkit.css';
import ProjectDecks from './ProjectDecks';

export default function DeckLibrary({ decks, activeId, deletedDecks = [], deletionDisabled, onDelete, onUndoDelete, onSelect, onCreate, onDuplicate, onOpenFile, onClose, error }) {
    const dialog = useRef(null);
    const undoButton = useRef(null);
    const previousDeletedCount = useRef(deletedDecks.length);
    useEffect(() => {
        if (previousDeletedCount.current !== deletedDecks.length) {
            (undoButton.current || dialog.current.querySelector('button'))?.focus();
        }
        previousDeletedCount.current = deletedDecks.length;
    }, [deletedDecks.length]);
    useEffect(() => {
        const element = dialog.current;
        const previous = document.activeElement;
        element.showModal?.();
        if (!element.open) element.setAttribute('open', '');
        element.querySelector('button')?.focus();
        return () => previous?.focus?.();
    }, []);
    return <dialog ref={dialog} className="deck-library" aria-labelledby="library-title" onCancel={event => { event.preventDefault(); onClose(); }}>
        <header><div><p className="toolkit-kicker">YOUR WORKSPACE</p><h2 id="library-title">Presentations</h2></div><button className="workspace-icon" aria-label="Close presentations" onClick={onClose}><X size={20} /></button></header>
        <p className="library-hint">A presentation marked with a file lives in the project's <strong>decks</strong> folder: while <code>npm run dev</code> is running, edits here are saved to that file and changes to the file appear here. The others are stored only in this browser.</p>
        {error && <p className="library-warning">{error}</p>}
        {deletedDecks.length > 0 && <div className="library-deleted">
            <span role="status">Deleted “{deletedDecks.at(-1).deck.name || 'Untitled presentation'}”. {deletedDecks.length > 1 && `${deletedDecks.length} deletions can be undone.`}</span>
            <button ref={undoButton} className="workspace-action" disabled={deletionDisabled} onClick={onUndoDelete}><Undo2 size={16} /> Undo deletion</button>
        </div>}
        <div className="library-decks">{decks.map(deck => <article key={deck.id} className={deck.id === activeId ? 'active-deck' : ''}>
            <button className="library-open" aria-label={`Open ${deck.name || 'Untitled presentation'}`} onClick={() => onSelect(deck.id)}>
                <Layers size={24} /><span><strong>{deck.name || 'Untitled presentation'}</strong><small>{deck.slides.length} slides · {deck.theme}{deck.id === activeId ? ' · Current' : ''}</small>
                    <small className="library-location">{deck.sourceFile ? <><FileJson size={12} /> decks/{deck.sourceFile}</> : <><MonitorSmartphone size={12} /> This browser only</>}</small></span>
            </button>
            <button className="workspace-icon" aria-label={`Duplicate ${deck.name || 'Untitled presentation'}`} title="Duplicate presentation" onClick={() => onDuplicate(deck)}><Copy size={17} /></button>
            <button className="workspace-icon library-delete" aria-label={`Delete ${deck.name || 'Untitled presentation'}`} title={deck.sourceFile ? 'Remove from this list (the file stays in decks)' : 'Delete saved presentation'} disabled={deletionDisabled} onClick={() => onDelete(deck.id)}><Trash2 size={17} /></button>
        </article>)}</div>
        <button className="btn btn-primary" onClick={onCreate}><Plus size={17} /> New presentation</button>
        <ProjectDecks onOpen={onOpenFile} linked={decks.flatMap(deck => deck.sourceFile ? [deck.sourceFile] : [])} />
    </dialog>;
}
