import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bold, Italic, Strikethrough, List, ListOrdered, Link, RemoveFormatting, Check, Table } from 'lucide-react';
import { addColumn, addRow, NEW_TABLE, removeColumn, removeRow, tableCellAt } from '../utils/tableEdit';

const COLORS = [['#ef4444', 'Red'], ['#f59e0b', 'Orange'], ['#22c55e', 'Green'], ['#3b82f6', 'Blue'], ['#a855f7', 'Purple'], ['#ffffff', 'White']];
const TEXT_SIZES = [['0.8', 'Small text', 'S'], ['1.3', 'Large text', 'L'], ['1.6', 'Extra large text', 'XL']];
const SIZES = [['small', 'Small', 'S'], ['normal', 'Normal', 'M'], ['large', 'Large', 'L'], ['xlarge', 'Extra large', 'XL']];
const FITS = [['auto', 'Layout default', 'Auto'], ['contain', 'Show whole image', 'Whole'], ['cover', 'Fill the frame', 'Fill']];

// Options for what is being edited on the slide: the text with the caret, the
// selected image, or the code. It floats above the slide and keeps the
// selection while its buttons are used.
export default function SlideFormatBar({ slide, edit }) {
    const [place, setPlace] = useState(null);
    const [kind, setKind] = useState('rich');
    const [inTable, setInTable] = useState(false);
    const [linking, setLinking] = useState(false);
    const [href, setHref] = useState('https://');
    const bar = useRef(null);
    const block = useRef(null);
    const range = useRef(null);
    const cell = useRef(null);

    useEffect(() => {
        const follow = () => {
            const current = document.activeElement;
            const edited = current?.dataset?.slideEdit;
            if (['rich', 'image', 'code'].includes(edited)) {
                block.current = current;
                setKind(edited);
                if (edited === 'rich') {
                    const selection = document.getSelection();
                    if (selection.rangeCount) range.current = selection.getRangeAt(0).cloneRange();
                    cell.current = tableCellAt(selection.anchorNode);
                    setInTable(!!cell.current);
                }
                // Above the slide, so the bar never covers what is being edited.
                const rect = (current.closest('.slide-preview') || current).getBoundingClientRect();
                setPlace({ top: Math.max(8, rect.top - 46), left: Math.min(Math.max(rect.left + rect.width / 2, 300), window.innerWidth - 300) });
            } else if (!bar.current?.contains(current)) {
                setPlace(null);
                setLinking(false);
            }
        };
        const later = () => setTimeout(follow, 0);
        document.addEventListener('selectionchange', follow);
        document.addEventListener('focusin', follow);
        document.addEventListener('focusout', later);
        window.addEventListener('resize', follow);
        window.addEventListener('scroll', follow, true);
        return () => {
            document.removeEventListener('selectionchange', follow);
            document.removeEventListener('focusin', follow);
            document.removeEventListener('focusout', later);
            window.removeEventListener('resize', follow);
            window.removeEventListener('scroll', follow, true);
        };
    }, []);

    if (!place) return null;
    const changed = () => block.current?.dispatchEvent(new Event('input', { bubbles: true }));
    const run = (command, value) => {
        document.execCommand('styleWithCSS', false, false);
        document.execCommand(command, false, value);
    };
    // The browser has no command for a relative size: mark the selection, then
    // turn the marks into spans with the size the deck stores.
    const resize = em => {
        const target = block.current;
        if (!target) return;
        run('fontSize', '7');
        target.querySelectorAll('font[size="7"]').forEach(mark => {
            const span = document.createElement('span');
            span.style.fontSize = `${em}em`;
            span.append(...mark.childNodes);
            span.querySelectorAll('[style*="font-size"]').forEach(inner => inner.style.removeProperty('font-size'));
            mark.replaceWith(span);
        });
        changed();
    };
    const applyLink = () => {
        const target = block.current;
        // Focusing the text moves the caret, so keep the selection the link is for.
        const selected = range.current;
        const address = href.trim();
        setLinking(false);
        if (!target) return;
        target.focus();
        if (selected) { const selection = document.getSelection(); selection.removeAllRanges(); selection.addRange(selected); }
        if (address && address !== 'https://') run('createLink', address); else run('unlink');
    };
    const reshape = operation => {
        if (!cell.current) return;
        const next = operation(cell.current);
        if (next) { const selection = document.getSelection(); selection.selectAllChildren(next); selection.collapseToStart(); }
        changed();
    };
    const set = (field, value) => { edit?.onEndEdit?.(); edit?.onChange(field, value); edit?.onEndEdit?.(); };
    const button = (label, icon, action, text) => <button type="button" aria-label={label} title={label} onClick={action}>{icon}{text}</button>;
    const choice = (field, fallback, [value, label, short]) => <button key={value} type="button" aria-label={label} title={label} aria-pressed={(slide?.[field] || fallback) === value} onClick={() => set(field, value)}>{short}</button>;
    const divider = <span className="format-bar-divider" aria-hidden="true" />;

    let content;
    if (kind === 'image') content = <>
        <span className="format-bar-label">Image size</span>{SIZES.map(option => choice('imageSize', 'normal', option))}
        {divider}
        <span className="format-bar-label">Fit</span>{FITS.map(option => choice('imageFit', 'auto', option))}
    </>;
    else if (kind === 'code') content = <>
        <span className="format-bar-label">Code size</span>{SIZES.map(option => choice('codeSize', 'normal', option))}
        {divider}
        <label className="format-bar-field"><span className="format-bar-label">Highlight lines</span>
            <input aria-label="Highlighted lines" value={slide?.codeHighlight || ''} placeholder="2, 5-7" spellCheck={false} onChange={event => edit?.onChange('codeHighlight', event.target.value)} onBlur={() => edit?.onEndEdit?.()} /></label>
    </>;
    else if (linking) content = <form onSubmit={event => { event.preventDefault(); applyLink(); }}>
        <input aria-label="Link address" value={href} autoFocus onChange={event => setHref(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') { setLinking(false); block.current?.focus(); } }} />
        {button('Add link', <Check size={15} />, applyLink)}
    </form>;
    else content = <>
        {button('Bold', <Bold size={15} />, () => run('bold'))}
        {button('Italic', <Italic size={15} />, () => run('italic'))}
        {button('Strikethrough', <Strikethrough size={15} />, () => run('strikeThrough'))}
        {divider}
        {button('Bulleted list', <List size={15} />, () => run('insertUnorderedList'))}
        {button('Numbered list', <ListOrdered size={15} />, () => run('insertOrderedList'))}
        {button('Link', <Link size={15} />, () => { setHref('https://'); setLinking(true); })}
        {divider}
        {COLORS.map(([color, name]) => <button key={color} type="button" className="format-bar-color" aria-label={`${name} text`} title={`${name} text`} style={{ '--swatch': color }} onClick={() => run('foreColor', color)} />)}
        {divider}
        {TEXT_SIZES.map(([em, label, short]) => <span key={em}>{button(label, null, () => resize(em), short)}</span>)}
        {divider}
        {inTable ? <>
            {button('Add row', null, () => reshape(addRow), '+ Row')}
            {button('Remove row', null, () => reshape(removeRow), '− Row')}
            {button('Add column', null, () => reshape(addColumn), '+ Column')}
            {button('Remove column', null, () => reshape(removeColumn), '− Column')}
        </> : button('Insert table', <Table size={15} />, () => run('insertHTML', NEW_TABLE))}
        {divider}
        {button('Clear formatting', <RemoveFormatting size={15} />, () => run('removeFormat'))}
    </>;
    return createPortal(<div ref={bar} className="slide-format-bar" role="toolbar" aria-label={kind === 'image' ? 'Image options' : kind === 'code' ? 'Code options' : 'Text formatting'} style={place}
        onMouseDown={event => { if (event.target.tagName !== 'INPUT') event.preventDefault(); }}>{content}</div>, document.body);
}
