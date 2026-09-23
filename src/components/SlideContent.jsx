import { lazy, memo, Suspense } from 'react';
import { motion as Motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import Markdown from './Markdown';
const CodeBlock = lazy(() => import('./CodeBlock'));

const SlideContent = memo(function SlideContent({ currentSlide, instant = true, quick, commandContent, preview = false }) {
        if (currentSlide.type === 'code') {
            return (
                <div className="present-code-layout">
                    <h1 className="present-title">{currentSlide.title}</h1>
                    <div className="glass present-code-panel">
                        <Suspense fallback={<pre>{currentSlide.code}</pre>}><CodeBlock code={currentSlide.code} /></Suspense>
                    </div>
                </div>
            );
        }

        if (currentSlide.type === 'command') {
            return commandContent || <div className="present-text-layout command-preview"><h1 className="present-title">{currentSlide.title}</h1><pre>{currentSlide.command || 'Add a command in Slide properties'}</pre><p>Run this command during your presentation</p></div>;
        }

        if (currentSlide.type === 'text') {
            return (
                <div className="present-text-layout">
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
            return (
                <div className="present-video-layout">
                    <video
                        src={currentSlide.image}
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
            <div className={`present-image-layout ${currentSlide.description?.trim() ? '' : 'present-image-layout-stacked'}`}>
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
                            src={currentSlide.image}
                            alt={currentSlide.title}
                            className="present-image"
                        />
                    </div>
                </Motion.div>
            </div>
        );
    });

export default SlideContent;
