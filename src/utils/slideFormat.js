// Text formatting from Slide properties. Sizes scale the theme's own type,
// so every theme and layout keeps its proportions.
export const TEXT_SIZES = { small: 0.8, normal: 1, large: 1.25, xlarge: 1.5 };
export const TEXT_ALIGNMENTS = ['auto', 'left', 'center', 'right', 'justify'];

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
    const aligned = bodyText && TEXT_ALIGNMENTS.includes(slide.textAlign) && slide.textAlign !== 'auto';
    return { className: aligned ? ` slide-align-${slide.textAlign}` : '', style };
};
