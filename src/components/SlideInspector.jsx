import MarkdownField from './MarkdownField';
import MediaPicker from './MediaPicker';
import RevealSettings from './RevealSettings';
import { activeLayoutOf } from '../utils/slideLayouts';

const SIZES = [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']];
const FITS = [['auto', 'Layout default'], ['contain', 'Show whole image'], ['cover', 'Fill the frame']];

// What the selected slide says: its title, text, media and code.
export default function SlideInspector({ slide, onChange, onEndEdit }) {
    const activeLayout = activeLayoutOf(slide);
    const field = (name, label, { multiline = false, ...props } = {}) => {
        const Tag = multiline ? 'textarea' : 'input';
        return <label className="inspector-field">
            <span>{label}</span>
            <Tag {...props} value={slide[name] || ''} onChange={e => onChange(name, e.target.value)} onBlur={onEndEdit} />
        </label>;
    };
    const select = (name, label, choices, fallback) => <label className="inspector-field"><span>{label}</span><select value={slide[name] || fallback} onChange={e => { onEndEdit?.(); onChange(name, e.target.value); onEndEdit?.(); }}>
        {choices.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select></label>;
    const markdownField = (name, label, props) => <MarkdownField {...props} label={label} value={slide[name] || ''} onChange={value => onChange(name, value)} onBlur={onEndEdit} />;
    return <aside className="workspace-inspector" aria-label="Slide content">
        <div className="panel-heading"><h2>Slide content</h2></div>
        {field('title', 'Title', { placeholder: 'Untitled slide' })}
        {markdownField('description', 'Description', { rows: 5, placeholder: 'Markdown supported: **bold**, lists, links…' })}
        {['image', 'video'].includes(slide.type) && <>
            <MediaPicker key={`${slide.id}:${slide.type}`} type={slide.type} value={slide.image || ''} onChange={value => { onEndEdit?.(); onChange('image', value); onEndEdit?.(); }} />
            {field('image', slide.type === 'image' ? 'Image URL' : 'Video URL', { type: 'text', placeholder: 'https://… or /media/filename' })}
        </>}
        {slide.type === 'image' && <>
            <div className="inspector-format">{select('imageSize', 'Image size', SIZES, 'normal')}{select('imageFit', 'Image fit', FITS, 'auto')}</div>
            {activeLayout !== 'full-image' && field('imageCaption', 'Image caption', { placeholder: 'Shown under the image' })}
        </>}
        {slide.type === 'code' && <>
            {field('code', 'Code', { multiline: true, rows: 10, spellCheck: false, className: 'code-field' })}
            <div className="inspector-format">{select('codeSize', 'Code size', SIZES, 'normal')}{field('codeHighlight', 'Highlighted lines', { placeholder: '2, 5-7', spellCheck: false })}</div>
        </>}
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
        <RevealSettings slide={slide} onChange={onChange} onEndEdit={onEndEdit} />
    </aside>;
}
