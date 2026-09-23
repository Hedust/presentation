import { Copy, Trash2, ChevronUp, ChevronDown } from 'lucide-react';

export default function SlideInspector({ slide, onChange, onEndEdit, onDuplicate, onDelete, onMove, index, count }) {
    const field = (name, label, { multiline = false, ...props } = {}) => {
        const Tag = multiline ? 'textarea' : 'input';
        return <label className="inspector-field">
            <span>{label}</span>
            <Tag {...props} value={slide[name] || ''} onChange={e => onChange(name, e.target.value)} onBlur={onEndEdit} />
        </label>;
    };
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
        {field('title', 'Title', { placeholder: 'Untitled slide' })}
        {field('description', 'Description', { multiline: true, rows: 5, placeholder: 'Markdown supported: **bold**, lists, links…' })}
        {['image', 'video'].includes(slide.type) && field('image', slide.type === 'image' ? 'Image URL' : 'Video URL', { type: 'url', placeholder: 'https://…' })}
        {slide.type === 'code' && field('code', 'Code', { multiline: true, rows: 10, spellCheck: false, className: 'code-field' })}
        {slide.type === 'link' && <>{field('linkText', 'Button label')}{field('href', 'Destination URL', { type: 'url' })}</>}
        {slide.type === 'command' && <>
            {field('command', 'Command', { spellCheck: false, className: 'code-field' })}
            {field('cwd', 'Working directory', { spellCheck: false })}
            <label className="inspector-check"><input type="checkbox" checked={slide.terminal === true} onChange={e => onChange('terminal', e.target.checked)} />Embedded terminal</label>
            {!slide.terminal && field('appUrl', 'App URL', { type: 'url' })}
            <p className="inspector-hint">Commands run only when you press Run during a presentation. Embedded terminals accept typed input.</p>
        </>}
        <div className="inspector-notes">
            {field('notes', 'Presenter notes', { multiline: true, rows: 5, placeholder: 'Your talking points…' })}
            <p className="inspector-hint">Private during presentation. Press N to open the separate notes window.</p>
        </div>
    </aside>;
}
