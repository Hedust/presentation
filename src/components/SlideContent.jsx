import { lazy, memo, Suspense, useMemo } from 'react';
import { m as Motion } from 'framer-motion';
import { ExternalLink, Play } from 'lucide-react';
import Markdown from './Markdown';
import { EditableCode, EditableText } from './SlideEditable';
import './slide-layouts.css';
import { codeStepEnds, imageStages, markdownStepCount } from '../utils/reveal';
import { fadeUp } from '../utils/slideMotion';
import { lineSet } from '../utils/slideFormat';
const CodeBlock = lazy(() => import('./CodeBlock'));

// `edit` makes the title, texts and code editable in place; see SlideEditable.
const SlideContent = memo(function SlideContent({ currentSlide, instant = true, quick, commandContent, preview = false, staticMedia = false, revealStep = Infinity, edit }) {
        const title = <EditableText className="present-title" value={currentSlide.title} field="title" placeholder="Title" edit={edit} />;
        const text = (className, field, label, visibleSteps) => <Markdown className={className} text={currentSlide[field]} visibleSteps={visibleSteps} field={field} label={label} edit={edit} />;
        const layout = currentSlide.layout || 'standard';
        const step = currentSlide.reveal && !staticMedia ? revealStep : Infinity;
        const textStep = ['text', 'link'].includes(currentSlide.type) ? step : Infinity;
        const firstColumnSteps = useMemo(() => currentSlide.type === 'text' && layout === 'comparison' ? markdownStepCount(currentSlide.description) : 0, [currentSlide.type, currentSlide.description, layout]);
        const codeEnds = useMemo(() => currentSlide.type === 'code' ? codeStepEnds(currentSlide) : [], [currentSlide]);
        const visibleLines = Number.isFinite(step) ? (codeEnds[Math.max(0, step) - 1] ?? (step > codeEnds.length ? Infinity : 0)) : Infinity;
        const highlight = useMemo(() => lineSet(currentSlide.codeHighlight), [currentSlide.codeHighlight]);
        const stages = imageStages(currentSlide);
        // On the editor canvas an image can be selected to show its options.
        const imageEdit = edit ? { tabIndex: 0, 'data-slide-edit': 'image', title: 'Click for image options' } : null;
        const caption = edit || currentSlide.imageCaption?.trim() ? <EditableText as="p" className="present-image-caption" value={currentSlide.imageCaption} field="imageCaption" placeholder="Add a caption" edit={edit} /> : null;
        const image = currentSlide.reveal ? stages[Math.min(Number.isFinite(step) ? step : stages.length - 1, stages.length - 1)] : currentSlide.image;
        if (currentSlide.type === 'image' && layout === 'diagram') {
            return <div className="present-diagram-layout">
                {title}
                <img className="present-diagram-image" src={image || undefined} alt={currentSlide.title} decoding="async" {...imageEdit} />
                {caption}
                {text('present-description markdown-body', 'description', 'Description on the slide')}
            </div>;
        }
        if (currentSlide.type === 'text' && layout === 'comparison') {
            return <div className="present-comparison-layout">
                <section className="present-comparison-column">{title}{text('present-description markdown-body', 'description', 'Description on the slide', textStep)}</section>
                <section className="present-comparison-column"><EditableText as="h2" className="present-title" style={{ visibility: textStep <= firstColumnSteps ? 'hidden' : undefined }} aria-hidden={textStep <= firstColumnSteps || undefined} value={currentSlide.secondaryTitle} field="secondaryTitle" placeholder="Second column title" edit={edit} />{text('present-description markdown-body', 'secondaryText', 'Second column text on the slide', textStep - firstColumnSteps)}</section>
            </div>;
        }
        if (currentSlide.type === 'image' && layout === 'full-image') {
            return <div className="present-full-image-layout">
                <img src={image || undefined} alt={currentSlide.title} decoding="async" {...imageEdit} />
                <div className="present-full-image-caption">{title}{text('present-description markdown-body', 'description', 'Description on the slide')}</div>
            </div>;
        }
        if (currentSlide.type === 'code') {
            return (
                <div className={`present-code-layout ${layout === 'code-explained' ? 'present-code-explained' : ''}`}>
                    {title}
                    <div className="present-code-body">
                    <div className="glass present-code-panel">
                        {staticMedia ? <pre className="present-static-code">{currentSlide.code}</pre> : <EditableCode code={currentSlide.code} edit={Number.isFinite(visibleLines) ? undefined : edit}><Suspense fallback={<pre aria-hidden={Number.isFinite(visibleLines) || undefined} style={{ visibility: Number.isFinite(visibleLines) ? 'hidden' : undefined }}>{currentSlide.code}</pre>}><CodeBlock code={currentSlide.code} visibleLines={visibleLines} highlight={highlight} /></Suspense></EditableCode>}
                    </div>
                    {layout === 'code-explained' && <section className="present-code-explanation"><EditableText as="h2" value={currentSlide.secondaryTitle} field="secondaryTitle" placeholder="Explanation title" edit={edit} />{edit || currentSlide.secondaryText
                        ? text('present-description markdown-body', 'secondaryText', 'Explanation on the slide')
                        : <Markdown className="present-description markdown-body" text={currentSlide.description} />}</section>}
                    </div>
                </div>
            );
        }

        if (currentSlide.type === 'command') {
            return commandContent || <div className="present-text-layout command-preview">{title}<pre>{currentSlide.command || 'Add a command in Slide properties'}</pre><p>Run this command during your presentation</p></div>;
        }

        if (currentSlide.type === 'text') {
            return (
                <div className={`present-text-layout ${layout === 'title' ? 'present-title-layout' : ''}`}>
                    <Motion.div {...fadeUp(instant, quick)}>
                        {title}
                        {text('present-description present-description-centered markdown-body', 'description', 'Description on the slide', textStep)}
                    </Motion.div>
                </div>
            );
        }

        if (currentSlide.type === 'link') {
            return (
                <div className="present-text-layout">
                    <Motion.div {...fadeUp(instant, quick)} className="present-link-layout">
                        {title}
                        {edit || currentSlide.description?.trim() ? text('present-description present-description-centered markdown-body', 'description', 'Description on the slide', textStep) : null}
                        <a
                            href={preview ? undefined : currentSlide.href || '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-primary present-link-button"
                            aria-disabled={preview || undefined}
                        >
                            {currentSlide.linkText || 'Open link'} <ExternalLink size={18} />
                        </a>
                    </Motion.div>
                </div>
            );
        }

        if (currentSlide.type === 'video') {
            if (staticMedia) return <div className="present-video-placeholder"><Play size={64} aria-hidden="true" /><h1 className="present-title">{currentSlide.title}</h1><p>Video · play during presentation</p></div>;
            return (
                <div className="present-video-layout">
                    <video
                        src={currentSlide.image || undefined}
                        autoPlay={!preview}
                        preload="metadata"
                        loop
                        controls
                        className="present-video"
                    />
                    <div className="present-video-overlay">
                        {title}
                    </div>
                </div>
            );
        }

        return (
            <div className={`present-image-layout ${layout === 'split' ? 'present-split-layout' : currentSlide.description?.trim() ? '' : 'present-image-layout-stacked'}`}>
                <div>
                    {title}
                    {edit || currentSlide.description?.trim() ? text('present-description markdown-body', 'description', 'Description on the slide') : null}
                </div>

                <Motion.div initial={instant ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: instant ? 0 : quick ? 0.12 : 0.6 }} className="present-image-card">
                    <div className="present-image-glow" />
                    <div className="present-image-shell glass">
                        <img
                            src={image || undefined}
                            alt={currentSlide.title}
                            className="present-image"
                            {...imageEdit}
                        />
                    </div>
                    {caption}
                </Motion.div>
            </div>
        );
    });

export default SlideContent;
