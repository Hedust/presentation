// Layout presets a slide type offers, besides the standard one.
const LAYOUTS = {
    text: [['title', 'Title'], ['comparison', 'Comparison']],
    image: [['split', 'Split'], ['full-image', 'Full image'], ['diagram', 'Diagram']],
    code: [['code-explained', 'Code explained']],
};
export const layoutChoices = slide => [['standard', 'Standard'], ...(LAYOUTS[slide.type] || [])];
// The layout actually rendered: a preset the type does not offer falls back to standard.
export const activeLayoutOf = slide => layoutChoices(slide).some(([value]) => value === slide.layout) ? slide.layout : 'standard';
