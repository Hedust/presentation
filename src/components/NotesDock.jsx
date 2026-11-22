import MarkdownField from './MarkdownField';

// Speaker notes and timing for the selected slide, always in view under it.
export default function NotesDock({ slide, onChange, onEndEdit }) {
    const setSeconds = event => {
        const seconds = Number(event.target.value);
        if (Number.isFinite(seconds) && seconds >= 0 && seconds <= 14400) onChange('plannedSeconds', Math.round(seconds));
    };
    return <section className="notes-dock" aria-label="Speaker notes and timing">
        <div className="notes-dock-notes">
            <MarkdownField label="Presenter notes" rows={4} placeholder="Your talking points…" value={slide.notes || ''} onChange={value => onChange('notes', value)} onBlur={onEndEdit} />
            <p className="inspector-hint">Only you see these. While presenting, press N to open them in a separate window.</p>
        </div>
        <div className="notes-dock-time">
            <label className="inspector-field"><span>Planned time (seconds)</span><input type="number" min="0" max="14400" step="1" value={slide.plannedSeconds || ''} placeholder="Automatic" onChange={setSeconds} onBlur={onEndEdit} /></label>
            <p className="inspector-hint">Leave empty to share the remaining time with the other untimed slides.</p>
        </div>
    </section>;
}
