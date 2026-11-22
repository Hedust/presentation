import { IMAGE_FITS, isTextSize, slideBackground, TEXT_ALIGNMENTS } from './slideFormat';

export const normalizeSlide = (slide, fallbackId = Date.now()) => ({
  id: (typeof slide?.id === 'string' && slide.id) || (typeof slide?.id === 'number' && Number.isFinite(slide.id)) ? slide.id : fallbackId,
  title: typeof slide?.title === 'string' && slide.title.trim() ? slide.title : 'Untitled slide',
  description: typeof slide?.description === 'string' ? slide.description : '',
  image: typeof slide?.image === 'string' ? slide.image : '',
  type: ['image', 'video', 'code', 'text', 'link', 'command'].includes(slide?.type) ? slide.type : 'image',
  code: typeof slide?.code === 'string' ? slide.code : '',
  linkText: typeof slide?.linkText === 'string' && slide.linkText.trim() ? slide.linkText : 'Open link',
  href: typeof slide?.href === 'string' ? slide.href : '',
  notes: typeof slide?.notes === 'string' ? slide.notes : '',
  command: typeof slide?.command === 'string' ? slide.command : '',
  cwd: typeof slide?.cwd === 'string' ? slide.cwd : '',
  appUrl: typeof slide?.appUrl === 'string' ? slide.appUrl : '',
  terminal: slide?.terminal === true,
  layout: ['standard', 'title', 'split', 'comparison', 'full-image', 'diagram', 'code-explained'].includes(slide?.layout) ? slide.layout : 'standard',
  secondaryTitle: typeof slide?.secondaryTitle === 'string' ? slide.secondaryTitle : '',
  secondaryText: typeof slide?.secondaryText === 'string' ? slide.secondaryText : '',
  reveal: slide?.reveal === true,
  codeStepEnds: typeof slide?.codeStepEnds === 'string' ? slide.codeStepEnds : '',
  imageSteps: Array.isArray(slide?.imageSteps) ? slide.imageSteps.filter(src => typeof src === 'string' && src.trim()) : [],
  plannedSeconds: Number.isFinite(slide?.plannedSeconds) && slide.plannedSeconds > 0 ? Math.min(14400, Math.round(slide.plannedSeconds)) : 0,
  titleSize: isTextSize(slide?.titleSize) ? slide.titleSize : 'normal',
  textSize: isTextSize(slide?.textSize) ? slide.textSize : 'normal',
  textAlign: TEXT_ALIGNMENTS.includes(slide?.textAlign) ? slide.textAlign : 'auto',
  imageSize: isTextSize(slide?.imageSize) ? slide.imageSize : 'normal',
  imageFit: IMAGE_FITS.includes(slide?.imageFit) ? slide.imageFit : 'auto',
  imageCaption: typeof slide?.imageCaption === 'string' ? slide.imageCaption : '',
  codeSize: isTextSize(slide?.codeSize) ? slide.codeSize : 'normal',
  codeHighlight: typeof slide?.codeHighlight === 'string' ? slide.codeHighlight : '',
  background: typeof slide?.background === 'string' && slideBackground(slide.background) ? slide.background.trim() : '',
})

// Normalize a stored, imported or file deck. `fallbackId(index)` only applies
// to slides without a valid id of their own; repeated ids are regenerated.
export const normalizeSlides = (slides, fallbackId = (index) => index + 1) =>
  ensureUniqueIds(slides.map((slide, index) => normalizeSlide(slide, fallbackId(index))));

// Duplicate ids break React keys and drag-and-drop, so regenerate any repeats.
export const ensureUniqueIds = (slides) => {
  const seen = new Set();
  return slides.map((slide, index) => {
    let { id } = slide;
    while (seen.has(id)) {
      id = Date.now() + index + Math.floor(Math.random() * 100000);
    }
    seen.add(id);
    return id === slide.id ? slide : { ...slide, id };
  });
};
