import { useId } from 'react';
import { Plus, Copy, Trash2, ChevronUp, ChevronDown, AlignLeft, AlignCenter, AlignRight, AlignJustify } from 'lucide-react';
import { hasBodyText } from '../utils/slideFormat';
import { activeLayoutOf, layoutChoices } from '../utils/slideLayouts';

const TYPE_CHOICES = [['text', 'Text'], ['image', 'Image'], ['video', 'Video'], ['code', 'Code'], ['link', 'Link'], ['command', 'Command (local)']];
const SIZE_CHOICES = [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']];
const ALIGN_CHOICES = [['auto', 'Auto'], ['left', 'Align left', AlignLeft], ['center', 'Align center', AlignCenter], ['right', 'Align right', AlignRight], ['justify', 'Justify', AlignJustify]];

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
