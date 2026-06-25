import { useState, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink } from 'lucide-react';

const PresentMarkSVG = ({ size = 150 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        {/* outer ring */}
        <circle cx="50" cy="50" r="42" fill="none" stroke="#e7e4db" strokeWidth="4" />
        {/* accent arc */}
        <circle
            cx="50" cy="50" r="42" fill="none"
            stroke="#0e7c66" strokeWidth="4" strokeLinecap="round"
            strokeDasharray="160 264" transform="rotate(-90 50 50)"
        />
        {/* play glyph */}
        <path d="M42 36 L66 50 L42 64 Z" fill="#0e7c66" />
    </svg>
);
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

const clampIndex = (index, length) => {
    if (length <= 0) {
        return 0;
    }

    return Math.min(Math.max(index, 0), length - 1);
};

const PresentationMode = ({ slides, onExit, initialIndex = 0 }) => {
    const [currentIndex, setCurrentIndex] = useState(() => clampIndex(initialIndex, slides.length));
    const [pokeballActive, setPokeballActive] = useState(false);

    const triggerNav = (newIndex) => {
        if (pokeballActive) return;
        const clamped = clampIndex(newIndex, slides.length);
        if (clamped === currentIndex) return;
        setPokeballActive(true);
        // Swap content at the midpoint of the animation (350ms into 700ms total)
        setTimeout(() => setCurrentIndex(clamped), 350);
        // Remove wipe overlay after animation completes
        setTimeout(() => setPokeballActive(false), 760);
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'ArrowRight' || e.key === ' ') {
                e.preventDefault();
                triggerNav(currentIndex + 1);
            } else if (e.key === 'ArrowLeft') {
                triggerNav(currentIndex - 1);
            } else if (e.key === 'Escape') {
                onExit();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [slides.length, onExit, currentIndex, pokeballActive]);

    const goToNext = () => triggerNav(currentIndex + 1);
    const goToPrev = () => triggerNav(currentIndex - 1);

    const safeIndex = clampIndex(currentIndex, slides.length);
    const currentSlide = slides[safeIndex];

    if (!currentSlide) {
        return (
            <div className="presentation-shell">
                <div className="app presentation-background" />
                <div className="presentation-topbar">
                    <button onClick={onExit} className="glass presentation-close">
                        <X size={24} />
                    </button>
                </div>
            </div>
        );
    }

    const renderContent = () => {
        if (currentSlide.type === 'code') {
            return (
                <div className="present-code-layout">
                    <h1 className="present-title">{currentSlide.title}</h1>
                    <div className="glass present-code-panel">
                        <SyntaxHighlighter language="javascript" style={vscDarkPlus} showLineNumbers={true} customStyle={{ background: 'transparent', margin: 0, fontSize: '1.1rem' }}>
                            {currentSlide.code || '// No code provided'}
                        </SyntaxHighlighter>
                    </div>
                </div>
            );
        }

        if (currentSlide.type === 'text') {
            return (
                <div className="present-text-layout">
                    <Motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
                        <h1 className="present-title">{currentSlide.title}</h1>
                        <p className="present-description present-description-centered">{currentSlide.description}</p>
                    </Motion.div>
                </div>
            );
        }

        if (currentSlide.type === 'link') {
            return (
                <div className="present-text-layout">
                    <Motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="present-link-layout">
                        <h1 className="present-title">{currentSlide.title}</h1>
                        {currentSlide.description?.trim() ? (
                            <p className="present-description present-description-centered">{currentSlide.description}</p>
                        ) : null}
                        <a
                            href={currentSlide.href || '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-primary present-link-button"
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
                        autoPlay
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
                        <p className="present-description">{currentSlide.description}</p>
                    ) : null}
                </div>

                <Motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }} className="present-image-card">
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
    };

    return (
        <div className="presentation-shell">
            <div className="app presentation-background" />

            {/* Ship's-wheel wipe transition between slides */}
            {pokeballActive && (
                <div className="pokeball-wipe">
                    <PresentMarkSVG size={120} />
                </div>
            )}

            <div className="presentation-topbar">
                <div className="presentation-progress glass">
                    <PresentMarkSVG size={20} />
                    <span>{safeIndex + 1} / {slides.length}</span>
                </div>
                <button onClick={onExit} className="glass presentation-close">
                    <X size={24} />
                </button>
            </div>

            <div onClick={goToPrev} className="presentation-nav presentation-nav-prev" />
            <div onClick={goToNext} className="presentation-nav presentation-nav-next" />

            <AnimatePresence mode="wait">
                <Motion.div
                    key={safeIndex}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                    className="presentation-content"
                >
                    {renderContent()}
                </Motion.div>
            </AnimatePresence>
        </div>
    );
};

export default PresentationMode;
