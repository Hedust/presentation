import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { renderMarkdown } from '../utils/markdown';
import { htmlToMarkdown } from '../utils/htmlToMarkdown';
import { revealMarkdown } from '../utils/reveal';

function StaticMarkdown({ text, className, visibleSteps = Infinity }) {
    const html = useMemo(() => renderMarkdown(text), [text]);
    const visibleHtml = useMemo(() => revealMarkdown(html, visibleSteps), [html, visibleSteps]);
    return <div className={className} dangerouslySetInnerHTML={{ __html: visibleHtml }} />;
}

// The same text, editable where it is shown. What is typed and formatted is
// stored as Markdown; the formatting bar (SlideFormatBar) acts on this element.
function RichMarkdown({ text, className = '', field, label, edit }) {
    const element = useRef(null);
    // The Markdown this element already shows, so typing never resets the caret.
    const shown = useRef(null);
    useLayoutEffect(() => {
        if (text === shown.current) return;
        element.current.innerHTML = renderMarkdown(text);
        shown.current = text;
    }, [text]);
    const read = () => {
        const next = htmlToMarkdown(element.current);
        if (next === (shown.current || '')) return;
        shown.current = next;
        edit.onChange(field, next);
    };
    const leave = event => {
        // The formatting bar belongs to this editor: moving into it is not leaving.
        if (event.relatedTarget?.closest?.('.slide-format-bar')) return;
        read();
        element.current.innerHTML = renderMarkdown(shown.current);
        edit.onEndEdit?.();
    };
    const pastePlain = event => {
        event.preventDefault();
        document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
    };
    return <div ref={element} className={`${className} slide-editable`} contentEditable suppressContentEditableWarning spellCheck={false}
        role="textbox" aria-multiline="true" aria-label={label} data-slide-edit="rich" data-placeholder="Click to add text"
        onInput={read} onBlur={leave} onPaste={pastePlain} />;
}

const Markdown = memo(function Markdown({ edit, ...props }) {
    return edit && !Number.isFinite(props.visibleSteps ?? Infinity) ? <RichMarkdown {...props} edit={edit} /> : <StaticMarkdown {...props} />;
});
export default Markdown;
