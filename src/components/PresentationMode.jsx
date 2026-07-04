import { useState, useEffect, useRef, useCallback } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink } from 'lucide-react';

const PresentMarkSVG = ({ size = 150 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        {/* outer ring */}
        <circle cx="50" cy="50" r="42" fill="none" stroke="#3a2f21" strokeWidth="4" />
        {/* accent arc */}
        <circle
            cx="50" cy="50" r="42" fill="none"
            stroke="#e08a2e" strokeWidth="4" strokeLinecap="round"
            strokeDasharray="160 264" transform="rotate(-90 50 50)"
        />
        {/* play glyph */}
        <path d="M42 36 L66 50 L42 64 Z" fill="#e08a2e" />
    </svg>
);

/* Torch flame emblem shown during the slide-transition flare. */
const FlameSVG = ({ size = 140 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        {/* outer flame — dark silhouette against the bright flash */}
        <path d="M50 6 C 60 22, 76 34, 76 56 C 76 74, 64 88, 50 92 C 36 88, 24 74, 24 56 C 24 44, 30 36, 34 30 C 34 40, 38 44, 42 46 C 40 34, 44 18, 50 6 Z" fill="#5c2e08" />
        {/* inner flame core */}
        <path d="M50 34 C 56 44, 64 50, 64 62 C 64 72, 58 79, 50 82 C 42 79, 36 72, 36 62 C 36 54, 41 48, 44 44 C 44 50, 46 53, 49 54 C 47 47, 48 40, 50 34 Z" fill="#ffdf9e" />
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
    const timeoutsRef = useRef([]);

    // Clear pending wipe timers on unmount so they never call setState on a dead component.
    useEffect(() => () => {
        timeoutsRef.current.forEach(clearTimeout);
    }, []);

    const triggerNav = useCallback((newIndex) => {
        if (pokeballActive) return;
        const clamped = clampIndex(newIndex, slides.length);
        if (clamped === currentIndex) return;
        setPokeballActive(true);
        // Swap content at the midpoint of the animation (350ms into 700ms total)
        timeoutsRef.current.push(setTimeout(() => setCurrentIndex(clamped), 350));
        // Remove wipe overlay after animation completes
        timeoutsRef.current.push(setTimeout(() => setPokeballActive(false), 760));
    }, [pokeballActive, currentIndex, slides.length]);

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
    }, [triggerNav, onExit, currentIndex]);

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

            {/* Torchlight flare transition between slides */}
            {pokeballActive && (
                <div className="pokeball-wipe">
                    <FlameSVG size={130} />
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
