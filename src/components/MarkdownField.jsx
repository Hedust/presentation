import { useId, useRef } from 'react';
import { Bold, Italic, Strikethrough, List, ListOrdered, Link } from 'lucide-react';
import { bold, bulletList, italic, link, numberedList, strikethrough } from '../utils/markdownFormat';

const TOOLS = [
    ['Bold', 'Bold (Ctrl+B)', <Bold size={15} aria-hidden="true" />, bold],
    ['Italic', 'Italic (Ctrl+I)', <Italic size={15} aria-hidden="true" />, italic],
    ['Strikethrough', 'Strikethrough', <Strikethrough size={15} aria-hidden="true" />, strikethrough],
    ['Bulleted list', 'Bulleted list', <List size={15} aria-hidden="true" />, bulletList],
    ['Numbered list', 'Numbered list', <ListOrdered size={15} aria-hidden="true" />, numberedList],
    ['Link', 'Link', <Link size={15} aria-hidden="true" />, link],
];
const SHORTCUTS = { b: bold, i: italic };

// Markdown textarea with a formatting toolbar and Ctrl/Cmd+B and +I shortcuts.
export default function MarkdownField({ label, value, onChange, onBlur, ...props }) {
    const id = useId();
    const textarea = useRef(null);
    const apply = (format) => {
        const field = textarea.current;
        const edit = format(field.value, field.selectionStart, field.selectionEnd);
        field.focus();
        field.setSelectionRange(edit.start, edit.end);
        // execCommand keeps the change in the field's own undo history (Ctrl+Z).
        // Where it is unavailable (jsdom), update the field directly.
        if (!document.execCommand?.(edit.text ? 'insertText' : 'delete', false, edit.text)) {
            field.setRangeText(edit.text, edit.start, edit.end);
            onChange(field.value);
        }
        field.setSelectionRange(edit.selectionStart, edit.selectionEnd);
    };
    const onKeyDown = (event) => {
        const format = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && SHORTCUTS[event.key.toLowerCase()];
        if (!format) return;
        event.preventDefault();
        apply(format);
    };
    return <div className="inspector-field">
        <label htmlFor={id}>{label}</label>
        <div className="markdown-editor">
            <div className="format-toolbar" role="group" aria-label={`${label} formatting`}>
                {/* Buttons keep the focus, and so the selection, in the text field. */}
                {TOOLS.map(([name, title, icon, format]) => <button key={name} type="button" aria-label={name} title={title} onMouseDown={event => event.preventDefault()} onClick={() => apply(format)}>{icon}</button>)}
            </div>
            <textarea {...props} id={id} ref={textarea} value={value} onChange={event => onChange(event.target.value)} onBlur={onBlur} onKeyDown={onKeyDown} />
        </div>
    </div>;
}
