import { renderMarkdown } from './markdown';

function markdownParts(html) {
    const root = document.createElement('div');
    root.innerHTML = html;
    const parts = [...root.children].flatMap(node => ['UL', 'OL'].includes(node.tagName) ? [...node.children] : [node]);
    return { root, parts };
}

export const markdownStepCount = text => markdownParts(renderMarkdown(text)).parts.length;

// Preserve space to avoid jumping paragraphs and list markers. Visibility
// also keeps hidden links out of the keyboard focus order.
export function revealMarkdown(html, visibleSteps) {
    if (!Number.isFinite(visibleSteps)) return html;
    const { root, parts } = markdownParts(html);
    parts.forEach((node, index) => {
        if (index >= visibleSteps) {
            node.style.visibility = 'hidden';
            node.setAttribute('aria-hidden', 'true');
        }
    });
    return root.innerHTML;
}

export function codeStepEnds(slide) {
    const count = slide.code?.length ? slide.code.split('\n').length : 0;
    if (!count) return [];
    const ends = String(slide.codeStepEnds || '').split(/[\s,;]+/).map(Number)
        .filter(value => Number.isSafeInteger(value) && value > 0 && value <= count);
    if (!ends.length) slide.code.split('\n').forEach((line, index, lines) => {
        if (line.trim() && (index === count - 1 || !lines[index + 1].trim())) ends.push(index + 1);
    });
    return [...new Set([...ends, count])].sort((a, b) => a - b);
}

export const imageStages = slide => [slide.image || '', ...(Array.isArray(slide.imageSteps) ? slide.imageSteps.filter(src => typeof src === 'string' && src.trim()) : [])];

export function revealCount(slide) {
    if (!slide?.reveal) return 0;
    if (slide.type === 'image') return imageStages(slide).length - 1;
    if (slide.type === 'code') return codeStepEnds(slide).length;
    if (slide.type === 'text' || slide.type === 'link') {
        return markdownStepCount(slide.description) + (slide.type === 'text' && slide.layout === 'comparison' ? Math.max(markdownStepCount(slide.secondaryText), slide.secondaryTitle?.trim() ? 1 : 0) : 0);
    }
    return 0;
}
