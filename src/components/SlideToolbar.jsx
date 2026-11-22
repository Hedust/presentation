import { useEffect, useId, useRef, useState } from 'react';
import { Plus, Copy, Trash2, ChevronUp, ChevronDown, AlignLeft, AlignCenter, AlignRight, AlignJustify } from 'lucide-react';
import MediaPicker from './MediaPicker';
import { hasBodyText, slideBackground } from '../utils/slideFormat';
import { activeLayoutOf, layoutChoices } from '../utils/slideLayouts';

const TYPE_CHOICES = [['text', 'Text'], ['image', 'Image'], ['video', 'Video'], ['code', 'Code'], ['link', 'Link'], ['command', 'Command (local)']];
const SIZE_CHOICES = [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']];
const ALIGN_CHOICES = [['auto', 'Auto'], ['left', 'Align left', AlignLeft], ['center', 'Align center', AlignCenter], ['right', 'Align right', AlignRight], ['justify', 'Justify', AlignJustify]];

const BACKGROUNDS = [['#000000', 'Black'], ['#111827', 'Night'], ['#1e293b', 'Slate'], ['#134e4a', 'Teal'], ['#7c2d12', 'Rust'], ['#581c87', 'Purple'], ['#f1f5f9', 'Light grey'], ['#ffffff', 'White']];

// A colour or an image behind this one slide instead of the theme's background.
function BackgroundTool({ value, onChange, onEndEdit }) {
    const [open, setOpen] = useState(false);
    const root = useRef(null);
    const id = useId();
    useEffect(() => {
        if (!open) return;
        const outside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
        const escape = event => { if (event.key === 'Escape') setOpen(false); };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('keydown', escape);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
    }, [open]);
    const set = next => { onEndEdit?.(); onChange('background', next); onEndEdit?.(); };
    const shown = slideBackground(value);
    return <div className="tool-menu" ref={root}>
        <button className="tool-button" aria-expanded={open} aria-controls={id} title="Background of this slide" onClick={() => setOpen(!open)}>
            <span className="tool-swatch" style={shown ? { background: shown } : undefined} aria-hidden="true" />Background
        </button>
        <div id={id} className="tool-popover" hidden={!open}>
            <h2>Slide background</h2>
            <button className="tool-button" aria-pressed={!shown} onClick={() => set('')}>Theme default</button>
            <div className="tool-swatches" role="group" aria-label="Background colour">
                {BACKGROUNDS.map(([color, name]) => <button key={color} className="format-bar-color" aria-label={`${name} background`} title={name} aria-pressed={value === color} style={{ '--swatch': color }} onClick={() => set(color)} />)}
            </div>
            <label className="inspector-field"><span>Colour or image address</span><input value={value || ''} placeholder="#1e293b or /media/photo.jpg" spellCheck={false} onChange={event => onChange('background', event.target.value)} onBlur={onEndEdit} /></label>
            <MediaPicker type="image" value={value || ''} onChange={set} />
            <p className="inspector-hint">Only this slide changes. Check that the text stays readable on the new background.</p>
        </div>
    </div>;
}

// What the selected slide is and how it looks. Its words are edited in the
// content panel, its notes and timing under the preview.
export default function SlideToolbar({ slide, index, count, onChange, onEndEdit, onAdd, onDuplicate, onDelete, onMove }) {
    const alignName = useId();
    // A short visible caption keeps the row on one line; the full name is the accessible one.
    const select = (name, label, caption, choices, value, commit = true) => <label className="tool-select" title={label}>
        <span aria-hidden="true">{caption}</span>
        <select aria-label={label} value={value} onChange={event => onChange(name, event.target.value)} onBlur={commit ? onEndEdit : undefined}>
            {choices.map(([choice, text]) => <option key={choice} value={choice}>{text}</option>)}
        </select>
    </label>;
    const bodyText = !!slide && hasBodyText(slide);
    return <div className="slide-toolbar" role="toolbar" aria-label="Slide tools">
        <button className="tool-button tool-add" aria-label="New Slide" title="Add a slide after the last one" onClick={onAdd}><Plus size={16} />New slide</button>
        {slide && <>
            <span className="tool-divider" aria-hidden="true" />
            {select('type', 'Slide type', 'Type', TYPE_CHOICES, slide.type, false)}
            {select('layout', 'Layout', 'Layout', layoutChoices(slide), activeLayoutOf(slide))}
            {select('titleSize', 'Title size', 'Title', SIZE_CHOICES, slide.titleSize || 'normal')}
            {bodyText && select('textSize', 'Text size', 'Text', SIZE_CHOICES, slide.textSize || 'normal')}
            {bodyText && <fieldset className="tool-align" aria-label="Alignment">
                <legend aria-hidden="true">Align</legend>
                <div className="format-choices">
                    {ALIGN_CHOICES.map(([value, label, Icon]) => <label key={value} className="format-choice" title={Icon ? label : 'Follow the layout'}>
                        <input type="radio" name={alignName} value={value} checked={(slide.textAlign || 'auto') === value} aria-label={Icon ? label : undefined} onChange={() => { onEndEdit?.(); onChange('textAlign', value); onEndEdit?.(); }} />
                        {Icon ? <Icon size={16} aria-hidden="true" /> : label}
                    </label>)}
                </div>
            </fieldset>}
            <BackgroundTool value={slide.background} onChange={onChange} onEndEdit={onEndEdit} />
            <span className="tool-spacer" />
            <div className="tool-position">
                <button className="tool-icon" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move slide up" title="Move this slide earlier"><ChevronUp size={16} /></button>
                <span>{index + 1} / {count}</span>
                <button className="tool-icon" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move slide down" title="Move this slide later"><ChevronDown size={16} /></button>
            </div>
            <button className="tool-button" onClick={onDuplicate} aria-label="Duplicate slide" title="Add a copy of this slide after it"><Copy size={15} />Duplicate</button>
            <button className="tool-button danger-action" onClick={onDelete} aria-label="Delete slide" title="Delete this slide. Undo brings it back."><Trash2 size={15} />Delete</button>
        </>}
    </div>;
}
