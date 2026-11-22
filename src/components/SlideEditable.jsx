import { useLayoutEffect, useRef, useState } from 'react';

// Slide parts that can be edited where they are shown. `edit` is
// { onChange(field, value), onEndEdit() } and exists only on the editor's main
// canvas; everywhere else (presentation, thumbnails, PDF) these render as
// plain content.

const insertPlainText = event => {
    event.preventDefault();
    document.execCommand('insertText', false, event.clipboardData.getData('text/plain').replace(/\s*\n\s*/g, ' '));
};

function PlainEditor({ as, value, field, placeholder, edit, className = '', ...props }) {
    const Tag = as;
    const element = useRef(null);
    // The text this element already shows, so typing never resets the caret.
    const shown = useRef(null);
    useLayoutEffect(() => {
        if (value === shown.current) return;
        element.current.textContent = value || '';
        shown.current = value;
    }, [value]);
    const read = () => {
        const next = element.current.textContent.replace(/\s*\n\s*/g, ' ');
        if (next === shown.current) return;
        shown.current = next;
        edit.onChange(field, next);
    };
    return <Tag {...props} ref={element} className={`${className} slide-editable`} contentEditable suppressContentEditableWarning spellCheck={false}
        data-slide-edit="plain" data-placeholder={placeholder} title="Click to edit"
        onInput={read} onPaste={insertPlainText} onBlur={() => { read(); edit.onEndEdit?.(); }}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === 'Escape') { event.preventDefault(); event.currentTarget.blur(); } }} />;
}

export function EditableText({ as = 'h1', value, edit, field, placeholder, ...props }) {
    const Tag = as;
    if (!edit) return <Tag {...props}>{value}</Tag>;
    return <PlainEditor {...props} as={as} value={value} field={field} placeholder={placeholder} edit={edit} />;
}

// Code is shown highlighted; a click swaps in a plain editor of the same size.
export function EditableCode({ code, edit, children }) {
    const [editing, setEditing] = useState(false);
    if (!edit) return children;
    if (!editing) return <div className="slide-code-click" role="button" tabIndex={0} aria-label="Edit the code on the slide" title="Click to edit"
        onClick={() => setEditing(true)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setEditing(true); } }}>{children}</div>;
    const onKeyDown = event => {
        if (event.key === 'Escape') { event.currentTarget.blur(); return; }
        if (event.key !== 'Tab' || event.shiftKey) return;
        event.preventDefault();
        const field = event.currentTarget;
        field.setRangeText('  ', field.selectionStart, field.selectionEnd, 'end');
        edit.onChange('code', field.value);
    };
    return <textarea className="slide-code-editor" data-slide-edit="code" aria-label="Code on the slide" autoFocus spellCheck={false} rows={Math.max(3, (code || '').split('\n').length)}
        value={code || ''} onChange={event => edit.onChange('code', event.target.value)} onKeyDown={onKeyDown}
        onBlur={() => { setEditing(false); edit.onEndEdit?.(); }} />;
}
