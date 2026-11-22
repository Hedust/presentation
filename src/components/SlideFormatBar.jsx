import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bold, Italic, Strikethrough, List, ListOrdered, Link, RemoveFormatting, Check } from 'lucide-react';

const COLORS = [['#ef4444', 'Red'], ['#f59e0b', 'Orange'], ['#22c55e', 'Green'], ['#3b82f6', 'Blue'], ['#a855f7', 'Purple'], ['#ffffff', 'White']];
const SIZES = [['0.8', 'Small text', 'S'], ['1.3', 'Large text', 'L'], ['1.6', 'Extra large text', 'XL']];
const richBlock = node => (node?.nodeType === 1 ? node : node?.parentElement)?.closest?.('[data-slide-edit="rich"]') || null;

// Formats the selection in the slide text being edited (see Markdown.jsx).
// It floats above the slide and keeps the selection while its buttons are used.
export default function SlideFormatBar() {
    const [place, setPlace] = useState(null);
    const [linking, setLinking] = useState(false);
    const [href, setHref] = useState('https://');
    const bar = useRef(null);
    const block = useRef(null);
    const range = useRef(null);

    useEffect(() => {
        const follow = () => {
            const selection = document.getSelection();
            const current = richBlock(selection?.anchorNode);
            if (current && document.activeElement === current) {
                block.current = current;
                if (selection.rangeCount) range.current = selection.getRangeAt(0).cloneRange();
                // Above the slide, so the bar never covers what is being edited.
                const rect = (current.closest('.slide-preview') || current).getBoundingClientRect();
                setPlace({ top: Math.max(8, rect.top - 46), left: Math.min(Math.max(rect.left + rect.width / 2, 250), window.innerWidth - 250) });
            } else if (!bar.current?.contains(document.activeElement)) {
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
        target.dispatchEvent(new Event('input', { bubbles: true }));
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
    const button = (label, icon, action, text) => <button type="button" aria-label={label} title={label} onClick={action}>{icon}{text}</button>;
    return createPortal(<div ref={bar} className="slide-format-bar" role="toolbar" aria-label="Text formatting" style={place}
        onMouseDown={event => { if (event.target.tagName !== 'INPUT') event.preventDefault(); }}>
        {linking ? <form onSubmit={event => { event.preventDefault(); applyLink(); }}>
            <input aria-label="Link address" value={href} autoFocus onChange={event => setHref(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') { setLinking(false); block.current?.focus(); } }} />
            {button('Add link', <Check size={15} />, applyLink)}
        </form> : <>
            {button('Bold', <Bold size={15} />, () => run('bold'))}
            {button('Italic', <Italic size={15} />, () => run('italic'))}
            {button('Strikethrough', <Strikethrough size={15} />, () => run('strikeThrough'))}
            <span className="format-bar-divider" aria-hidden="true" />
            {button('Bulleted list', <List size={15} />, () => run('insertUnorderedList'))}
            {button('Numbered list', <ListOrdered size={15} />, () => run('insertOrderedList'))}
            {button('Link', <Link size={15} />, () => { setHref('https://'); setLinking(true); })}
            <span className="format-bar-divider" aria-hidden="true" />
            {COLORS.map(([color, name]) => <button key={color} type="button" className="format-bar-color" aria-label={`${name} text`} title={`${name} text`} style={{ '--swatch': color }} onClick={() => run('foreColor', color)} />)}
            <span className="format-bar-divider" aria-hidden="true" />
            {SIZES.map(([em, label, short]) => <span key={em}>{button(label, null, () => resize(em), short)}</span>)}
            <span className="format-bar-divider" aria-hidden="true" />
            {button('Clear formatting', <RemoveFormatting size={15} />, () => run('removeFormat'))}
        </>}
    </div>, document.body);
}
