import { useEffect, useRef, useState } from 'react';
import { Plus, Play, Download, Upload, Settings2, ChevronDown, Undo2, Redo2, Layers, Save } from 'lucide-react';
import { THEME_LIST } from '../themes';

// Where the open presentation is stored, in the words shown under its name.
const describeStorage = ({ state, path }) => ({
    local: ['save-local', 'Saved in this browser only', 'This presentation exists only in this browser. Use File → Save to decks folder to keep it as a file.'],
    connecting: ['save-busy', `Opening decks/${path}…`, ''],
    synced: ['save-live', `Live file · decks/${path}`, 'Every edit is saved to this file, and changes made to the file appear here at once.'],
    saving: ['save-busy', `Saving to decks/${path}…`, ''],
    missing: ['save-warning', `decks/${path} is missing · saved in this browser only`, 'The linked file was moved or deleted. Use File → Save to decks folder to create it again.'],
    invalid: ['save-warning', `decks/${path} is not a valid deck · edits stay in this browser`, 'The file must be a JSON array of slides. Syncing resumes as soon as the file is fixed.'],
    offline: ['save-warning', 'Local server not responding · saved in this browser', 'Start "npm run dev" again to keep syncing with the decks folder.'],
}[state]);

export default function Navbar({ onAddSlide, onPresent, onExport, onExportPdf, onOpenLibrary, onImport, slideCount, theme, onThemeChange, gesturesEnabled, onGesturesToggle, showCameraPreview, onPreviewToggle, transitionMode, onTransitionChange, presenterMinutes, onPresenterMinutesChange, deckName, onDeckNameChange, storageError, fileStatus = { state: 'local', path: null }, onSaveToDecks, canUndo, canRedo, onUndo, onRedo }) {
    const [menu, setMenu] = useState(null);
    const root = useRef(null);
    const fileButton = useRef(null);
    const settingsButton = useRef(null);
    const [storageClass, storageText, storageHelp] = describeStorage(fileStatus);
    const linked = !!fileStatus.path && fileStatus.state !== 'missing';
    useEffect(() => {
        if (!menu) return;
        const outside = event => { if (!root.current?.contains(event.target)) setMenu(null); };
        const escape = event => {
            if (event.key !== 'Escape') return;
            (menu === 'file' ? fileButton : settingsButton).current?.focus();
            setMenu(null);
        };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('keydown', escape);
        document.addEventListener('focusin', outside);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); document.removeEventListener('focusin', outside); };
    }, [menu]);
    return <header className="editor-topbar" ref={root}>
        <div className="workspace-brand"><button className="workspace-logo" aria-label="All presentations" title="All presentations: open, create or switch" onClick={() => { setMenu(null); onOpenLibrary(); }}><Layers size={20} /></button><div className="deck-identity">
            <input aria-label="Presentation name" className="deck-name" value={deckName} onChange={e => onDeckNameChange(e.target.value)} placeholder="Untitled presentation" />
            <span className={`save-indicator ${storageError ? 'save-failed' : storageClass}`} role={storageError ? 'alert' : 'status'} title={storageError ? undefined : storageHelp || undefined}>{storageError || storageText}</span>
        </div></div>
        <nav className="workspace-toolbar" aria-label="Deck actions">
            <div className="toolbar-menu">
                <button ref={fileButton} className="workspace-action" aria-expanded={menu === 'file'} aria-controls="file-menu" onClick={() => setMenu(menu === 'file' ? null : 'file')}>File <ChevronDown size={13} /></button>
                <div id="file-menu" className="workspace-popover file-popover" hidden={menu !== 'file'}>
                    <button onClick={() => { setMenu(null); onOpenLibrary(); }}><Layers size={16} /> Presentations</button>
                    {onSaveToDecks && <button onClick={() => { setMenu(null); onSaveToDecks(); }}><Save size={16} /> Save to decks folder</button>}
                    <hr />
                    <label className="file-import-action"><Upload size={16} /> Import JSON<input aria-label="Import JSON" type="file" accept=".json" onChange={event => { onImport(event); setMenu(null); }} /></label>
                    <button onClick={() => { onExport(); setMenu(null); }}><Download size={16} /> Export JSON</button>
                    <button disabled={!slideCount} onClick={() => { setMenu(null); onExportPdf(); }}><Download size={16} /> Export PDF</button>
                    <p>{linked ? `This presentation is the file decks/${fileStatus.path}. Edits are saved there automatically.` : 'This presentation is stored only in this browser.'} JSON keeps all slide content and presenter notes.</p>
                </div>
            </div>
            <div className="history-actions"><button className="workspace-icon" onClick={onUndo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)"><Undo2 size={17} /></button><button className="workspace-icon" onClick={onRedo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)"><Redo2 size={17} /></button></div>
            <div className="toolbar-menu">
                <button ref={settingsButton} className="workspace-action" aria-label="Settings" aria-expanded={menu === 'settings'} aria-controls="settings-menu" onClick={() => setMenu(menu === 'settings' ? null : 'settings')}><Settings2 size={17} /><span className="toolbar-label">Settings</span></button>
                <div id="settings-menu" className="workspace-popover settings-popover" hidden={menu !== 'settings'}>
                    <h2>Presentation settings</h2>
                    <label>Theme<select aria-label="Theme" value={theme} onChange={e => onThemeChange(e.target.value)}>{THEME_LIST.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
                    <label>Transition<select aria-label="Slide transition" value={transitionMode} onChange={e => onTransitionChange(e.target.value)}><option value="classic">Classic</option><option value="quick">Quick</option><option value="instant">Instant</option></select></label>
                    <label>Target duration (minutes)<input aria-label="Target duration (minutes)" type="number" min="1" max="240" value={presenterMinutes} onChange={e => onPresenterMinutesChange(Math.min(240, Math.max(1, Number(e.target.value) || 1)))} /></label>
                    <label className="settings-check"><input type="checkbox" checked={gesturesEnabled} onChange={onGesturesToggle} />Gesture control</label>
                    <label className="settings-check"><input type="checkbox" checked={showCameraPreview} onChange={onPreviewToggle} disabled={!gesturesEnabled} />Camera preview</label>
                    <p>Gestures activate only during presentation. Open palm: next slide. Fist: previous slide.</p>
                </div>
            </div>
            <button className="workspace-action new-slide-action" aria-label="New Slide" title="New Slide" onClick={onAddSlide}><Plus size={17} /><span className="new-slide-label">New Slide</span></button>
            <button className="btn btn-primary workspace-present" disabled={!slideCount} onClick={onPresent}><Play size={15} fill="currentColor" />Present</button>
        </nav>
    </header>;
}
