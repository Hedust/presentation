import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ breaks: true, gfm: true });

// Slide text may colour and resize words with <span style="…">. Only these two
// properties, in these forms, survive; every other inline style is dropped.
const SAFE_STYLES = {
    color: /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i,
    'font-size': /^(?:0?\.[5-9]\d*|[12](?:\.\d+)?|3)em$/,
};
export function safeInlineStyle(value) {
    return String(value || '').split(';').map(declaration => {
        const [property, ...rest] = declaration.split(':');
        const name = property.trim().toLowerCase();
        const setting = rest.join(':').trim().toLowerCase();
        return SAFE_STYLES[name]?.test(setting) ? `${name}:${setting}` : '';
    }).filter(Boolean).join(';');
}
DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
    if (data.attrName !== 'style') return;
    const style = safeInlineStyle(data.attrValue);
    if (style) data.attrValue = style; else data.keepAttr = false;
});

// Parse markdown and sanitize the HTML so user-supplied slides can't inject scripts.
export const renderMarkdown = (text) => {
    if (!text) return '';
    return DOMPurify.sanitize(marked.parse(text));
};
