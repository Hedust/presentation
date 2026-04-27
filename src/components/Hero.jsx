import { Play, Zap, Swords, Shield } from 'lucide-react';
import { playTaDum } from '../utils/sound';
import { motion as Motion } from 'framer-motion';

const Hero = ({ slide, onPlay, slideCount }) => {
    if (!slide) {
        return (
            <section className="hero-section">
                <div className="hero-panel glass-opaque">
                    <div className="hero-copy">
                        <div className="hero-badge">
                            <Zap size={14} />
                            <span>Trainer Slide Deck</span>
                        </div>
                        <h1 className="hero-title">No slides yet</h1>
                        <p className="hero-description">Catch your first slide to start building the deck.</p>
                        <div className="hero-actions">
                            <span className="hero-chip"><Shield size={15} /> {slideCount} slides</span>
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
                        <Zap size={14} />
                        <span>Trainer Slide Deck</span>
                    </div>

                    <h1 className="hero-title">{slide.title}</h1>
                    <p className="hero-description">{slide.description}</p>

                    <div className="hero-actions">
                        <button className="btn btn-primary" onClick={handlePlay}>
                            <Play fill="currentColor" size={18} /> Start Battle
                        </button>
                        <div className="hero-chip-list">
                            <span className="hero-chip"><Shield size={15} /> {slideCount} slides</span>
                            <span className="hero-chip"><Swords size={15} /> Battle mode</span>
                            <span className="hero-chip"><Zap size={15} /> Animated</span>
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
                                <span>Ready to present</span>
                            </div>
                        </div>
                    </Motion.div>
                )}
            </div>
        </section>
    );
};

export default Hero;
