import { useId } from 'react';
import { Copy, Trash2, ChevronUp, ChevronDown, AlignLeft, AlignCenter, AlignRight, AlignJustify } from 'lucide-react';
import MarkdownField from './MarkdownField';
import MediaPicker from './MediaPicker';
import RevealSettings from './RevealSettings';
import { hasBodyText } from '../utils/slideFormat';

const SIZE_CHOICES = [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']];
const ALIGN_CHOICES = [['auto', 'Auto'], ['left', 'Align left', AlignLeft], ['center', 'Align center', AlignCenter], ['right', 'Align right', AlignRight], ['justify', 'Justify', AlignJustify]];

export default function SlideInspector({ slide, onChange, onEndEdit, onDuplicate, onDelete, onMove, index, count }) {
    const alignName = useId();
    const layouts = { text: [['title', 'Title'], ['comparison', 'Comparison']], image: [['split', 'Split'], ['full-image', 'Full image'], ['diagram', 'Diagram']], code: [['code-explained', 'Code explained']] };
    const choices = [['standard', 'Standard'], ...(layouts[slide.type] || [])];
    const activeLayout = choices.some(([value]) => value === slide.layout) ? slide.layout : 'standard';
    const field = (name, label, { multiline = false, ...props } = {}) => {
        const Tag = multiline ? 'textarea' : 'input';
        return <label className="inspector-field">
            <span>{label}</span>
            <Tag {...props} value={slide[name] || ''} onChange={e => onChange(name, e.target.value)} onBlur={onEndEdit} />
        </label>;
    };
    const markdownField = (name, label, props) => <MarkdownField {...props} label={label} value={slide[name] || ''} onChange={value => onChange(name, value)} onBlur={onEndEdit} />;
    const sizeField = (name, label) => <label className="inspector-field"><span>{label}</span><select value={slide[name] || 'normal'} onChange={e => onChange(name, e.target.value)} onBlur={onEndEdit}>
        {SIZE_CHOICES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select></label>;
    const bodyText = hasBodyText(slide);
    return <aside className="workspace-inspector" aria-label="Slide properties">
        <div className="panel-heading"><h2>Slide properties</h2><span>{index + 1} / {count}</span></div>
        <div className="inspector-actions">
            <button onClick={onDuplicate} aria-label="Duplicate slide" title="Duplicate slide"><Copy size={16} /></button>
            <button onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move slide up" title="Move slide up"><ChevronUp size={16} /></button>
            <button onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move slide down" title="Move slide down"><ChevronDown size={16} /></button>
            <button onClick={onDelete} aria-label="Delete slide" title="Delete slide" className="danger-action"><Trash2 size={16} /></button>
        </div>
        <label className="inspector-field"><span>Slide type</span><select value={slide.type} onChange={e => onChange('type', e.target.value)}>
            <option value="image">Image</option><option value="video">Video</option><option value="code">Code</option>
            <option value="text">Text</option><option value="link">Link</option><option value="command">Command (local)</option>
        </select></label>
        <label className="inspector-field"><span>Layout</span><select value={activeLayout} onChange={e => onChange('layout', e.target.value)} onBlur={onEndEdit}>
            {choices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <div className="inspector-format">
            {sizeField('titleSize', 'Title size')}
            {bodyText && sizeField('textSize', 'Text size')}
        </div>
        {bodyText && <fieldset className="inspector-align">
            <legend>Alignment</legend>
            <div className="format-choices">
                {ALIGN_CHOICES.map(([value, label, Icon]) => <label key={value} className="format-choice" title={Icon ? label : 'Follow the layout'}>
                    <input type="radio" name={alignName} value={value} checked={(slide.textAlign || 'auto') === value} aria-label={Icon ? label : undefined} onChange={() => { onEndEdit?.(); onChange('textAlign', value); onEndEdit?.(); }} />
                    {Icon ? <Icon size={16} aria-hidden="true" /> : label}
                </label>)}
            </div>
        </fieldset>}
        {field('title', 'Title', { placeholder: 'Untitled slide' })}
        {markdownField('description', 'Description', { rows: 5, placeholder: 'Markdown supported: **bold**, lists, links…' })}
        {['image', 'video'].includes(slide.type) && <>
            <MediaPicker key={`${slide.id}:${slide.type}`} type={slide.type} value={slide.image || ''} onChange={value => { onEndEdit?.(); onChange('image',value); onEndEdit?.(); }} />
            {field('image', slide.type === 'image' ? 'Image URL' : 'Video URL', { type: 'text', placeholder: 'https://… or /media/filename' })}
        </>}
        {slide.type === 'code' && field('code', 'Code', { multiline: true, rows: 10, spellCheck: false, className: 'code-field' })}
        {['comparison', 'code-explained'].includes(activeLayout) && <>
            {field('secondaryTitle', activeLayout === 'comparison' ? 'Second column title' : 'Explanation title')}
            {markdownField('secondaryText', activeLayout === 'comparison' ? 'Second column text' : 'Explanation', { rows: 6, placeholder: 'Markdown supported' })}
        </>}
        {slide.type === 'link' && <>{field('linkText', 'Button label')}{field('href', 'Destination URL', { type: 'url' })}</>}
        {slide.type === 'command' && <>
            {field('command', 'Command', { spellCheck: false, className: 'code-field' })}
            {field('cwd', 'Working directory', { spellCheck: false })}
            <label className="inspector-check"><input type="checkbox" checked={slide.terminal === true} onChange={e => onChange('terminal', e.target.checked)} />Embedded terminal</label>
            {!slide.terminal && field('appUrl', 'App URL', { type: 'url' })}
            <p className="inspector-hint">Commands run only when you press Run during a presentation. Embedded terminals accept typed input.</p>
        </>}
        <div className="inspector-notes">
            <RevealSettings slide={slide} onChange={onChange} onEndEdit={onEndEdit} />
            <label className="inspector-field"><span>Planned time (seconds)</span><input type="number" min="0" max="14400" step="1" value={slide.plannedSeconds || ''} placeholder="Automatic" onChange={e => { const seconds = Number(e.target.value); if (Number.isFinite(seconds) && seconds >= 0 && seconds <= 14400) onChange('plannedSeconds', Math.round(seconds)); }} onBlur={onEndEdit} /></label>
            <p className="inspector-hint">Leave blank or use 0 to share the remaining presentation time automatically. Timing and pace are only shown in the private presenter window.</p>
            {markdownField('notes', 'Presenter notes', { rows: 5, placeholder: 'Your talking points…' })}
            <p className="inspector-hint">Markdown supported: bold, headings and lists. Private during presentation. Press N to open the separate notes window.</p>
        </div>
    </aside>;
}
