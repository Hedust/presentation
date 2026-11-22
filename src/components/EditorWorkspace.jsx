import { useMemo, useState } from 'react';
import { LayoutGrid, PanelLeft, Play, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import SlideInspector from './SlideInspector';
import SlideNavigator from './SlideNavigator';
import SlideToolbar from './SlideToolbar';
import NotesDock from './NotesDock';
import SlideFormatBar from './SlideFormatBar';
import StepPreview from './StepPreview';

const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export default function EditorWorkspace({ slides, selectedId, onSelect, onChange, onEndEdit, onReorder, onDuplicate, onDelete, onAdd, onPresent, updatedIds, targetMinutes = 5 }) {
    const [mobilePanel, setMobilePanel] = useState('preview');
    const [grid, setGrid] = useState(false);
    const index = Math.max(0, slides.findIndex(s => s.id === selectedId));
    const slide = slides[index];
    const select = id => { onSelect(id); setMobilePanel('preview'); setGrid(false); };
    const add = () => { onAdd(); setMobilePanel('properties'); setGrid(false); };
    const move = direction => {
        const target = index + direction;
        if (target < 0 || target >= slides.length) return;
        const next = [...slides];
        [next[index], next[target]] = [next[target], next[index]];
        onReorder(next);
    };
    const planned = slides.reduce((sum, item) => sum + (item.plannedSeconds || 0), 0);
    const untimed = slides.filter(item => !item.plannedSeconds).length;
    // Typing on the slide goes the same way as typing in a field.
    const edit = useMemo(() => ({ onChange, onEndEdit }), [onChange, onEndEdit]);
    return <>
        <SlideToolbar slide={slide} index={index} count={slides.length} onChange={onChange} onEndEdit={onEndEdit} onAdd={add} onDuplicate={onDuplicate} onDelete={onDelete} onMove={move} />
        <div className="workspace-tabs" role="group" aria-label="Editor panels">
            {['slides', 'preview', 'properties'].map(panel => <button key={panel} aria-pressed={mobilePanel === panel} aria-controls={`panel-${panel}`} onClick={() => setMobilePanel(panel)}>{panel === 'properties' ? 'content' : panel}</button>)}
        </div>
        <main className={`editor-workspace mobile-${mobilePanel} ${grid ? 'workspace-grid-view' : ''}`}>
            <section id="panel-slides" className="workspace-slides" aria-label="Slide list">
                <div className="panel-heading"><h2>Slides <span>{slides.length}</span></h2><button className="tool-button panel-toggle" onClick={() => setGrid(!grid)} aria-label={grid ? 'Show editor' : 'Show slide overview'} title={grid ? 'Back to editing one slide' : 'See all slides at once'}>{grid ? <><PanelLeft size={15} />Editor</> : <><LayoutGrid size={15} /><span className="panel-toggle-label">Overview</span></>}</button></div>
                <SlideNavigator slides={slides} selectedId={slide?.id} onSelect={select} onReorder={onReorder} grid={grid} updatedIds={updatedIds} />
                <button className="add-slide-inline" onClick={add}><Plus size={16} /> Add a slide</button>
            </section>
            <section id="panel-preview" className="workspace-stage" aria-label="Preview panel">
                {slide ? <>
                    <p className="stage-hint">Click the title, text or code on the slide to edit it there.</p>
                    <div className="stage-preview-wrap"><StepPreview key={slide.id} slide={slide} edit={edit} /></div>
                    <div className="stage-controls">
                        <button className="tool-icon" aria-label="Previous slide" disabled={index === 0} onClick={() => select(slides[index - 1].id)}><ChevronLeft size={18} /></button>
                        <button className="tool-button" onClick={() => onPresent(index)}><Play size={15} /> Present from here</button>
                        <button className="tool-icon" aria-label="Next slide" disabled={index === slides.length - 1} onClick={() => select(slides[index + 1].id)}><ChevronRight size={18} /></button>
                    </div>
                    <NotesDock slide={slide} onChange={onChange} onEndEdit={onEndEdit} />
                </> : <div className="workspace-empty"><div className="empty-slide-mark"><Plus size={32} /></div><h2>Your next presentation starts here</h2><p>Add a slide, or import an existing deck from the File menu.</p><button className="btn btn-primary" onClick={onAdd}>Create first slide</button></div>}
            </section>
            <div id="panel-properties" className="workspace-properties">
                {slide ? <SlideInspector slide={slide} onChange={onChange} onEndEdit={onEndEdit} /> : <p className="inspector-empty">Select or add a slide to edit its content.</p>}
            </div>
        </main>
        <SlideFormatBar slide={slide} edit={edit} />
        <footer className="editor-status" role="status">
            <span>{slide ? <>Slide <b>{index + 1}</b> of {slides.length}</> : 'No slides yet'}</span>
            <span>Planned <b>{clock(planned)}</b> of {clock(targetMinutes * 60)} target{untimed > 0 && slides.length > 0 ? ` · ${untimed} untimed ${untimed === 1 ? 'slide shares' : 'slides share'} the rest` : ''}</span>
        </footer>
    </>;
}
