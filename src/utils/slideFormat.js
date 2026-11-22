// Text formatting from Slide properties. Sizes scale the theme's own type,
// so every theme and layout keeps its proportions.
export const TEXT_SIZES = { small: 0.8, normal: 1, large: 1.25, xlarge: 1.5 };
export const TEXT_ALIGNMENTS = ['auto', 'left', 'center', 'right', 'justify'];
// How an image fills its place: the layout's own choice, the whole image, or no empty space.
export const IMAGE_FITS = ['auto', 'contain', 'cover'];

// A slide background is a hex colour or an image address. Anything else is
// ignored, so a deck file cannot smuggle other CSS into the page.
export function slideBackground(value) {
    const text = typeof value === 'string' ? value.trim() : '';
    if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(text)) return text.toLowerCase();
    // Spaces are fine in a file name; quotes, brackets and backslashes could end the url().
    if (/^(?:\/media\/|https?:\/\/)[^"'()\\\r\n]+$/i.test(text)) {
        try { return `center / cover no-repeat url("${encodeURI(decodeURI(text))}")`; } catch { return ''; }
    }
    return '';
}

// "2, 5-7" -> the line numbers 2, 5, 6 and 7. Used for highlighted code lines.
export function lineSet(text) {
    const lines = new Set();
    for (const part of String(text || '').split(',')) {
        const match = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);
        if (!match) continue;
        const from = Number(match[1]), to = Math.min(Number(match[2] ?? match[1]), from + 999);
        for (let line = from; line >= 1 && line <= to; line += 1) lines.add(line);
    }
    return lines;
}

export const isTextSize = (value) => typeof value === 'string' && Object.hasOwn(TEXT_SIZES, value);

// Slides whose editor preview shows Markdown body text. Only these offer, and
// apply, Text size and Alignment; every slide has a title size.
export const hasBodyText = (slide) => ['text', 'link', 'image'].includes(slide.type) || (slide.type === 'code' && slide.layout === 'code-explained');

// Class and custom properties for the element framing a rendered slide (the
// presentation stage, a preview canvas or a PDF page); the layout CSS reads
// them. Defaults add nothing, so unformatted slides render exactly as before.
export const slideFormat = (slide) => {
    const style = {};
    const bodyText = hasBodyText(slide);
    if (isTextSize(slide.titleSize) && slide.titleSize !== 'normal') style['--slide-title-scale'] = TEXT_SIZES[slide.titleSize];
    if (bodyText && isTextSize(slide.textSize) && slide.textSize !== 'normal') style['--slide-text-scale'] = TEXT_SIZES[slide.textSize];
    if (isTextSize(slide.imageSize) && slide.imageSize !== 'normal') style['--slide-image-scale'] = TEXT_SIZES[slide.imageSize];
    if (isTextSize(slide.codeSize) && slide.codeSize !== 'normal') style['--slide-code-scale'] = TEXT_SIZES[slide.codeSize];
    const background = slideBackground(slide.background);
    if (background) style.background = background;
    const aligned = bodyText && TEXT_ALIGNMENTS.includes(slide.textAlign) && slide.textAlign !== 'auto';
    const fit = ['contain', 'cover'].includes(slide.imageFit) ? ` slide-image-${slide.imageFit}` : '';
    return { className: `${aligned ? ` slide-align-${slide.textAlign}` : ''}${fit}`, style };
};
