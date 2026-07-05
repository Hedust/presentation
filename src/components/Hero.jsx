import { Play } from 'lucide-react';
import { playTaDum } from '../utils/sound';
import { renderMarkdown } from '../utils/markdown';
import { motion as Motion } from 'framer-motion';

const Hero = ({ slide, onPlay, slideCount, copy }) => {
    const { badge: BadgeIcon, slides: SlidesIcon, fullscreen: FullscreenIcon, ready: ReadyIcon } = copy.icons;

    if (!slide) {
        return (
            <section className="hero-section">
                <div className="hero-panel glass-opaque">
                    <div className="hero-copy">
                        <div className="hero-badge">
                            <BadgeIcon size={14} />
                            <span>{copy.brand}</span>
                        </div>
                        <h1 className="hero-title">{copy.emptyTitle}</h1>
                        <p className="hero-description">{copy.emptyDescription}</p>
                        <div className="hero-actions">
                            <span className="hero-chip"><SlidesIcon size={15} /> {slideCount} slides</span>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    const handlePlay = () => {
        playTaDum();
        onPlay();
    };

    return (
        <section className="hero-section">
            <div className="hero-panel glass-opaque">
                <div className="hero-orb" />
                <div className="hero-copy">
                    <div className="hero-badge">
                        <BadgeIcon size={14} />
                        <span>{copy.heroBadge}</span>
                    </div>

                    <h1 className="hero-title">{slide.title}</h1>
                    <div
                        className="hero-description markdown-body"
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(slide.description) }}
                    />

                    <div className="hero-actions">
                        <button className="btn btn-primary" onClick={handlePlay}>
                            <Play fill="currentColor" size={18} /> {copy.presentButton}
                        </button>
                        <div className="hero-chip-list">
                            <span className="hero-chip"><SlidesIcon size={15} /> {slideCount} slides</span>
                            <span className="hero-chip"><FullscreenIcon size={15} /> {copy.chipFullscreen}</span>
                            <span className="hero-chip"><ReadyIcon size={15} /> {copy.chipReady}</span>
                        </div>
                    </div>
                </div>

                {slide.type === 'image' && (
                    <Motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
                        className="hero-visual-wrap"
                    >
                        <div className="hero-visual">
                            <div className="hero-visual-glow" />
                            <img
                                src={slide.image}
                                alt={slide.title}
                                className="hero-image"
                            />
                            <div className="hero-mini-card glass">
                                <span className="hero-mini-label">Slide type</span>
                                <strong>{slide.type}</strong>
                                <span>{copy.ready}</span>
                            </div>
                        </div>
                    </Motion.div>
                )}
            </div>
        </section>
    );
};

export default Hero;
