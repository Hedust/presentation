import { safeInlineStyle } from './markdown';

// Turns the DOM of an edited slide text back into Markdown, the format the
// deck stores. It covers what the Markdown renderer produces plus what a
// browser inserts while editing (<b>, <i>, <font>, <div>). Text colour and
// size have no Markdown form, so they stay as <span style="…">.

const BLOCKS = new Set(['P', 'DIV', 'UL', 'OL', 'BLOCKQUOTE', 'PRE', 'TABLE', 'HR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
const KEPT_TAGS = new Set(['U', 'SUB', 'SUP', 'MARK', 'KBD']);

const toHex = color => {
    const parts = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(color || '');
    return parts ? `#${parts.slice(1, 4).map(part => Number(part).toString(16).padStart(2, '0')).join('')}` : (color || '').toLowerCase();
};

// Characters that would start Markdown syntax if typed as plain text.
function escapeText(text, table) {
    let out = text.replace(/\u00a0/g, ' ').replace(/\s*\n\s*/g, ' ')
        .replace(/\\(?=[\\`*_{}[\]()#+\-.!|<>~])/g, '\\\\')
        .replace(/[*`[]/g, '\\$&')
        .replace(/(^|[\s(])_|_(?=$|[\s).,;:!?])/g, match => match.replace('_', '\\_'))
        .replace(/~~/g, '\\~~')
        .replace(/<(?=[a-z/!])/gi, '\\<');
    if (table) out = out.replace(/\|/g, '\\|');
    return out;
}
const escapeBlockStart = text => text.replace(/^(#{1,6}\s|>|[-+]\s|\d+[.)]\s)/, match => match.replace(/^(\d+)?(.)/, '$1\\$2'));

// Keeps spaces outside the markers: "**bold** " instead of "**bold **".
function wrap(inner, marker) {
    const text = inner.trim();
    if (!text) return inner;
    return `${inner.slice(0, inner.indexOf(text))}${marker}${text}${marker}${inner.slice(inner.indexOf(text) + text.length)}`;
}

function styleOf(node) {
    const color = toHex(node.style?.color || node.getAttribute('color') || '');
    return safeInlineStyle([color && `color:${color}`, node.style?.fontSize && `font-size:${node.style.fontSize}`].filter(Boolean).join(';'));
}

function inline(node, context) {
    if (node.nodeType === 3) return escapeText(node.nodeValue, context.table);
    if (node.nodeType !== 1) return '';
    const children = () => [...node.childNodes].map(child => inline(child, context)).join('');
    const weight = node.style?.fontWeight;
    switch (node.tagName) {
        case 'BR': return context.table ? '<br>' : '\n';
        case 'STRONG': case 'B': return weight === 'normal' ? children() : wrap(children(), '**');
        case 'EM': case 'I': return wrap(children(), '_');
        case 'DEL': case 'S': case 'STRIKE': return wrap(children(), '~~');
        case 'CODE': {
            const code = node.textContent;
            const fence = code.includes('`') ? '``' : '`';
            return code ? `${fence}${fence.length > 1 ? ' ' : ''}${code}${fence.length > 1 ? ' ' : ''}${fence}` : '';
        }
        case 'A': {
            const href = node.getAttribute('href');
            const title = node.getAttribute('title');
            return href ? `[${children()}](${href}${title ? ` "${title.replace(/"/g, '\\"')}"` : ''})` : children();
        }
        case 'IMG': return `![${node.getAttribute('alt') || ''}](${node.getAttribute('src') || ''})`;
        case 'INPUT': return node.type === 'checkbox' ? (node.checked ? '[x] ' : '[ ] ') : '';
        case 'SPAN': case 'FONT': {
            let text = children();
            if (weight === 'bold' || Number(weight) >= 600) text = wrap(text, '**');
            if (node.style?.fontStyle === 'italic') text = wrap(text, '_');
            if ((node.style?.textDecorationLine || node.style?.textDecoration || '').includes('line-through')) text = wrap(text, '~~');
            const style = styleOf(node);
            return style && text.trim() ? `<span style="${style}">${text}</span>` : text;
        }
        default: {
            if (BLOCKS.has(node.tagName)) return blocks(node, context).join('\n');
            const text = children();
            return KEPT_TAGS.has(node.tagName) && text ? `<${node.tagName.toLowerCase()}>${text}</${node.tagName.toLowerCase()}>` : text;
        }
    }
}

const indent = (text, width) => text.split('\n').map((line, index) => index && line ? ' '.repeat(width) + line : line).join('\n');

function list(node, context) {
    const ordered = node.tagName === 'OL';
    const start = Number(node.getAttribute('start')) || 1;
    return [...node.children].filter(item => item.tagName === 'LI').map((item, index) => {
        const marker = ordered ? `${start + index}. ` : '- ';
        const parts = blocks(item, context);
        // A nested list follows its item directly; separate paragraphs keep a blank line.
        const body = parts.reduce((text, part, position) => text + (position ? (/^(\s*)(- |\d+\. )/.test(part) && !/\n\n/.test(text) ? '\n' : '\n\n') : '') + part, '');
        return marker + indent(body, marker.length);
    }).join('\n');
}

function table(node) {
    const rows = [...node.querySelectorAll('tr')].map(row => [...row.children].filter(cell => ['TH', 'TD'].includes(cell.tagName)));
    if (!rows.length) return '';
    // A cell that is empty in the editor holds a lone <br>; that is not content.
    const cells = row => `| ${row.map(cell => [...cell.childNodes].map(child => inline(child, { table: true })).join('').trim().replace(/(?:<br>)+$/, '')).join(' | ')} |`;
    const align = cell => ({ left: ':---', center: ':---:', right: '---:' }[cell.style.textAlign || cell.getAttribute('align')] || '---');
    return [cells(rows[0]), `| ${rows[0].map(align).join(' | ')} |`, ...rows.slice(1).map(cells)].join('\n');
}

// The block-level pieces of a container, each as Markdown.
function blocks(container, context = {}) {
    const result = [];
    let run = '';
    const flush = () => { const text = run.replace(/^[ \t]+|[ \t]+$/g, '').replace(/[ \t]*\n[ \t]*/g, '\n').replace(/^\n+|\n+$/g, ''); if (text) result.push(escapeBlockStart(text)); run = ''; };
    for (const node of container.childNodes) {
        if (node.nodeType !== 1 || !BLOCKS.has(node.tagName)) { run += inline(node, context); continue; }
        flush();
        const tag = node.tagName;
        if (tag === 'UL' || tag === 'OL') result.push(list(node, context));
        else if (tag === 'BLOCKQUOTE') result.push(blocks(node, context).join('\n\n').split('\n').map(line => line ? `> ${line}` : '>').join('\n'));
        else if (tag === 'PRE') {
            const language = /language-([\w-]+)/.exec(node.querySelector('code')?.className || '')?.[1] || '';
            result.push(`\`\`\`${language}\n${node.textContent.replace(/\n$/, '')}\n\`\`\``);
        } else if (tag === 'TABLE') result.push(table(node));
        else if (tag === 'HR') result.push('---');
        else if (/^H[1-6]$/.test(tag)) { const text = [...node.childNodes].map(child => inline(child, context)).join('').trim(); if (text) result.push(`${'#'.repeat(Number(tag[1]))} ${text}`); }
        else result.push(...blocks(node, context));
    }
    flush();
    return result.filter(Boolean);
}

export const htmlToMarkdown = root => blocks(root).join('\n\n');
