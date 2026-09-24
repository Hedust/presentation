import { lazy, memo, Suspense } from 'react';
import { motion as Motion } from 'framer-motion';
import { ExternalLink, Play } from 'lucide-react';
import Markdown from './Markdown';
import './slide-layouts.css';
const CodeBlock = lazy(() => import('./CodeBlock'));

const SlideContent = memo(function SlideContent({ currentSlide, instant = true, quick, commandContent, preview = false, staticMedia = false }) {
        const layout = currentSlide.layout || 'standard';
        if (currentSlide.type === 'image' && layout === 'diagram') {
            return <div className="present-diagram-layout">
                <h1 className="present-title">{currentSlide.title}</h1>
                <img className="present-diagram-image" src={currentSlide.image || undefined} alt={currentSlide.title} decoding="async" />
                <Markdown className="present-description markdown-body" text={currentSlide.description} />
            </div>;
        }
        if (currentSlide.type === 'text' && layout === 'comparison') {
            return <div className="present-comparison-layout">
                <section className="present-comparison-column"><h1 className="present-title">{currentSlide.title}</h1><Markdown className="present-description markdown-body" text={currentSlide.description} /></section>
                <section className="present-comparison-column"><h2 className="present-title">{currentSlide.secondaryTitle}</h2><Markdown className="present-description markdown-body" text={currentSlide.secondaryText} /></section>
            </div>;
        }
        if (currentSlide.type === 'image' && layout === 'full-image') {
            return <div className="present-full-image-layout">
                <img src={currentSlide.image || undefined} alt={currentSlide.title} decoding="async" />
                <div className="present-full-image-caption"><h1 className="present-title">{currentSlide.title}</h1><Markdown className="present-description markdown-body" text={currentSlide.description} /></div>
            </div>;
        }
        if (currentSlide.type === 'code') {
            return (
                <div className={`present-code-layout ${layout === 'code-explained' ? 'present-code-explained' : ''}`}>
                    <h1 className="present-title">{currentSlide.title}</h1>
                    <div className="present-code-body">
                    <div className="glass present-code-panel">
                        {staticMedia ? <pre className="present-static-code">{currentSlide.code}</pre> : <Suspense fallback={<pre>{currentSlide.code}</pre>}><CodeBlock code={currentSlide.code} /></Suspense>}
                    </div>
                    {layout === 'code-explained' && <section className="present-code-explanation"><h2>{currentSlide.secondaryTitle}</h2><Markdown className="present-description markdown-body" text={currentSlide.secondaryText || currentSlide.description} /></section>}
                    </div>
                </div>
            );
        }

        if (currentSlide.type === 'command') {
            return commandContent || <div className="present-text-layout command-preview"><h1 className="present-title">{currentSlide.title}</h1><pre>{currentSlide.command || 'Add a command in Slide properties'}</pre><p>Run this command during your presentation</p></div>;
        }

        if (currentSlide.type === 'text') {
            return (
                <div className={`present-text-layout ${layout === 'title' ? 'present-title-layout' : ''}`}>
                    <Motion.div initial={instant ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: instant ? 0 : quick ? 0.12 : 0.8 }}>
                        <h1 className="present-title">{currentSlide.title}</h1>
                        <Markdown className="present-description present-description-centered markdown-body" text={currentSlide.description} />
                    </Motion.div>
                </div>
            );
        }

        if (currentSlide.type === 'link') {
            return (
                <div className="present-text-layout">
                    <Motion.div initial={instant ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: instant ? 0 : quick ? 0.12 : 0.8 }} className="present-link-layout">
                        <h1 className="present-title">{currentSlide.title}</h1>
                        {currentSlide.description?.trim() ? (
                            <Markdown className="present-description present-description-centered markdown-body" text={currentSlide.description} />
                        ) : null}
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
                        <h1 className="present-title">{currentSlide.title}</h1>
                    </div>
                </div>
            );
        }

        return (
            <div className={`present-image-layout ${layout === 'split' ? 'present-split-layout' : currentSlide.description?.trim() ? '' : 'present-image-layout-stacked'}`}>
                <div>
                    <h1 className="present-title">{currentSlide.title}</h1>
                    {currentSlide.description?.trim() ? (
                        <Markdown className="present-description markdown-body" text={currentSlide.description} />
                    ) : null}
                </div>

                <Motion.div initial={instant ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: instant ? 0 : quick ? 0.12 : 0.6 }} className="present-image-card">
                    <div className="present-image-glow" />
                    <div className="present-image-shell glass">
                        <img
                            src={currentSlide.image || undefined}
                            alt={currentSlide.title}
                            className="present-image"
                        />
                    </div>
                </Motion.div>
            </div>
        );
    });

export default SlideContent;
