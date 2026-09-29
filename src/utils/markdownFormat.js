// Markdown formatting actions for the editor's text fields. Each action takes
// the field value and selection, and returns an edit: replace
// value[start, end) with `text`, then select [selectionStart, selectionEnd).

// Emphasis markers must touch the text they wrap, so leave surrounding
// spaces (such as the one a double-click selects) outside the selection.
const trimSelection = (value, start, end) => {
    while (start < end && /\s/.test(value[start])) start++;
    while (end > start && /\s/.test(value[end - 1])) end--;
    return [start, end];
};

const toggleWrap = (value, selectionStart, selectionEnd, marker) => {
    const [start, end] = trimSelection(value, selectionStart, selectionEnd);
    const size = marker.length;
    const selected = value.slice(start, end);
    if (value.slice(start - size, start) === marker && value.slice(end, end + size) === marker) {
        return { start: start - size, end: end + size, text: selected, selectionStart: start - size, selectionEnd: end - size };
    }
    if (selected.length >= size * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
        const inner = selected.slice(size, -size);
        return { start, end, text: inner, selectionStart: start, selectionEnd: start + inner.length };
    }
    return { start, end, text: marker + selected + marker, selectionStart: start + size, selectionEnd: end + size };
};

const LIST_MARKER = /^(?:[-*+]|\d+[.)]) /;

const toggleList = (value, start, end, numbered) => {
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    // A selection that ends at the start of a line does not include that line.
    const last = end > start && value[end - 1] === '\n' ? end - 1 : end;
    const lineBreak = value.indexOf('\n', last);
    const lineEnd = lineBreak === -1 ? value.length : lineBreak;
    const lines = value.slice(lineStart, lineEnd).split('\n');
    const items = lines.filter(line => line.trim());
    const pattern = numbered ? /^\d+[.)] / : /^[-*+] /;
    const remove = items.length > 0 && items.every(line => pattern.test(line));
    let count = 0;
    const text = lines.map(line => {
        if (items.length && !line.trim()) return line;
        const content = line.replace(LIST_MARKER, '');
        if (remove) return content;
        return (numbered ? `${++count}. ` : '- ') + content;
    }).join('\n');
    if (start === end) {
        const caret = Math.max(lineStart, start + text.length - (lineEnd - lineStart));
        return { start: lineStart, end: lineEnd, text, selectionStart: caret, selectionEnd: caret };
    }
    return { start: lineStart, end: lineEnd, text, selectionStart: lineStart, selectionEnd: lineStart + text.length };
};

export const bold = (value, start, end) => toggleWrap(value, start, end, '**');
// Underscores keep italic distinguishable from the asterisks of bold text.
export const italic = (value, start, end) => toggleWrap(value, start, end, '_');
export const strikethrough = (value, start, end) => toggleWrap(value, start, end, '~~');
export const bulletList = (value, start, end) => toggleList(value, start, end, false);
export const numberedList = (value, start, end) => toggleList(value, start, end, true);

// Select the part the author still has to fill in: the address, or the text
// when the selection already is an address.
export const link = (value, selectionStart, selectionEnd) => {
    const [start, end] = trimSelection(value, selectionStart, selectionEnd);
    const selected = value.slice(start, end);
    if (/^https?:\/\/\S+$/.test(selected)) {
        return { start, end, text: `[text](${selected})`, selectionStart: start + 1, selectionEnd: start + 5 };
    }
    if (!selected) return { start, end, text: '[text](url)', selectionStart: start + 1, selectionEnd: start + 5 };
    const address = start + selected.length + 3;
    return { start, end, text: `[${selected}](url)`, selectionStart: address, selectionEnd: address + 3 };
};
