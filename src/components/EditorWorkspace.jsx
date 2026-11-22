import { useState } from 'react';
import { LayoutGrid, PanelLeft, Play, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import SlideInspector from './SlideInspector';
import SlideNavigator from './SlideNavigator';
import StepPreview from './StepPreview';

export default function EditorWorkspace({ slides, selectedId, onSelect, onChange, onEndEdit, onReorder, onDuplicate, onDelete, onAdd, onPresent, updatedIds }) {
    const [mobilePanel, setMobilePanel] = useState('preview');
    const [grid, setGrid] = useState(false);
    const index = Math.max(0, slides.findIndex(s => s.id === selectedId));
    const slide = slides[index];
    const select = id => { onSelect(id); setMobilePanel('preview'); setGrid(false); };
    const move = direction => {
        const target = index + direction;
        if (target < 0 || target >= slides.length) return;
        const next = [...slides];
        [next[index], next[target]] = [next[target], next[index]];
        onReorder(next);
    };
    return <>
        <div className="workspace-tabs" role="group" aria-label="Editor panels">
            {['slides', 'preview', 'properties'].map(panel => <button key={panel} aria-pressed={mobilePanel === panel} aria-controls={`panel-${panel}`} onClick={() => setMobilePanel(panel)}>{panel}</button>)}
        </div>
        <main className={`editor-workspace mobile-${mobilePanel} ${grid ? 'workspace-grid-view' : ''}`}>
            <section id="panel-slides" className="workspace-slides" aria-label="Slide list">
                <div className="panel-heading"><h2>Slides <span>{slides.length}</span></h2><button className="workspace-action panel-toggle" onClick={() => setGrid(!grid)} aria-label={grid ? 'Show editor' : 'Show slide overview'} title={grid ? 'Back to editing one slide' : 'See all slides at once'}>{grid ? <><PanelLeft size={15} />Editor</> : <><LayoutGrid size={15} /><span className="panel-toggle-label">Overview</span></>}</button></div>
                <SlideNavigator slides={slides} selectedId={slide?.id} onSelect={select} onReorder={onReorder} grid={grid} updatedIds={updatedIds} />
                <button className="add-slide-inline" onClick={() => { onAdd(); setMobilePanel('properties'); setGrid(false); }}><Plus size={16} /> Add a slide</button>
            </section>
            <section id="panel-preview" className="workspace-stage" aria-label="Preview panel">
                <div className="stage-toolbar"><span>LIVE PREVIEW</span><span>{slide ? `${index + 1} of ${slides.length}` : 'No slides yet'}</span></div>
                {slide ? <>
                    <div className="stage-preview-wrap"><StepPreview key={slide.id} slide={slide} /></div>
                    <div className="stage-controls">
                        <button className="workspace-icon" aria-label="Previous slide" disabled={index === 0} onClick={() => select(slides[index - 1].id)}><ChevronLeft size={18} /></button>
                        <button className="workspace-action" onClick={() => onPresent(index)}><Play size={15} /> Present from here</button>
                        <button className="workspace-icon" aria-label="Next slide" disabled={index === slides.length - 1} onClick={() => select(slides[index + 1].id)}><ChevronRight size={18} /></button>
                    </div>
                    <p className="stage-hint">Changes appear here as you type. Select a slide to edit it.</p>
                </> : <div className="workspace-empty"><div className="empty-slide-mark"><Plus size={32} /></div><h2>Your next presentation starts here</h2><p>Add a slide, or import an existing deck from the File menu.</p><button className="btn btn-primary" onClick={onAdd}>Create first slide</button></div>}
            </section>
            <div id="panel-properties" className="workspace-properties">
                {slide ? <SlideInspector slide={slide} onChange={onChange} onEndEdit={onEndEdit} onDuplicate={onDuplicate} onDelete={onDelete} onMove={move} index={index} count={slides.length} /> : <p className="inspector-empty">Select or add a slide to edit its properties.</p>}
            </div>
        </main>
    </>;
}
